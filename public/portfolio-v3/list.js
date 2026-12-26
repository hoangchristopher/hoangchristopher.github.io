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
window.onItemList=id=>{preview(id);$('#rows .item[data-id="'+id+'"]')?.focus({preventScroll:true})};
art.onpointerenter=()=>thumb?.blue?.(true);
art.onpointerleave=()=>thumb?.blue?.(false);
art.onclick=()=>showProject(selected);
