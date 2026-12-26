'use strict';
const art=$('#art');
let selected='',thumb=null;
function preview(id){
  if(selected===id)return;
  selected=id;
  thumb?.destroy();thumb=null;
  art.replaceChildren();
  art.setAttribute('aria-label','Open '+items[id].title);
  $$('.item').forEach(b=>b.classList.toggle('active',b.dataset.id===id));
  if(catFor(id)==='experience'){art.append(orgMark(id));return}
  const c=element(art,id==='photo'?'img':'canvas',id==='photo'?'picture':'artwork');
  if(id==='ray')thumb=spheres(c);
  if(id==='cloth')thumb=saddle(c,'preview');
  if(id==='filters')thumb=edgesOfPhoto(c,120);
  if(id in PROJECT_ART)thumb=projectArt(id,c,art,'preview');
  if(id==='photo'){c.src='/portfolio-v3/frames/gate.webp';c.alt='Hakone garden preview'}
  element(art,'span','plus-frame').setAttribute('aria-hidden','true')
}
function populate(){
  $('#rows').replaceChildren();
  for(const id of categories.projects){
    const row=element($('#rows'),'button','item');row.dataset.id=id;
    const p=items[id];
    row.innerHTML='<span class="title">'+p.title+'</span><small>'+p.sub+'</small><i aria-hidden="true"></i>';
    row.onpointerenter=e=>{if(e.pointerType!=='touch')preview(id)};
    // Moving to a row with the keyboard ticks; hovering stays silent.
    row.onfocus=()=>{if(row.matches(':focus-visible'))sfx.tick();preview(id)};
    row.onclick=()=>showProject(id);
  }
  preview(categories.projects[0])
}
populate();
// Row mode: the centre-stage row of every project, built from items.
const stageRow=$('#stage .stage-row');
for(const id of categories.projects){
  const p=items[id],b=element(stageRow,'button','feature');
  b.dataset.project=id;b.setAttribute('aria-haspopup','dialog');
  b.setAttribute('aria-description',p.line+' Activate to open the project.');
  const c=element(b,'canvas');c.setAttribute('aria-hidden','true');
  if(id==='ray'||id==='cloth')c.id=id+'-icon';
  element(b,'span').textContent=p.title;
  element(b,'small').textContent=p.sub;
  const line=element(b,'p','line');line.textContent=p.line;line.setAttribute('aria-hidden','true')
}
// The centre item turns its drawing on, silently; the Ray Tracer and cloth keep their hover behaviour.
let stageDrawings=new Map();
const stage=bindFeatures(stageRow,$('#stage .features-toggle'),showProject,{stage:true,onFocus:b=>{
  for(const [button,art] of stageDrawings)art.focus?.(button===b)
}});
stageDrawings=stage.drawings;
// Moving to a project with the keyboard ticks; hovering stays silent.
for(const b of stageRow.querySelectorAll('.feature:not(.copy)'))b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))sfx.tick()});

// The Row / List switch: in place, remembered, and kept in the URL so a copied link keeps the mode.
const VIEW_KEY='v2-projects-view';
function setView(v,save){
  document.body.dataset.view=v;
  for(const b of $$('.view-switch [data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v));
  if(!save)return;
  try{localStorage.setItem(VIEW_KEY,v)}catch{}
  const url=new URL(location.href);url.searchParams.set('view',v);history.replaceState(history.state,'',url)
}
let storedView=null;try{storedView=localStorage.getItem(VIEW_KEY)}catch{}
setView(startView(location.search,storedView),false);
for(const b of $$('.view-switch [data-view]'))b.addEventListener('click',()=>{if(document.body.dataset.view!==b.dataset.view)setView(b.dataset.view,true)});

// ?select and "All projects": centre the project in row mode, highlight its row in list mode.
window.onItemList=id=>{
  preview(id);
  if(document.body.dataset.view==='row'){
    const b=stageRow.querySelector('.feature:not(.copy)[data-project="'+id+'"]');
    if(b){stage.scroller.centre(b);b.focus({preventScroll:true})}
  }else $('#rows .item[data-id="'+id+'"]')?.focus({preventScroll:true})
};
art.onpointerenter=()=>thumb?.blue?.(true);
art.onpointerleave=()=>thumb?.blue?.(false);
art.onclick=()=>{if(selected)showProject(selected)};
// List mode search: rows that don't match hide; the preview follows the first match.
const search=$('#search'),empty=$('#empty');
search.addEventListener('input',()=>{
  const rows=[...$$('#rows .item')];
  for(const r of rows)r.hidden=!projectMatches(items[r.dataset.id],search.value);
  const first=rows.find(r=>!r.hidden);
  empty.hidden=!!first;
  if(!first){thumb?.destroy();thumb=null;selected='';art.replaceChildren();return}
  if(!rows.some(r=>!r.hidden&&r.dataset.id===selected))preview(first.dataset.id)
});
search.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&search.value){e.preventDefault();e.stopPropagation();search.value='';search.dispatchEvent(new Event('input'))}
});
