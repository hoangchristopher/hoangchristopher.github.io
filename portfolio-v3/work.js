'use strict';
// Work: the Projects page's centre stage and ruler, with a company mark for each stop.
// A still timeline: oldest on the left, opening on the newest, years over the ruler. The overlays' Next goes newest first.
const TIMELINE=[
  ['visa','Software Engineer Intern','Summer 2026','Bellevue, WA','2026'],
  ['sky','Undergraduate Researcher','Nov 2025 – Jan 2026','UC Berkeley','2025'],
  ['boeing','Software Engineer Intern','Summer 2025','Seattle, WA','2025'],
  ['vive','Undergraduate Researcher','2024 – 2025','UC Berkeley','2024'],
  ['nasa','NCAS Software and Systems Specialist','2024','NASA','2024']
];
const STOP=Object.fromEntries(TIMELINE.map(([id,role,when,where,year])=>[id,{role,when,where,year}]));
const workRow=$('#stage .stage-row');
for(const id of [...TIMELINE].reverse().map(t=>t[0])){
  const s=STOP[id],b=element(workRow,'button','feature');
  b.dataset.project=id;b.setAttribute('aria-haspopup','dialog');
  b.setAttribute('aria-description',s.role+', '+s.when+'. Activate to open.');
  element(b,'div','work-art').append(orgMark(id));
  element(b,'span').textContent=items[id].title;
  element(b,'small').textContent=s.role;
  const line=element(b,'p','line');line.textContent=s.when+' · '+s.where;line.setAttribute('aria-hidden','true')
}
// Years go over the first stop of each year on the ruler.
const yearLabel=b=>{if(!b)return'';const prev=b.previousElementSibling;return prev&&STOP[prev.dataset.project].year===STOP[b.dataset.project].year?'':STOP[b.dataset.project].year};
// A wider timeline than Projects' ruler: twice the space between stops, ticks running on past both ends.
// It always comes to rest with a stop at the centre.
const work=bindFeatures(workRow,null,showProject,{stage:true,ruler:$('#stage .ruler'),loop:false,drift:false,label:yearLabel,step:RULER_STEP*2,ends:true,snap:true});
work.scroller.centre(workRow.querySelector('.feature[data-project="visa"]'));
for(const b of workRow.querySelectorAll('.feature'))b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))sfx.tick()});
// ?select and "All experience": centre that stop and focus it.
window.onItemList=id=>{
  const b=workRow.querySelector('.feature[data-project="'+id+'"]');if(!b)return;
  work.scroller.centre(b);b.focus({preventScroll:true,focusVisible:false})
};
