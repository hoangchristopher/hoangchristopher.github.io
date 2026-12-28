'use strict';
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
// The contact icons sit just after HOANG. (measured, since the line's box is the width of CHRISTOPHER).
{
  const box=$('.name-box'),links=$('.name-box>.bio-links'),last=$('.display-name span:last-child');
  const place=()=>{
    const b=box.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(last);const r=range.getBoundingClientRect();
    links.style.left=(r.right-b.left)+'px';links.style.top=(r.top-b.top+r.height/2)+'px'
  };
  place();addEventListener('resize',place);document.fonts?.ready.then(place)
}
affiliationStrip();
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
