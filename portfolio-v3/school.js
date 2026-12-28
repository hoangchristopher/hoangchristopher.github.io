'use strict';
// The School page: each school with its drawing, then Standing, Classes and Activities (alidinov's
// Grades / Classes / Activities). No per-class grades. Draft options (draft.js): school=page|stop,
// classes=area|semester, gpa=show|hide, links=on|off.
const SCHOOLS=[{
  id:'berkeley',name:'UC Berkeley',full:'University of California, Berkeley',art:'campanile',
  degree:'B.S. Electrical Engineering and Computer Sciences',when:'2024 – 2027',where:'Berkeley, CA',
  about:'I study electrical engineering and computer sciences in the College of Engineering. Most of my classes sit where computing meets the visual (graphics, computer vision and machine learning), alongside systems, networking and web architecture.',
  gpa:'3.9',
  honors:['Dean’s List, College of Engineering · Spring 2025','Honors to Date · Spring 2025 and Fall 2025','Expected graduation · May 2027'],
  // [code, title, term, subject, projects]
  classes:[
    ['CS 61A','Structure and Interpretation of Computer Programs','Fall 2024','foundations'],
    ['CS 70','Discrete Mathematics and Probability Theory','Fall 2024','foundations'],
    ['PB HLTH 116','Social, Political and Ethical Issues in Health and Medicine','Fall 2024','society'],
    ['CS 61B','Data Structures (completed through CS 47B)','Spring 2025','foundations'],
    ['CS 184','Foundations of Computer Graphics','Spring 2025','visual',['ray','cloth']],
    ['GEOG 167AC','Decolonial Border Geographies','Spring 2025','society'],
    ['NWMEDIA 151AC','Transforming Tech: Issues and Interventions in STEM and Silicon Valley','Summer 2025','society'],
    ['CS 180','Computer Vision and Computational Photography','Fall 2025','visual',['rgb','filters','stitching','nerf','diffusion']],
    ['CS 189','Introduction to Machine Learning','Fall 2025','visual'],
    ['EECS 16A','Foundations of Signals, Dynamical Systems and Information Processing','Fall 2025','hardware'],
    ['INFO 153A','Front-End Web Architecture','Fall 2025','web'],
    ['CS 168','Introduction to the Internet: Architecture and Protocols','Spring 2026','systems'],
    ['CS 170','Efficient Algorithms and Intractable Problems','Spring 2026','foundations'],
    ['EECS 16B','Circuits and Devices','Spring 2026','hardware'],
    ['INFO 153B','Back-End Web Architecture','Spring 2026','web'],
    ['CS 160','User Interface Design and Development','Fall 2026','web',['photo']],
    ['CS 162','Operating Systems and System Programming','Fall 2026','systems']
  ],
  // [label, detail, item id to open]
  activities:[
    ['Sky Computing Lab','Undergraduate researcher · 2025–26','sky'],
    ['FHL Vive Center','Enhanced reality · 2024–25','vive'],
    ['PhotoGENic','Team project · 2026','photo']
  ]
}];
const SUBJECTS=[['visual','Graphics, vision and learning'],['systems','Systems and networking'],['foundations','Foundations and theory'],
  ['web','Web and interaction'],['hardware','Circuits and signals'],['society','Society and ethics']];
const TERMS=['Fall 2026','Spring 2026','Fall 2025','Summer 2025','Spring 2025','Fall 2024'];

function schoolColumns(s){
  const cols=document.createElement('div');cols.className='school-cols';
  const standing=element(cols,'section','school-col');
  element(standing,'h3','overline').textContent='Standing';
  if(opt('gpa')==='show'){const g=element(standing,'p','gpa');g.innerHTML=s.gpa+' <span>GPA</span>'}
  const hl=element(standing,'ul','plain');for(const t of s.honors)element(hl,'li').textContent=t;
  const classes=element(cols,'section','school-col classes');
  element(classes,'h3','overline').textContent='Classes';
  const groups=opt('classes')==='semester'
    ?TERMS.map(t=>[t,s.classes.filter(c=>c[2]===t)])
    :SUBJECTS.map(([k,label])=>[label,s.classes.filter(c=>c[3]===k)]);
  const wrap=element(classes,'div','class-groups');
  for(const [label,list] of groups){
    if(!list.length)continue;
    const group=element(wrap,'div','class-group');
    element(group,'h4').textContent=label;
    const ul=element(group,'ul','plain');
    for(const [code,title,,,projects] of list){
      const li=element(ul,'li');
      element(li,'span','code').textContent=code;
      element(li,'span','class-title').textContent=title;
      if(projects&&opt('links')==='on'){
        const p=element(li,'span','class-projects');
        projects.forEach((id,i)=>{
          if(i)p.append(' · ');
          const b=element(p,'button','text-link');b.textContent=items[id].title;b.setAttribute('aria-haspopup','dialog');b.onclick=()=>showProject(id)
        })
      }
    }
  }
  const acts=element(cols,'section','school-col');
  element(acts,'h3','overline').textContent='Activities';
  const al=element(acts,'ul','plain');
  for(const [label,what,id] of s.activities){
    const li=element(al,'li');
    const b=element(li,'button','act');b.textContent=label;b.setAttribute('aria-haspopup','dialog');b.onclick=()=>showProject(id);
    element(li,'span','act-what').textContent=what
  }
  return cols
}
function schoolText(parent,s,asButton){
  const text=element(parent,'div','stop-text');
  text.innerHTML='<h2 class="stop-title">'+(asButton?'<button class="stop-open" aria-haspopup="dialog">'+s.name+'</button>':s.name)+'</h2>'+
    '<p class="stop-role">'+s.degree+'</p><p class="overline"><span class="when">'+s.when+'</span> · '+s.where+'</p><p class="stop-copy">'+s.about+'</p>';
  return text
}
function showSchool(s){
  panel('School');
  const body=element(inside,'div','detail-body school-detail');
  const demo=element(body,'div','demo-wrap'),box=element(demo,'div');box.id='demo';
  const canvas=element(box,'canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label','A wireframe of the Campanile at UC Berkeley');
  study=projectArt(s.art,canvas,canvas,'study');
  const article=element(body,'article');
  article.innerHTML='<h2 id="detailTitle" class="detail-title">'+s.full+'</h2><p class="overline">'+s.when+' · '+s.where+'</p><p class="story-text">'+s.degree+'</p><p class="story-text">'+s.about+'</p>';
  inside.append(schoolColumns(s))
}
const schoolDrawings=[];
const host=$('#schools');
if(opt('school')==='stop'){
  const ol=element(host,'ol','timeline');ol.id='timeline';
  for(const s of SCHOOLS){
    const li=element(ol,'li','stop school-stop');li.dataset.id=s.id;
    const art=element(li,'div','wordmark school-mark');const c=element(art,'canvas');c.setAttribute('aria-hidden','true');
    schoolText(li,s,true).querySelector('.stop-open').onclick=()=>showSchool(s);
    schoolDrawings.push(projectArt(s.art,c,li,'icon'))
  }
}else for(const s of SCHOOLS){
  const block=element(host,'article','school');block.dataset.id=s.id;block.tabIndex=-1;
  const top=element(block,'div','school-top');
  const art=element(top,'div','school-art'),c=element(art,'canvas');c.setAttribute('aria-hidden','true');
  schoolText(top,s,false);
  block.append(schoolColumns(s));
  schoolDrawings.push(projectArt(s.art,c,art,'study'))
}
window.onItemList=id=>{
  const el=$('#schools [data-id="'+id+'"]');if(!el)return;
  (el.querySelector('.stop-open')||el).focus({preventScroll:true});el.scrollIntoView({block:'start'})
};
// Schools aren't overlay items, so site.js doesn't pass ?select on to us: Home's UC Berkeley link lands here.
{const id=new URLSearchParams(location.search).get('select');if(SCHOOLS.some(s=>s.id===id))addEventListener('load',()=>window.onItemList(id),{once:true})}
