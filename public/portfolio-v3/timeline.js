'use strict';
// Newest first; the overlays' Next follows the same order.
const TIMELINE=[
  ['visa','Software Engineer Intern','Summer 2026','Bellevue, WA'],
  ['sky','Undergraduate Researcher','Nov 2025 – Jan 2026','UC Berkeley'],
  ['boeing','Software Engineer Intern','Summer 2025','Seattle, WA'],
  ['vive','Enhanced reality','2024 – 2025','UC Berkeley'],
  ['nasa','Community College Aerospace Scholars','2024','NASA']
];
for(const [id,role,when,where] of TIMELINE){
  const li=element($('#timeline'),'li','stop');li.dataset.id=id;
  li.append(orgMark(id));
  const text=element(li,'div','stop-text');
  text.innerHTML='<h2 class="stop-title"><button class="stop-open" aria-haspopup="dialog">'+items[id].title+'</button></h2><p class="stop-role">'+role+'</p>'+
    '<p class="overline">'+(when?'<span class="when">'+when+'</span> · ':'')+where+'</p>'+
    items[id].paragraphs.map(t=>'<p class="stop-copy">'+t+'</p>').join('');
  text.querySelector('.stop-open').onclick=()=>showProject(id)
}
// A tick as each entry crosses the middle of the screen; the observer's first report is the page loading.
let timelineReady=false;
const middle=new IntersectionObserver(entries=>{
  if(timelineReady&&entries.some(e=>e.isIntersecting))sfx.tick();
  timelineReady=true
},{rootMargin:'-50% 0px -50% 0px'});
$$('#timeline .stop').forEach(li=>middle.observe(li));

window.onItemList=id=>$('#timeline [data-id="'+id+'"] button')?.focus();
