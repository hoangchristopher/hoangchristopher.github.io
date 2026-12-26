'use strict';
// Newest first. Vive and NASA have no dates yet, so they sit at the end without one.
const TIMELINE=[
  ['visa','Software Engineer Intern','Summer 2026','Bellevue, WA'],
  ['sky','Undergraduate Researcher','Nov 2025 – Jan 2026','UC Berkeley'],
  ['boeing','Software Engineer Intern','Summer 2025','Seattle, WA'],
  ['vive','Enhanced reality','','UC Berkeley'],
  ['nasa','Community College Aerospace Scholars','','NASA']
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
window.onItemList=id=>$('#timeline [data-id="'+id+'"] button')?.focus();
