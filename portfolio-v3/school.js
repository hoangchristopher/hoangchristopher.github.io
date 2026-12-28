'use strict';
// The School page, on one screen: each school's drawing and summary (with GPA and expected graduation),
// its activities alongside, then its classes by subject. No per-class grades.
const SCHOOLS=[{
  id:'berkeley',name:'UC Berkeley',full:'University of California, Berkeley',art:'campanile',
  degree:'B.S. Electrical Engineering and Computer Sciences',gpa:'3.9',grad:'May 2027',where:'Berkeley, CA',
  about:'Most of my classes sit where computing meets the visual (graphics, computer vision, and machine learning), alongside systems, networking, and the web.',
  // [code, title, term, subject, projects]; within a subject, listed top to bottom as shown
  classes:[
    ['CS 184','Foundations of Computer Graphics','Spring 2025','visual',['ray','cloth']],
    ['CS 180','Computer Vision and Computational Photography','Fall 2025','visual',['rgb','filters','stitching','nerf','diffusion']],
    ['CS 189','Introduction to Machine Learning','Fall 2025','visual'],
    ['CS 170','Efficient Algorithms and Intractable Problems','Spring 2026','foundations'],
    ['CS 70','Discrete Mathematics and Probability Theory','Fall 2024','foundations'],
    ['CS 61B','Data Structures and Algorithms','Spring 2025','foundations'],
    ['CS 61A','Structure and Interpretation of Computer Programs','Fall 2024','foundations'],
    ['EECS 16A','Foundations of Signals, Dynamical Systems, and Information Processing','Fall 2025','hardware'],
    ['EECS 16B','Circuits and Devices','Spring 2026','hardware'],
    ['CS 162','Operating Systems and System Programming','Fall 2026','systems'],
    ['CS 168','Introduction to the Internet: Architecture and Protocols','Spring 2026','systems'],
    ['CS 160','User Interface Design and Development','Fall 2026','web',['photo']],
    ['INFO 153A','Front-End Web Architecture','Fall 2025','web'],
    ['INFO 153B','Back-End Web Architecture','Spring 2026','web']
  ],
  // [label, detail, item id to open (if any)]
  activities:[
    ['Sky Computing Lab','Undergraduate Researcher · 2025–26','sky'],
    ['FHL Vive Center','Undergraduate Researcher · 2024–25','vive'],
    ['Eta Kappa Nu (HKN)','Officer · Mu Chapter, the EECS honor society']
  ]
}];
const SUBJECTS=[['visual','Graphics, vision, and learning'],['systems','Systems and networking'],['foundations','Foundations and theory'],
  ['web','Web and interaction'],['hardware','Circuits and signals']];
// The subjects in three columns of about the same height.
const CLASS_COLUMNS=[['visual'],['systems','web'],['foundations','hardware']];

function schoolColumns(s,top){
  const cols=document.createElement('div');cols.className='school-cols';
  const classes=element(cols,'section','school-col classes');
  element(classes,'h3','overline').textContent='Classes';
  const wrap=element(classes,'div','class-groups');
  for(const keys of CLASS_COLUMNS){const col=element(wrap,'div','class-col');for(const key of keys){
    const label=SUBJECTS.find(x=>x[0]===key)[1],list=s.classes.filter(c=>c[3]===key);if(!list.length)continue;
    const group=element(col,'div','class-group');
    element(group,'h4').textContent=label;
    const ul=element(group,'ul','plain');
    for(const [code,title,,,projects] of list){
      const li=element(ul,'li');
      element(li,'span','code').textContent=code;
      element(li,'span','class-title').textContent=title;
      if(projects){
        const p=element(li,'span','class-projects');
        projects.forEach((id,i)=>{
          if(i)p.append(' · ');
          const b=element(p,'button','text-link');b.textContent=items[id].title;b.setAttribute('aria-haspopup','dialog');b.onclick=()=>showProject(id)
        })
      }
    }
  }}
  const acts=element(top,'section','school-col school-acts');
  element(acts,'h3','overline').textContent='Activities';
  const al=element(acts,'ul','plain');
  for(const [label,what,id] of s.activities){
    const li=element(al,'li');
    // One with an overlay opens it; one without (HKN) is plain text.
    const b=element(li,id?'button':'span','act');b.textContent=label;
    if(id){b.setAttribute('aria-haspopup','dialog');b.onclick=()=>showProject(id)}
    element(li,'span','act-what').textContent=what
  }
  return cols
}
const schoolDrawings=[];
const host=$('#schools');
for(const s of SCHOOLS){
  const block=element(host,'article','school');block.dataset.id=s.id;block.tabIndex=-1;
  const top=element(block,'div','school-top');
  const art=element(top,'div','school-art'),c=element(art,'canvas');c.setAttribute('aria-hidden','true');
  const text=element(top,'div','stop-text');
  text.innerHTML='<h2 class="stop-title">'+s.name+'</h2><p class="stop-role">'+s.degree+'</p>'+
    '<p class="overline school-sub"><span class="gpa">'+s.gpa+' GPA</span> · <span>Expected graduation '+s.grad+'</span> · <span>'+s.where+'</span></p><p class="stop-copy">'+s.about+'</p>';
  block.append(schoolColumns(s,top));
  schoolDrawings.push(projectArt(s.art,c,art,'study'))
}
window.onItemList=id=>{
  const el=$('#schools [data-id="'+id+'"]');if(!el)return;
  el.focus({preventScroll:true,focusVisible:false});el.scrollIntoView({block:'start'})
};
// Schools aren't overlay items, so site.js doesn't pass ?select on to us: Home's UC Berkeley link lands here.
{const id=new URLSearchParams(location.search).get('select');if(SCHOOLS.some(s=>s.id===id))addEventListener('load',()=>window.onItemList(id),{once:true})}
