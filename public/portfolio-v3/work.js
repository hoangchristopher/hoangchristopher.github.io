'use strict';
// Work: the Projects page's centre stage and ruler, with a company mark for each stop.
// Newest first; the overlays' Next follows the same order.
const TIMELINE=[
  ['visa','Software Engineer Intern','Summer 2026','Bellevue, WA','2026'],
  ['sky','Undergraduate Researcher','Nov 2025 – Jan 2026','UC Berkeley','2025'],
  ['boeing','Software Engineer Intern','Summer 2025','Seattle, WA','2025'],
  ['vive','Enhanced reality','2024 – 2025','UC Berkeley','2024'],
  ['nasa','Community College Aerospace Scholars','2024','NASA','2024']
];
const STOP=Object.fromEntries(TIMELINE.map(([id,role,when,where,year])=>[id,{role,when,where,year}]));
// Draft layouts, for choosing between them (?work=loop|timeline|story):
//  loop      the Projects row as it is: newest first, drifting, endless, with a pause button.
//  timeline  still and chronological, oldest on the left, opening on the newest; years over the ruler.
//  story     the timeline, with the centre stop's write-up shown under the ruler.
const WORK_LAYOUTS=[['loop','Loop'],['timeline','Timeline'],['story','Timeline + story']];
const workLayout=(()=>{const v=new URLSearchParams(location.search).get('work');return WORK_LAYOUTS.some(l=>l[0]===v)?v:'timeline'})();
document.body.dataset.work=workLayout;
const still=workLayout!=='loop';
const workRow=$('#stage .stage-row');
for(const id of still?[...TIMELINE].reverse().map(t=>t[0]):TIMELINE.map(t=>t[0])){
  const s=STOP[id],b=element(workRow,'button','feature');
  b.dataset.project=id;b.setAttribute('aria-haspopup','dialog');
  b.setAttribute('aria-description',s.role+', '+s.when+'. Activate to open.');
  element(b,'div','work-art').append(orgMark(id));
  element(b,'span').textContent=items[id].title;
  element(b,'small').textContent=s.role;
  const line=element(b,'p','line');line.textContent=s.when+' · '+s.where;line.setAttribute('aria-hidden','true')
}
const story=$('#story');
const tellStory=b=>{
  if(workLayout!=='story'||!b)return;
  const id=b.dataset.project;if(story.dataset.id===id)return;story.dataset.id=id;
  story.innerHTML=items[id].paragraphs.map(t=>'<p>'+t+'</p>').join('');
};
story.hidden=workLayout!=='story';
const toggle=$('#stage .features-toggle');toggle.hidden=still;
// Years go over the first stop of each year on the timeline's ruler.
const yearLabel=b=>{if(!b)return'';const prev=b.previousElementSibling;return prev&&STOP[prev.dataset.project].year===STOP[b.dataset.project].year?'':STOP[b.dataset.project].year};
if(still)$('#stage .ruler').classList.add('labelled');
const work=bindFeatures(workRow,still?null:toggle,showProject,{stage:true,ruler:$('#stage .ruler'),loop:!still,drift:!still,label:still?yearLabel:null,onFocus:tellStory});
// The timeline opens on the newest stop, at its right end.
const newest=workRow.querySelector('.feature:not(.copy)[data-project="visa"]');
work.scroller.centre(newest);
for(const b of workRow.querySelectorAll('.feature:not(.copy)'))b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))sfx.tick()});
// ?select and "All experience": centre that stop and focus it.
window.onItemList=id=>{
  const b=workRow.querySelector('.feature:not(.copy)[data-project="'+id+'"]');if(!b)return;
  work.scroller.centre(b);b.focus({preventScroll:true})
};
// Draft: a small switch between the layouts. Remove once one is chosen.
{
  const panel=element(document.body,'div');panel.id='draft';panel.setAttribute('role','group');panel.setAttribute('aria-label','Draft: Work layout');
  element(panel,'span','overline').textContent='Draft · Work layout';
  for(const [v,name] of WORK_LAYOUTS){
    const b=element(panel,'button');b.textContent=name;b.setAttribute('aria-pressed',String(v===workLayout));
    b.onclick=()=>{const u=new URL(location.href);u.searchParams.set('work',v);location.replace(u)}
  }
}
