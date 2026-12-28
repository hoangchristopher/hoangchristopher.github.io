'use strict';
const display=$('.display-name');
const colored=display.cloneNode(true);colored.classList.add('colored');colored.setAttribute('aria-hidden','true');colored.removeAttribute('aria-label');
display.after(colored);
let position=null,pending=0;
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
  mask(colored,x,y)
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
keyboards($('#keyboard'),$('.kb-caption'));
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
// Draft (hero): where the previous companies sit. All but `current` drop EECS at UC Berkeley (the featured
// School item has it) and move the contact links up beside HOANG.
const hero=opt('hero');
if(hero!=='current'){
  $('.bio-school').remove();
  const box=$('.name-box'),links=$('.bio-links'),last=$('.display-name:not(.colored) span:last-child');
  box.append(links);
  const place=()=>{
    const b=box.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(last);const r=range.getBoundingClientRect();
    links.style.left=(r.right-b.left)+'px';links.style.top=(r.top-b.top+r.height/2)+'px'
  };
  place();addEventListener('resize',place);document.fonts?.ready.then(place)
}
if(hero==='inline'){
  // One line: Software Engineer | the scroller.
  const bio=$('.bio-line'),row=document.createElement('div');row.className='bio-row';
  bio.before(row);row.append(bio,$('.affiliations'));$('.affiliations .overline').remove()
}
if(hero==='words'||hero==='foot'){
  // Still, no scroller: names after Software Engineer, or small logos in the bottom line.
  const rail=$('.affiliations'),list=document.createElement('span');list.className='org-list';
  for(const b of $$('.org-track [data-org]')){
    if(hero==='words'){const n=document.createElement('button');n.dataset.org=b.dataset.org;n.setAttribute('aria-haspopup','dialog');
      n.textContent={visa:'Visa',boeing:'Boeing',nasa:'NASA',sky:'Sky Lab',vive:'Vive Center'}[b.dataset.org];list.append(n)}
    else list.append(b)
  }
  if(hero==='words')$('.bio-line').append(list);
  else{list.setAttribute('role','group');list.setAttribute('aria-label','Previously');$('.home-foot span').after(list)}
  list.addEventListener('click',e=>{const org=e.target.closest('[data-org]')?.dataset.org;if(org)showProject(org)});
  rail.remove()
}else affiliationStrip();
// Now: the featured project, job and school. Each draws live and plays on hover; a click goes to its page
// with it highlighted.
const picks=$$('.trio .pick');
for(const pick of picks){
  const kind=pick.dataset.pick,canvas=pick.querySelector('canvas');
  if(kind==='ray')wireSpheres(canvas,pick);
  else projectArt(kind==='visa'?'card':'campanile',canvas,pick,'icon');
  // A drag (moving the Ray Tracer's light, a swipe) is not a click: it shouldn't follow the link.
  let origin=null,moved=false;
  pick.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0){moved=false;origin={x:e.clientX,y:e.clientY,time:e.timeStamp}}});
  pick.addEventListener('pointermove',e=>{if(origin&&e.isPrimary&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>5)moved=true});
  pick.addEventListener('pointerup',e=>{if(origin&&e.timeStamp-origin.time>480)moved=true;origin=null});
  pick.addEventListener('pointercancel',()=>{origin=null;moved=true});
  pick.addEventListener('click',e=>{
    if(e.detail&&moved){e.preventDefault();moved=false;return}
  })
}
panelHooks.push(deactivate);
addEventListener('scroll',invalidate,{passive:true});addEventListener('resize',invalidate);
