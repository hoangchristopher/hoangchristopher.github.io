'use strict';
const items = {
  ray:{
    title:'Ray Tracer',sub:'Rendering · C++',line:'Mirrored spheres lit by a path tracer I wrote in C++.',tag:'Computer graphics',next:'cloth',
    paragraphs:[
      'My first ray tracer changed the way I look at everyday reflections. A bright patch on a polished sphere can tell you the shape of a window outside the frame.',
      'In C++, I built a bounding volume hierarchy to skip large parts of a scene, traced indirect light and used adaptive sampling to spend more time on noisy pixels.',
      'This browser study traces rays through a smaller scene. Move the light and watch the bright rectangles travel across the mirrored spheres.'
    ]
  },
  cloth:{
    title:'Cloth Simulator',sub:'Simulation · C++',line:'A grid of masses and springs that bends, collides and drapes.',tag:'Computer graphics',next:'diffusion',
    paragraphs:[
      'A sheet of cloth has to bend easily while resisting a pull along its edges. I modeled those forces with a grid of point masses and springs, then handled collisions with other surfaces and the cloth itself.',
      'The small saddle on my homepage is this same cloth. Drag one of the four larger dots here, then press the middle. The anchors give a little and spring back, while the center bends much further.'
    ]
  },
  diffusion:{
    title:'Fun With Diffusion Models',sub:'Generative models · PyTorch',line:'Turning pure noise into pictures, one denoising step at a time.',tag:'Deep learning',next:'nerf',
    paragraphs:[
      'How does a model turn pure noise into a picture? I worked through the sampling loop of a pretrained diffusion model one step at a time, from adding noise in the forward process to removing it again with iterative denoising.',
      'With that loop in place, I used classifier-free guidance, image-to-image translation and inpainting to edit the Campanile and my own drawings. I then trained denoising and flow matching UNets from scratch in PyTorch.',
      'Hover over the particles, or press Denoise, to watch them settle into an image. Each time you come back, they form a different one.'
    ]
  },
  nerf:{
    title:'Neural Radiance Fields',sub:'3D reconstruction · PyTorch',line:'A 3D scene learned from photos of my computer mouse.',tag:'Computer vision',next:'stitching',
    paragraphs:[
      'A neural radiance field learns a whole 3D scene from ordinary photographs. Given a position and a viewing direction, the network returns a color and a density, and volume rendering turns those values into new views.',
      'I calibrated my camera with ArUco tags and photographed a dome of views around my computer mouse. I then built the ray generation, point sampling and volume rendering in PyTorch and trained a NeRF on those photos.',
      'Hover over the scene, or press Cast rays, to send rays from each camera. Every pulse adds another piece of the teapot.'
    ]
  },
  stitching:{
    title:'(Auto)Stitching Photo Mosaics',sub:'Image stitching · Python',line:'Photos warped and blended into one wider view.',tag:'Computational photography',next:'rgb',
    paragraphs:[
      'Two photos taken from the same spot can be combined into one wider view, as long as you know how one image maps onto the other. That mapping is a homography.',
      'I recovered homographies from point correspondences, then warped and blended photos of a plaza and a creek into mosaics. Later I automated the matching with Harris corners, feature descriptors and RANSAC.',
      'Hover over the photos, or press Stitch, to reel them together until their matching features meet.'
    ]
  },
  rgb:{
    title:'Images of the Russian Empire',sub:'Image alignment · Python',line:'Glass-plate photos aligned into color, channel by channel.',tag:'Computational photography',next:'filters',
    paragraphs:[
      'Sergei Prokudin-Gorskii photographed the Russian Empire on glass plates, exposing each scene three times through blue, green and red filters. Stacking the three plates gives a color photograph, but only if they line up.',
      'I aligned the channels by searching for the shift with the highest normalized cross-correlation, then used an image pyramid to align the large scans from coarse to fine. A few images, such as the Emir and the Cathedral, needed extra care before they lined up.',
      'Hover over the plates, or press Align, to slide the three channels into one image.'
    ]
  },
  filters:{
    title:'Filters & Frequencies',sub:'Image processing · Python',line:'Splitting a photograph into its blurs and its edges.',tag:'Computational photography',next:'photo',
    paragraphs:[
      'Where does a branch end and the background begin? I studied how convolution, gradients and image frequencies can isolate the structures that make an image legible.',
      'Here, a Sobel filter measures brightness changes in two directions. Raise the threshold to keep only the strongest edges in my photograph from Hakone Gardens.'
    ]
  },
  photo:{
    title:'PhotoGENic',sub:'Photography tools · Interaction design',line:'A phone assistant that helps photographers fix a shot.',tag:'UC Berkeley · Team project',next:'ray',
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
    title:'Sky Computing Lab',sub:'Undergraduate Researcher · 2025–26',tag:'UC Berkeley · 2025–26',next:'boeing',
    paragraphs:['I helped move machine learning code into a shared framework. Each pipeline needed to produce comparable results after the migration.',
    'I worked on automated checks and a standardized scoring system for running models across different tasks.']
  },
  vive:{
    title:'FHL Vive Center',sub:'Enhanced reality · 2024–25',tag:'UC Berkeley · 2024–25',next:'nasa',
    paragraphs:['I was part of the FHL Vive Center for Enhanced Reality at UC Berkeley. The center supports research in virtual reality, augmented reality and artificial intelligence.']
  },
  boeing:{
    title:'Boeing',sub:'Software Engineer Intern · 2025',tag:'Seattle, WA · Summer 2025',next:'vive',
    paragraphs:['At Boeing I worked on the tools engineers depend on to build and ship software. I integrated unit testing and automatic documentation into the delivery pipeline.',
    'I also set up a cloud development environment in AWS for more than 50 developers.']
  },
  nasa:{
    title:'NASA',sub:'Community College Aerospace Scholars · 2024',tag:'NASA · Scholar program',next:'visa',
    paragraphs:['While at community college, I participated in NASA Community College Aerospace Scholars, a program for community college students interested in STEM and space exploration.']
  }
};
const categories={projects:['ray','cloth','diffusion','nerf','stitching','rgb','filters','photo'],experience:['visa','sky','vive','boeing','nasa']};
const catFor=key=>categories.projects.includes(key)?'projects':'experience';
const PAGE=document.body.dataset.page;
const detail=$('#detail'),inside=$('#inside'),panelHooks=[];
const MARKS={visa:'visa.svg',boeing:'boeing.svg',nasa:'nasa.svg',vive:'vive.png'};
function orgMark(id){
  const mark=document.createElement('div');mark.className='wordmark '+id;mark.setAttribute('aria-hidden','true');
  if(MARKS[id]){const im=document.createElement('img');im.src='/portfolio-v3/marks/'+MARKS[id];im.alt='';im.className='logo';mark.append(im)}
  else mark.innerHTML='<span class="lab-name">Sky<span>Computing<br>Lab</span></span>';
  return mark
}
function element(parent,tag,cls){
  const el=document.createElement(tag);if(cls)el.className=cls;parent.append(el);return el
}
// Bar: tighten on scroll; the phone menu.
const nav=$('#bar');
const tighten=()=>nav.classList.toggle('tight',scrollY>60);
addEventListener('scroll',tighten,{passive:true});tighten();
function menu(value){
  nav.classList.toggle('open',value);
  $('#menuButton').setAttribute('aria-expanded',String(value));
}
$('#menuButton').onclick=()=>menu(!nav.classList.contains('open'));
nav.addEventListener('click',e=>{if(e.target.closest('a, .resume-link'))menu(false)});
document.addEventListener('click',e=>{if(!nav.contains(e.target))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);$('#menuButton').focus()}});
smallScreen.addEventListener('change',()=>menu(false));
// Sound: the switch, and a soft tap for every other button and link.
const soundSwitch=$('#sound');
function paintSound(){soundSwitch.setAttribute('aria-pressed',String(sfx.on));soundSwitch.title=sfx.on?'Sound on':'Sound off'}
soundSwitch.onclick=()=>{sfx.toggle();paintSound()};paintSound();
// Runs after the element's own handler, so a click that opened or closed the overlay is already heard (sfx drops the tap).
document.addEventListener('click',e=>{
  if(e.defaultPrevented)return;
  const hit=e.target.closest('a[href], button');if(!hit||hit.id==='sound')return;
  // A link to another page on this site waits a moment so its tap is heard before the page unloads.
  if(hit.matches('a[href]')&&sfx.tap()&&isPageLink(hit,e)){e.preventDefault();setTimeout(()=>{location.href=hit.href},90)}
  else if(!hit.matches('a[href]'))sfx.tap()
});
function isPageLink(a,e){
  if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target&&a.target!=='_self'||a.hasAttribute('download'))return false;
  const url=new URL(a.href,location.href);
  return url.origin===location.origin&&(url.pathname!==location.pathname||url.search!==location.search)
}
let study=null,cleanup=()=>{};
function stopStudy(){
  study?.destroy();study=null;cleanup();cleanup=()=>{}
}
let lastFocus=null;
function panel(tag){
  stopStudy();panelHooks.forEach(f=>f());inside.replaceChildren();$('#detailTag').textContent=tag;
  if(!detail.open){lastFocus=document.activeElement;detail.showModal();sfx.open()}
  detail.scrollTop=0;
  $('#dismiss').focus({preventScroll:true})
}
function shut(){
  if(detail.open)sfx.close();
  stopStudy();detail.close();inside.replaceChildren();
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
}
detail.addEventListener('cancel',e=>{e.preventDefault();shut()});
$('#dismiss').onclick=shut;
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
  if(catFor(id)==='experience'){demo.append(orgMark(id));ctrl.hidden=true;return}
  if(id==='photo'){notes(demo,ctrl);return}
  const canvas=element(demo,'canvas');
  canvas.setAttribute('role','img');
  if(id==='ray'){
    canvas.setAttribute('aria-label','Three spheres reflecting a movable studio light');
    study=spheres(canvas);
    let lightStep=Math.round(38/15);
    const input=setRange(ctrl,'Light angle',-135,180,38,v=>v+'°',v=>{study.set(v);const k=Math.round(v/15);if(k!==lightStep){lightStep=k;sfx.tick()}});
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
    const nudge=element(ctrl,'button','switch');nudge.textContent='Ripple';nudge.onclick=()=>{study.impulse();sfx.whump(.7)};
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
  if(id==='vive'){
    const link=element(content,'a','text-link');
    link.href='https://vivecenter.berkeley.edu/';link.target='_blank';link.rel='noopener';
    link.textContent='Visit the center ↗'
  }else if(isWork){
    const link=element(content,'button','text-link');link.textContent='View résumé';link.onclick=showResume
  }
  const home=isWork?'work':'projects';
  pager(isWork?'All experience':'All projects',()=>{
    if(PAGE===home){shut();window.onItemList?.(id)}else{sfx.close();setTimeout(()=>{location.href='/v2/'+home+'/?select='+id},90)}
  },'Next · '+items[p.next].title,()=>showProject(p.next));
  makeStudy(id)
}
function showResume(){
  panel('Résumé');inside.append($('#cv').content.cloneNode(true));$('#print').onclick=()=>window.print()
}
$$('.resume-link').forEach(b=>b.addEventListener('click',showResume));

// Old one-page links forward to their pages; an item id opens its overlay where it can be drawn.
const OLD={work:'projects',photography:'about',about:'about'};
let hashId='';
try{hashId=decodeURIComponent(location.hash.slice(1))}catch{}
if(PAGE==='home'&&Object.hasOwn(OLD,hashId))location.replace('/v2/'+OLD[hashId]+'/');
else if(Object.hasOwn(items,hashId)&&(catFor(hashId)==='experience'||typeof projectArt==='function'))
  addEventListener('load',()=>showProject(hashId),{once:true});
// Arriving from another page's "All ..." button: highlight the entry without opening it.
const selectId=new URLSearchParams(location.search).get('select');
if(selectId&&Object.hasOwn(items,selectId))addEventListener('load',()=>window.onItemList?.(selectId),{once:true});
