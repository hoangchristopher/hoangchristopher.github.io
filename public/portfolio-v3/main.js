'use strict';
const items = {
  ray:{
    title:'Ray Tracer',sub:'Rendering · C++',tag:'Computer graphics',next:'cloth',
    paragraphs:[
      'My first ray tracer changed the way I look at everyday reflections. A bright patch on a polished sphere can tell you the shape of a window outside the frame.',
      'In C++, I built a bounding volume hierarchy to skip large parts of a scene, traced indirect light and used adaptive sampling to spend more time on noisy pixels.',
      'This browser study traces rays through a smaller scene. Move the light and watch the bright rectangles travel across the mirrored spheres.'
    ]
  },
  cloth:{
    title:'Cloth Simulator',sub:'Simulation · C++',tag:'Computer graphics',next:'diffusion',
    paragraphs:[
      'A sheet of cloth has to bend easily while resisting a pull along its edges. I modeled those forces with a grid of point masses and springs, then handled collisions with other surfaces and the cloth itself.',
      'The small saddle on my homepage is this same cloth. Drag one of the four larger dots here, then press the middle. The anchors give a little and spring back, while the center bends much further.'
    ]
  },
  diffusion:{
    title:'Fun With Diffusion Models',sub:'Generative models · PyTorch',tag:'Deep learning',next:'nerf',
    paragraphs:[
      'How does a model turn pure noise into a picture? I worked through the sampling loop of a pretrained diffusion model one step at a time, from adding noise in the forward process to removing it again with iterative denoising.',
      'With that loop in place, I used classifier-free guidance, image-to-image translation and inpainting to edit the Campanile and my own drawings. I then trained denoising and flow matching UNets from scratch in PyTorch.',
      'Hover over the particles, or press Denoise, to watch them settle into an image. Each time you come back, they form a different one.'
    ]
  },
  nerf:{
    title:'Neural Radiance Fields',sub:'3D reconstruction · PyTorch',tag:'Computer vision',next:'stitching',
    paragraphs:[
      'A neural radiance field learns a whole 3D scene from ordinary photographs. Given a position and a viewing direction, the network returns a color and a density, and volume rendering turns those values into new views.',
      'I calibrated my camera with ArUco tags and photographed a dome of views around my computer mouse. I then built the ray generation, point sampling and volume rendering in PyTorch and trained a NeRF on those photos.',
      'Hover over the scene, or press Cast rays, to send rays from each camera. Every pulse adds another piece of the teapot.'
    ]
  },
  stitching:{
    title:'(Auto)Stitching Photo Mosaics',sub:'Image stitching · Python',tag:'Computational photography',next:'rgb',
    paragraphs:[
      'Two photos taken from the same spot can be combined into one wider view, as long as you know how one image maps onto the other. That mapping is a homography.',
      'I recovered homographies from point correspondences, then warped and blended photos of a plaza and a creek into mosaics. Later I automated the matching with Harris corners, feature descriptors and RANSAC.',
      'Hover over the photos, or press Stitch, to reel them together until their matching features meet.'
    ]
  },
  rgb:{
    title:'Images of the Russian Empire',sub:'Image alignment · Python',tag:'Computational photography',next:'filters',
    paragraphs:[
      'Sergei Prokudin-Gorskii photographed the Russian Empire on glass plates, exposing each scene three times through blue, green and red filters. Stacking the three plates gives a color photograph, but only if they line up.',
      'I aligned the channels by searching for the shift with the highest normalized cross-correlation, then used an image pyramid to align the large scans from coarse to fine. A few images, such as the Emir and the Cathedral, needed extra care before they lined up.',
      'Hover over the plates, or press Align, to slide the three channels into one image.'
    ]
  },
  filters:{
    title:'Filters & Frequencies',sub:'Image processing · Python',tag:'Computational photography',next:'photo',
    paragraphs:[
      'Where does a branch end and the background begin? I studied how convolution, gradients and image frequencies can isolate the structures that make an image legible.',
      'Here, a Sobel filter measures brightness changes in two directions. Raise the threshold to keep only the strongest edges in my photograph from Hakone Gardens.'
    ]
  },
  photo:{
    title:'PhotoGENic',sub:'Photography tools · Interaction design',tag:'UC Berkeley · Team project',next:'ray',
    paragraphs:[
      'A photographer can tell that a shot feels off without knowing what to change. Our team interviewed photographers and built a phone-based assistant that compares a photo with a reference and suggests adjustments.',
      'In our first tests, broad observations about style often landed on the same spot. We tied each comment to a specific detail so the photographer could see what it referred to.',
      'Select a point on my garden photograph to see a sample composition note.'
    ]
  },
  visa:{
    title:'Visa',sub:'Software Engineer Intern · 2026',tag:'Bellevue, WA · Summer 2026',next:'sky',
    paragraphs:['I worked on catalog tools for small businesses, from the listings a merchant edits to the storefront a customer sees.',
    'I built features for product options, bulk imports and catalog updates across the storefront using React, TypeScript and C#.']
  },
  sky:{
    title:'Sky Computing Lab',sub:'Undergraduate Researcher · 2025–26',tag:'UC Berkeley · 2025–26',next:'vive',
    paragraphs:['I helped move machine learning code into a shared framework. Each pipeline needed to produce comparable results after the migration.',
    'I worked on automated checks and a standardized scoring system for running models across different tasks.']
  },
  vive:{
    title:'FHL Vive Center',sub:'Enhanced reality · UC Berkeley',tag:'UC Berkeley · Previous affiliation',next:'boeing',
    paragraphs:['I was part of the FHL Vive Center for Enhanced Reality at UC Berkeley. The center supports research in virtual reality, augmented reality and artificial intelligence.']
  },
  boeing:{
    title:'Boeing',sub:'Software Engineer Intern · 2025',tag:'Seattle, WA · Summer 2025',next:'nasa',
    paragraphs:['At Boeing I worked on the tools engineers depend on to build and ship software. I integrated unit testing and automatic documentation into the delivery pipeline.',
    'I also set up a cloud development environment in AWS for more than 50 developers.']
  },
  nasa:{
    title:'NASA NCAS',sub:'Community College Aerospace Scholars',tag:'NASA · Scholar program',next:'visa',
    paragraphs:['While at community college, I participated in NASA Community College Aerospace Scholars, a program for community college students interested in STEM and space exploration.']
  }
};
const categories={projects:['ray','cloth','diffusion','nerf','stitching','rgb','filters','photo'],experience:['visa','sky','vive','boeing','nasa']};
const catFor=key=>categories.projects.includes(key)?'projects':'experience';
const detail=$('#detail'),inside=$('#inside'),art=$('#art');
const display=$('.display-name');
const colored=display.cloneNode(true);colored.classList.add('colored');colored.setAttribute('aria-hidden','true');colored.removeAttribute('aria-label');
display.after(colored);
const clothIcon=saddle($('#cloth-icon'),'icon');
keyboards($('#keyboard'),$('.kb-caption'));
let position=null,pending=0;
const photoButtons=$$('.lens');
for(const b of photoButtons){
  const upper=b.querySelector('img').cloneNode();
  upper.alt='';upper.setAttribute('aria-hidden','true');upper.className='color-layer';b.append(upper)
}
function mask(el,px,py){
  const b=el.getBoundingClientRect();
  const sx=el.offsetWidth/(b.width||1),sy=el.offsetHeight/(b.height||1);
  const r=clamp(innerWidth*.066,60,95);
  const close=position&&px>b.left-r&&px<b.right+r&&py>b.top-r&&py<b.bottom+r;
  const value=close?'ellipse('+r*sx+'px '+r*sy+'px at '+(px-b.left)*sx+'px '+(py-b.top)*sy+'px)':'circle(0px at 0 0)';
  if(el.style.clipPath!==value)el.style.clipPath=value
}
function updateMasks(){
  pending=0;
  const [x,y]=position||[-1000,-1000];
  mask(colored,x,y);$$('.color-layer').forEach(im=>mask(im,x,y))
}
function invalidate(){if(!pending)pending=requestAnimationFrame(updateMasks)}
function deactivate(){position=null;invalidate()}
function move(e){
  if(detail.open||e.pointerType==='touch'&&e.type==='pointermove'&&!e.buttons)return;
  position=[e.clientX,e.clientY];invalidate()
}
window.addEventListener('pointermove',move,{passive:true});
window.addEventListener('pointerdown',move,{passive:true});
window.addEventListener('pointerup',e=>{if(e.pointerType==='touch')setTimeout(deactivate,500)},{passive:true});
window.addEventListener('blur',deactivate);
document.addEventListener('pointerleave',deactivate);
const nav=$('#bar');
const anchors=['work','photography','about'].map(id=>document.getElementById(id));
function scrollInfo(){
  nav.classList.toggle('tight',scrollY>60);
  const current=anchors.filter(el=>el.getBoundingClientRect().top<innerHeight*.46).pop();
  for(const link of $$('nav a')){
    if(link.hash==='#'+current?.id)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current')
  }
  invalidate()
}
window.addEventListener('resize',scrollInfo);window.addEventListener('scroll',scrollInfo,{passive:true});scrollInfo();
function menu(value){
  nav.classList.toggle('open',value);
  $('#menuButton').setAttribute('aria-expanded',String(value));
}
$('#menuButton').onclick=()=>menu(!nav.classList.contains('open'));
nav.addEventListener('click',e=>{if(e.target.closest('a, .resume-link'))menu(false)});
document.addEventListener('click',e=>{if(!nav.contains(e.target))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);$('#menuButton').focus()}});
smallScreen.addEventListener('change',()=>menu(false));
function setPhotoMode(mode){
  $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.mode)));
  photoButtons.forEach(b=>b.classList.toggle('full',mode==='color'))
}
$$('[data-mode]').forEach(b=>b.onclick=()=>setPhotoMode(b.dataset.mode));

let selected='',thumb=null,study=null,cleanup=()=>{};
function word(id){
  const mark=document.createElement('div');mark.className='wordmark '+id;
  mark.append($('[data-org="'+id+'"]').firstElementChild.cloneNode(true));
  mark.setAttribute('aria-hidden','true');return mark
}
function element(parent,tag,cls){
  const el=document.createElement(tag);if(cls)el.className=cls;parent.append(el);return el
}
function preview(id){
  if(selected===id)return;
  selected=id;
  thumb?.destroy();thumb=null;
  art.replaceChildren();
  art.setAttribute('aria-label','Open '+items[id].title);
  $$('.item').forEach(b=>b.classList.toggle('active',b.dataset.id===id));
  if(catFor(id)==='experience'){art.append(word(id));return}
  const c=element(art,id==='photo'?'img':'canvas',id==='photo'?'picture':'artwork');
  if(id==='ray')thumb=spheres(c);
  if(id==='cloth')thumb=saddle(c,'preview');
  if(id==='filters')thumb=edgesOfPhoto(c,120);
  if(id in PROJECT_ART)thumb=projectArt(id,c,art,'preview');
  if(id==='photo'){c.src='/portfolio-v3/frames/gate.webp';c.alt='Hakone garden preview'}
  element(art,'span','plus-frame').setAttribute('aria-hidden','true')
}
function populate(group,active){
  $$('[data-category]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.category===group)));
  $('#rows').replaceChildren();
  for(const id of categories[group]){
    const row=element($('#rows'),'button','item');row.dataset.id=id;
    const p=items[id];
    row.innerHTML='<span class="title">'+p.title+'</span><small>'+p.sub+'</small><i aria-hidden="true"></i>';
    row.onpointerenter=e=>{if(e.pointerType!=='touch')preview(id)};
    row.onfocus=()=>preview(id);
    row.onclick=()=>showProject(id);
  }
  selected='';preview(active||categories[group][0])
}
populate('projects');
$$('[data-category]').forEach(b=>b.onclick=()=>populate(b.dataset.category));
// Slide one full wordmark at a time, then leave the entire row legible at rest.
function affiliationStrip(){
  const rail=$('.affiliations'),view=$('.orgs'),track=$('.org-track'),toggle=$('.rail-toggle');
  let timer=0,animation=null,visible=false,paused=false,hovered=false,start=null,swiped=false;
  function schedule(){
    clearTimeout(timer);
    if(paused||motion.matches||animation||!visible||document.hidden||detail.open||hovered||
        start||track.querySelector(':focus-visible'))return;
    timer=setTimeout(()=>advance(1),5200)
  }
  function advance(direction){
    if(animation||motion.matches)return;
    view.scrollLeft=0;
    const forward=direction>0;
    const move=forward?track.firstElementChild:track.lastElementChild;
    // Keep each affiliation in the keyboard order just once, including during transitions.
    const extra=move.cloneNode(true);
    extra.setAttribute('aria-hidden','true');extra.tabIndex=-1;
    const step=move.getBoundingClientRect().width;
    if(forward)track.append(extra);else track.prepend(extra);
    const frames=[{transform:'none'},{transform:'translateX(-'+step+'px)'}];
    view.classList.add('moving');
    animation=track.animate(forward?frames:frames.reverse(),{
      duration:swiped?400:1340,easing:'cubic-bezier(.55,0,.24,1)'
    });
    animation.onfinish=()=>{
      extra.remove();
      if(forward)track.append(move);else track.prepend(move);
      view.classList.remove('moving');animation=null;schedule()
    }
  }
  toggle.onclick=()=>{
    paused=!paused;
    const label=(paused?'Resume':'Pause')+' affiliation scroller';
    toggle.setAttribute('aria-label',label);toggle.title=label;
    toggle.classList.toggle('paused',paused);schedule()
  };
  rail.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;schedule()}});
  rail.addEventListener('pointerleave',()=>{hovered=false;schedule()});
  track.addEventListener('focusin',e=>{
    if(!e.target.matches(':focus-visible'))return;
    animation?.finish();clearTimeout(timer);
    const b=e.target.getBoundingClientRect(),v=view.getBoundingClientRect();
    if(b.right>v.right+.5)view.scrollLeft+=b.right-v.right;
    if(b.left<v.left-.5)view.scrollLeft-=v.left-b.left
  });
  track.addEventListener('focusout',()=>requestAnimationFrame(()=>{
    if(!track.contains(document.activeElement))view.scrollLeft=0;
    schedule()
  }));
  track.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    swiped=false;start={x:e.clientX,y:e.clientY};schedule()
  });
  window.addEventListener('pointerup',e=>{
    if(!start)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    start=null;swiped=Math.abs(dx)>25&&Math.abs(dx)>Math.abs(dy);
    if(swiped)advance(dx<0?1:-1);
    schedule()
  });
  window.addEventListener('pointercancel',()=>{start=null;schedule()});
  track.addEventListener('click',e=>{
    const org=e.target.closest('[data-org]')?.dataset.org;
    if(!org||(swiped&&e.detail))return;
    clearTimeout(timer);showProject(org)
  });
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(rail);
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',()=>{animation?.finish();view.scrollLeft=0;schedule()});
  detail.addEventListener('close',schedule)
}
affiliationStrip();
bindFeatures(clothIcon,showProject);

art.onpointerenter=()=>thumb?.blue?.(true);
art.onpointerleave=()=>thumb?.blue?.(false);
art.onclick=()=>showProject(selected);

function stopStudy(){
  study?.destroy();study=null;cleanup();cleanup=()=>{}
}
let lastFocus=null;
function panel(tag){
  stopStudy();deactivate();inside.replaceChildren();$('#detailTag').textContent=tag;
  if(!detail.open){lastFocus=document.activeElement;detail.showModal()}
  detail.scrollTop=0;
  $('#dismiss').focus({preventScroll:true})
}
function shut(){
  stopStudy();detail.close();inside.replaceChildren();
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
}
detail.addEventListener('cancel',e=>{e.preventDefault();shut()});
$('#dismiss').onclick=shut;
function jump(id){
  shut();history.replaceState(null,'','#'+id);
  document.getElementById(id).scrollIntoView({behavior:motion.matches?'instant':'smooth'})
}
function pager(prevLabel,prevAction,nextLabel,nextAction){
  const foot=element(inside,'div','project-foot');
  const a=element(foot,'button');a.textContent=prevLabel;a.onclick=prevAction;
  const b=element(foot,'button');b.textContent=nextLabel;b.onclick=nextAction
}
function setRange(control,label,min,max,value,fmt,fn){
  control.innerHTML='<label for="adjust">'+label+'</label><input type="range" id="adjust"><output for="adjust"></output>';
  const input=$('#adjust'),out=control.querySelector('output');
  Object.assign(input,{min,max,value});
  out.textContent=fmt(value);
  input.oninput=()=>{out.textContent=fmt(+input.value);fn(+input.value)};
  return input
}
function notes(demo,ctrl){
  const box=element(demo,'div','inspection');
  const im=element(box,'img');im.src='/portfolio-v3/frames/gate.webp';im.alt='Three details in the garden composition';
  const memo=element(ctrl,'p','observation');memo.setAttribute('aria-live','polite');
  const info=[
    [23,45,'The dark frame around the garden draws the eye to the sunlit center.'],
    [49,26,'The leaves near the camera are out of focus. They separate the foreground from the path.'],
    [54,73,'The bright path bends toward the lantern. Moving the camera slightly could keep the fence out of the frame.']
  ];
  const buttons=info.map(([x,y,t],i)=>{
    const b=element(box,'button','hot');b.style.left=x+'%';b.style.top=y+'%';b.textContent=i+1;
    b.setAttribute('aria-label','Composition detail '+(i+1));
    b.onclick=()=>{buttons.forEach(q=>q.setAttribute('aria-pressed',String(b===q)));memo.textContent=t};return b
  });
  buttons[0].click()
}
function makeStudy(id){
  const demo=$('#demo'),ctrl=$('#control');
  if(catFor(id)==='experience'){demo.append(word(id));ctrl.hidden=true;return}
  if(id==='photo'){notes(demo,ctrl);return}
  const canvas=element(demo,'canvas');
  canvas.setAttribute('role','img');
  if(id==='ray'){
    canvas.setAttribute('aria-label','Three spheres reflecting a movable studio light');
    study=spheres(canvas);
    const input=setRange(ctrl,'Light angle',-135,180,38,v=>v+'°',v=>study.set(v));
    const moveLight=e=>{
      const box=canvas.getBoundingClientRect();input.value=-135+315*clamp((e.clientX-box.left)/box.width);
      input.oninput()
    };
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);moveLight(e)};
    canvas.onpointermove=e=>{if(e.buttons)moveLight(e)}
  }else if(id==='cloth'){
    canvas.setAttribute('aria-label','A saddle mesh with four spring-mounted anchors');
    study=saddle(canvas,'demo');
    setRange(ctrl,'Restoring force',25,200,100,v=>v+'%',v=>{study.spring=v/100});
    const nudge=element(ctrl,'button','switch');nudge.textContent='Ripple';nudge.onclick=()=>study.impulse();
    if(motion.matches){nudge.hidden=true;ctrl.hidden=true}
  }else if(id in PROJECT_ART){
    const [label,action]={
      diffusion:['Particles that denoise into an image','Denoise'],
      nerf:['Cameras casting rays into a cube that builds a teapot','Cast rays'],
      stitching:['Two photos joined by matching features','Stitch'],
      rgb:['Three color plates of a church photograph','Align']}[id];
    canvas.setAttribute('aria-label',label);
    study=projectArt(id,canvas,canvas,'study');
    const btn=element(ctrl,'button','switch');btn.textContent=action;btn.setAttribute('aria-pressed','false');
    btn.onclick=()=>{const v=btn.getAttribute('aria-pressed')!=='true';btn.setAttribute('aria-pressed',String(v));study.set(v)}
  }else if(id==='filters'){
    canvas.setAttribute('aria-label','Edges of a garden photograph');
    study=edgesOfPhoto(canvas,120);
    const input=setRange(ctrl,'Threshold',0,510,120,v=>v,v=>study.set(v));
    const btn=element(ctrl,'button','switch');btn.textContent='Original';
    btn.onclick=()=>{input.disabled=!input.disabled;btn.textContent=input.disabled?'Edges':'Original';
      if(input.disabled)study.original();else study.set(+input.value)};
    canvas.style.cursor='pointer';canvas.onclick=()=>btn.click()
  }
}
function showProject(id){
  const p=items[id],isWork=catFor(id)==='experience';
  panel(isWork?'Experience':'Project study');
  const body=element(inside,'div','detail-body');
  body.innerHTML='<div class="demo-wrap"><div id="demo"></div><div class="control-line" id="control"></div></div><article><h2 id="detailTitle" class="detail-title">'+p.title+'</h2><p class="overline">'+p.tag+'</p>'+p.paragraphs.map(t=>'<p class="story-text">'+t+'</p>').join('')+'</article>';
  const content=body.querySelector('article');
  if(id==='photo'||id==='filters'){
    const link=element(content,'button','text-link');link.textContent='View the photographs';
    link.onclick=()=>jump('photography')
  }else if(id==='vive'){
    const link=element(content,'a','text-link');
    link.href='https://vivecenter.berkeley.edu/';link.target='_blank';link.rel='noopener';
    link.textContent='Visit the center ↗'
  }else if(isWork){
    const link=element(content,'button','text-link');link.textContent='View résumé';link.onclick=showResume
  }
  pager(isWork?'All experience':'All projects',()=>{populate(catFor(id),id);jump('work')},'Next · '+items[p.next].title,()=>showProject(p.next));
  makeStudy(id)
}
function showResume(){
  panel('Résumé');inside.append($('#cv').content.cloneNode(true));$('#print').onclick=()=>window.print()
}
$$('.resume-link').forEach(b=>b.addEventListener('click',showResume));
function showFrame(i){
  panel('Photography · Saratoga, CA');
  const im=photoButtons[i].querySelector('img');
  const box=element(inside,'div','zoom-image');box.id='detailTitle';
  const full=element(box,'img');full.src=im.src;full.alt=im.alt;
  pager('Hakone Gardens',shut,i===0?'View detail':'View full frame',()=>showFrame(1-i));
  const arrows=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key))showFrame(1-i)};
  document.addEventListener('keydown',arrows);
  cleanup=()=>document.removeEventListener('keydown',arrows)
}
photoButtons.forEach((b,i)=>b.onclick=()=>showFrame(i));
