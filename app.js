// Enhanced features: theme toggle, favorites, multi-fetch, share/copy, robust fallback
// + Keyword search, stats (ideas today + favorites), export favorites, quick local category, spinner
const $ = (s, r=document)=>r.querySelector(s);

function setNav(){
  const t=$('.nav-toggle'), m=$('#nav-menu');
  if(t&&m){ t.addEventListener('click', ()=>{ const o=m.classList.toggle('open'); t.setAttribute('aria-expanded', String(o)); }); }
  const themeBtn = $('#themeToggle');
  if(themeBtn){
    themeBtn.addEventListener('click', ()=>{
      const root = document.documentElement;
      const isDark = root.classList.toggle('dark');
      localStorage.setItem('theme_dark', String(isDark));
    });
    if(localStorage.getItem('theme_dark')==='true'){
      document.documentElement.classList.add('dark');
    }
  }
}

const fallbackIdeas=[
  {activity:'Do a 10-minute stretch',type:'relaxation',participants:1,price:0,accessibility:0.1,key:'local-1'},
  {activity:'Call a relative',type:'social',participants:2,price:0,accessibility:0.1,key:'local-2'},
  {activity:'Clean five files on your desktop',type:'busywork',participants:1,price:0,accessibility:0.2,key:'local-3'},
  {activity:'Cook a 3-ingredient omelet',type:'cooking',participants:1,price:0.2,accessibility:0.2,key:'local-4'},
  {activity:'Learn one guitar chord',type:'music',participants:1,price:0,accessibility:0.4,key:'local-5'},
  {activity:'Phone-free walk for 15 minutes',type:'relaxation',participants:1,price:0,accessibility:0.1,key:'local-6'},
];
const quickIdeas=[
  'Write down 3 goals for today',
  'Do 20 squats',
  'Drink a big glass of water',
  'Send a thank-you message to someone',
  'Declutter one drawer',
  'Stretch your neck and back for 2 minutes',
  'Wipe your phone screen',
  'Plan your next meal in 1 minute',
  'Do 10 deep breaths',
  'Take a photo of something blue'
];

const API={
  base:'https://www.boredapi.com/api',
  async random(){return fetchJSON(`${this.base}/activity?_=${Date.now()}`)},
  async search(filters){
    const p=new URLSearchParams(filters); p.set('_',Date.now());
    return fetchJSON(`${this.base}/activity?`+p.toString());
  }
};

async function fetchJSON(url){
  const res=await fetch(url,{
    method:'GET',mode:'cors',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',
    headers:{'Accept':'application/json'}
  });
  if(!res.ok) throw new TypeError('Network '+res.status);
  return res.json();
}

function renderCard(act){
  const offline=act._fallback?`<span class="badge">offline</span>`:'';
  const id = act.key || Math.random().toString(36).slice(2,9);
  return `<div class="card activity" data-id="${id}" data-text="${act.activity.replace(/"/g,'&quot;')}">
    <h2>${act.activity}</h2>
    <div>${offline}
      <span class="badge">type: ${act.type}</span>
      <span class="badge">participants: ${act.participants}</span>
      <span class="badge">budget: ${act.price}</span>
      <span class="badge">ease: ${act.accessibility}</span>
    </div>
    <div class="actions-row">
      <button class="btn tiny act-save">Save</button>
      <button class="btn tiny act-copy">Copy</button>
      <button class="btn tiny act-share">Share</button>
    </div>
  </div>`;
}

function attachCardActions(root){
  root.querySelectorAll('.act-save').forEach(btn=>{
    btn.addEventListener('click', (e)=>{
      const card = e.currentTarget.closest('.activity');
      saveFavorite(card.dataset.text);
    });
  });
  root.querySelectorAll('.act-copy').forEach(btn=>{
    btn.addEventListener('click', async (e)=>{
      const card = e.currentTarget.closest('.activity');
      try{ await navigator.clipboard.writeText(card.dataset.text); }catch{}
    });
  });
  root.querySelectorAll('.act-share').forEach(btn=>{
    btn.addEventListener('click', async (e)=>{
      const card = e.currentTarget.closest('.activity');
      const text = card.dataset.text;
      if(navigator.share){
        try{ await navigator.share({title:'Idea', text}); }catch{}
      }else{
        try{ await navigator.clipboard.writeText(text); }catch{}
      }
    });
  });
}

function saveHistoryText(txt){
  const key='ideas_history_v3';
  const list=JSON.parse(localStorage.getItem(key)||'[]');
  list.unshift({when:new Date().toISOString(), text:txt});
  localStorage.setItem(key, JSON.stringify(list.slice(0,5)));
  renderHistory();
  increaseIdeasToday();
}
function renderHistory(){
  const ul=$('#historyList'); if(!ul) return;
  const key='ideas_history_v3'; const list=JSON.parse(localStorage.getItem(key)||'[]');
  ul.innerHTML=list.map(x=>`<li>${x.text}</li>`).join('');
}

function saveFavorite(txt){
  const key='ideas_favorites_v2';
  const list=JSON.parse(localStorage.getItem(key)||'[]');
  if(!list.includes(txt)) list.unshift(txt);
  localStorage.setItem(key, JSON.stringify(list.slice(0,50)));
  renderFavorites();
}
function renderFavorites(){
  const ul=$('#favList'); if(!ul) return;
  const key='ideas_favorites_v2'; const list=JSON.parse(localStorage.getItem(key)||'[]');
  ul.innerHTML=list.map(x=>`<li>${x}</li>`).join('');
  // update count in stats
  const c = $('#favCount'); if(c){ c.textContent = `Favorites saved: ${list.length}`; }
}

function exportFavorites(){
  const key='ideas_favorites_v2'; const list=JSON.parse(localStorage.getItem(key)||'[]');
  const content = list.join('\\n');
  const blob = new Blob([content], {type:'text/plain'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'favorites.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
}

/* Stats */
function todayKey(){ const d=new Date(); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; }
function readStats(){
  const k='ideas_stats_v1';
  const s = JSON.parse(localStorage.getItem(k)||'{}');
  if(s.date!==todayKey()) return {date: todayKey(), count:0};
  return s;
}
function writeStats(s){
  localStorage.setItem('ideas_stats_v1', JSON.stringify(s));
  const el=$('#ideasToday'); if(el){ el.textContent = `Ideas generated today: ${s.count}`; }
}
function increaseIdeasToday(){
  const s = readStats(); s.count += 1; writeStats(s);
}
function resetStats(){
  const s = {date: todayKey(), count: 0}; writeStats(s);
}

async function safeRandom(){
  try{
    const act=await API.random();
    if(!act||!act.activity) throw 0;
    return {...act,_fallback:false};
  }catch(_){
    const idea=fallbackIdeas[Math.floor(Math.random()*fallbackIdeas.length)];
    return {...idea,_fallback:true};
  }
}

async function buildList(filters,n=8){
  const out=[], tries=Math.max(n*3,12);
  for(let i=0;i<tries && out.length<n;i++){
    let act;
    try{
      act=await API.search(filters);
      if(!act||!act.activity) throw 0;
      act._fallback=false;
    }catch(_){
      act={...fallbackIdeas[Math.floor(Math.random()*fallbackIdeas.length)],_fallback:true};
    }
    const okPrice=act.price>=parseFloat(filters.minprice||0)&&act.price<=parseFloat(filters.maxprice||1);
    const okAcc=act.accessibility>=parseFloat(filters.minaccessibility||0)&&act.accessibility<=parseFloat(filters.maxaccessibility||1);
    if(okPrice&&okAcc){ out.push({...act, key: act.key || ('local-'+i)}); }
  }
  const seen=new Set();
  let filtered = out.filter(x=>{const k=x.activity.toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true;});
  // keyword filter (contains)
  const kw = ($('#keyword')?.value || '').trim().toLowerCase();
  if(kw){
    filtered = filtered.filter(x=> x.activity.toLowerCase().includes(kw));
  }
  return filtered;
}

function buildQuickList(n=8, kw=''){
  const items=[]; const pool = quickIdeas.slice();
  while(items.length<n && pool.length){
    const idx = Math.floor(Math.random()*pool.length);
    const text = pool.splice(idx,1)[0];
    if(kw && !text.toLowerCase().includes(kw.toLowerCase())) continue;
    items.push({
      activity:text, type:'quick', participants:1, price:0, accessibility:0.1, key:'quick-'+idx, _fallback:true
    });
  }
  return items;
}

function onIndex(){
  const btn=$('#randomBtn'), cardWrap=$('#activityCard');
  const saveBtn=$('#saveFav'), copyBtn=$('#copyIdea'), shareBtn=$('#shareIdea');
  if(btn&&cardWrap){
    btn.addEventListener('click', async ()=>{
      cardWrap.setAttribute('aria-busy','true');
      cardWrap.innerHTML=`<p class="muted"><span class="spinner"></span>Thinking…</p>`;
      const act=await safeRandom();
      cardWrap.innerHTML = renderCard(act);
      attachCardActions(cardWrap);
      saveHistoryText(act.activity);
      cardWrap.setAttribute('aria-busy','false');
    });
  }
  if(saveBtn){
    saveBtn.addEventListener('click',()=>{
      const txt = cardWrap.querySelector('.activity')?.dataset.text;
      if(txt) saveFavorite(txt);
    });
  }
  if(copyBtn){
    copyBtn.addEventListener('click', async ()=>{
      const txt = cardWrap.querySelector('.activity')?.dataset.text;
      if(txt){ try{ await navigator.clipboard.writeText(txt); }catch{} }
    });
  }
  if(shareBtn){
    shareBtn.addEventListener('click', async ()=>{
      const txt = cardWrap.querySelector('.activity')?.dataset.text;
      if(!txt) return;
      if(navigator.share){ try{ await navigator.share({title:'Idea', text:txt}); }catch{} }
      else { try{ await navigator.clipboard.writeText(txt); }catch{} }
    });
  }
  renderHistory(); renderFavorites();
  const clearFav = $('#clearFav');
  if(clearFav){ clearFav.addEventListener('click', ()=>{ localStorage.setItem('ideas_favorites_v2','[]'); renderFavorites(); }); }
  const exportBtn = $('#exportFav'); if(exportBtn){ exportBtn.addEventListener('click', exportFavorites); }
  // stats
  writeStats(readStats());
  const reset = $('#resetStats'); if(reset){ reset.addEventListener('click', resetStats); }
}

function onActivities(){
  const form=$('#filters'), results=$('#results');
  if(!form||!results) return;
  const bind=(id,out)=>{ const i=$('#'+id), o=$('#'+out); if(i&&o){ i.addEventListener('input',()=>o.textContent=i.value); o.textContent=i.value; } };
  bind('minprice','minpriceOut'); bind('maxprice','maxpriceOut'); bind('minaccessibility','minaccessibilityOut'); bind('maxaccessibility','maxaccessibilityOut');
  $('#clearBtn').addEventListener('click',()=>{ form.reset(); results.innerHTML=''; });

  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    results.innerHTML=`<div class="card"><p class="muted"><span class="spinner"></span>Picking ideas…</p></div>`;
    const data=new FormData(form); const filters={};
    for(const [k,v] of data.entries()){ if(v) filters[k]=v; }
    filters.minprice=$('#minprice').value; filters.maxprice=$('#maxprice').value;
    filters.minaccessibility=$('#minaccessibility').value; filters.maxaccessibility=$('#maxaccessibility').value;
    const count = Math.max(1, Math.min(12, parseInt($('#count').value || '8', 10)));
    const kw = ($('#keyword')?.value || '').trim().toLowerCase();
    let items=[];
    if(filters.type==='quick'){
      items = buildQuickList(count, kw);
    }else{
      items = await buildList(filters, count);
    }
    results.innerHTML='';
    if(!items.length){ results.innerHTML=`<div class="card"><p>No results. Loosen your filters or try another keyword.</p></div>`; return; }
    const frag = document.createElement('div');
    frag.innerHTML = items.map(renderCard).join('');
    results.append(...frag.children);
    attachCardActions(results);
    items.forEach(x=>saveHistoryText(x.activity));
  });
}

document.addEventListener('DOMContentLoaded', ()=>{
  setNav(); onIndex(); onActivities();
});