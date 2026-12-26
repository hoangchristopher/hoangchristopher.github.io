'use strict';
// The sideways project row: Home's hero row and the Projects page's centre stage.
// Unless motion is reduced it drifts left forever: live copies sit beside the originals and the scroll
// position wraps by exactly one set's width, so the seam never shows. A mouse resting on a project,
// keyboard focus, a touch, or any hand scroll pauses it; it resumes HOLD ms later.
// With stage on, every project is sized and faded by its distance from the centre, the nearest one
// carries .focus. A mouse resting on a side project makes it the focus and slides it to the centre; while
// the mouse travels after it, the hover area is the convex hull of where the mouse was and the centre slot,
// and once the mouse reaches the centre the hover area is just that project. Leaving slides the row back.
// Under the stage a tick ruler (one long tick per project, four short between) moves past a still centre mark.

// Scale and opacity d slots from the centre: 1/1 at 0, .65/.6 at 1, .45/.3 from 2 on. Between two of
// those steps the look holds, then changes over the middle STAGE_EASE of the slot on an ease curve.
const STAGE_LOOK=[[1,1],[.65,.6],[.45,.3]],STAGE_EASE=.4;
function stageLook(d){
  d=Math.min(Math.abs(d),2);
  const i=Math.min(Math.floor(d),1),a=STAGE_LOOK[i],b=STAGE_LOOK[i+1];
  const u=Math.min(Math.max((d-i-(1-STAGE_EASE)/2)/STAGE_EASE,0),1),t=u*u*(3-2*u);
  return {scale:a[0]+(b[0]-a[0])*t,opacity:a[1]+(b[1]-a[1])*t}
}
// Index of the centre closest to mid; the first one wins a tie.
function nearestIndex(centres,mid){
  let best=0;
  for(let i=1;i<centres.length;i++)if(Math.abs(centres[i]-mid)<Math.abs(centres[best]-mid))best=i;
  return best
}
// x moved by whole periods into [lo, lo+period); unchanged when there is no period.
function wrapLoop(x,lo,period){return period>0?lo+((x-lo)%period+period)%period:x}
// Convex hull of [x,y] points (monotone chain), anticlockwise in screen space; collinear points dropped.
function convexHull(points){
  const p=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const half=list=>{const h=[];for(const q of list){while(h.length>1&&cross(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q)}h.pop();return h};
  return [...half(p),...half(p.reverse())]
}
// Whether [x,y] is inside (or on) a hull from convexHull.
function inHull(hull,[x,y]){
  if(hull.length<3)return false;
  for(let i=0;i<hull.length;i++){
    const a=hull[i],b=hull[(i+1)%hull.length];
    if((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])<0)return false
  }
  return true
}
// The hover area while the mouse follows a project to the centre: the hull of the centre slot's box and a
// box round the mouse, PAD on the side away from the centre and above and below, EDGE towards it.
function chaseHull([mx,my],box,PAD=32,EDGE=12){
  const away=mx>=(box.left+box.right)/2;
  const l=mx-(away?EDGE:PAD),r=mx+(away?PAD:EDGE),t=my-PAD,b=my+PAD;
  return convexHull([[l,t],[r,t],[r,b],[l,b],[box.left,box.top],[box.right,box.top],[box.right,box.bottom],[box.left,box.bottom]])
}
// Ticks of the ruler: each project's centre x, with MINOR evenly spaced ticks between neighbours.
const RULER_MINOR=4;
function rulerTicks(xs){
  const out=[];
  xs.forEach((x,i)=>{
    out.push({x,major:true,i});
    const n=xs[i+1];if(n===undefined)return;
    for(let k=1;k<=RULER_MINOR;k++)out.push({x:x+(n-x)*k/(RULER_MINOR+1),major:false})
  });
  return out
}

function featureScroller(row,toggle,{stage=false,ruler=null,onHover=null}={}){
  const SPEED=28,HOLD=4000;
  let pos=0,set=0,last=0,frame=0,paused=false,mouse=null,focused=false,touching=false,holdUntil=0,onScreen=false;
  let resync=false,placed=false,pending=null,current=null;
  // Stage hover: hover={b,hull,box} while a project holds the focus; home is where the row slides back to;
  // slide is the running slide {from,to,t0}. hand: the row was last moved by hand, so passing projects tick.
  const SLIDE=300;
  let hover=null,home=null,slide=null,hand=false;
  const fade=()=>{
    const max=row.scrollWidth-row.clientWidth;
    row.classList.toggle('more-left',row.scrollLeft>2);
    row.classList.toggle('more-right',row.scrollLeft<max-2)
  };
  const items=()=>[...row.querySelectorAll('.feature')];
  const originals=()=>[...row.querySelectorAll('.feature:not(.copy)')];
  // One set's width: from the first item to the item one set later. 0 while the copies are hidden (reduced motion).
  const period=()=>{const all=items(),b=all[originals().length];return b&&b.offsetParent?b.offsetLeft-all[0].offsetLeft:0};
  // Home wraps at the end of the first set. The stage keeps its centre inside the originals' set,
  // so a centred original (Tab focus, ?select) never wraps away.
  function wrap(x,P){
    if(!stage)return P>0&&x>=P?x-P:x;
    const o=originals()[0];if(!o||P<=0)return x;
    const slot=P/originals().length;
    return wrapLoop(x,o.offsetLeft+o.offsetWidth/2-slot/2-row.clientWidth/2,P)
  }
  function paintStage(){
    if(!stage)return;
    const shown=items().filter(b=>b.offsetParent);if(!shown.length)return;
    const slot=shown[1]?shown[1].offsetLeft-shown[0].offsetLeft:shown[0].offsetWidth;
    const mid=row.scrollLeft+row.clientWidth/2,centres=shown.map(b=>b.offsetLeft+b.offsetWidth/2);
    // A hovered project is the focus, at full size where it stands; every other one is at least side size.
    const hovered=hover?.b;
    shown.forEach((b,i)=>{
      const d=(centres[i]-mid)/slot;
      const {scale,opacity}=stageLook(!hovered?d:b===hovered?0:Math.max(Math.abs(d),1));
      b.style.setProperty('--stage-scale',scale.toFixed(3));b.style.setProperty('--stage-opacity',opacity.toFixed(3))
    });
    const near=hovered||shown[nearestIndex(centres,mid)];
    if(near!==current){
      current?.classList.remove('focus');near.classList.add('focus');current=near;
      if(hand&&!hover)sfx.tick()
    }
    if(ruler)drawRuler(shown,centres,shown[nearestIndex(centres,mid)])
  }
  // The ruler under the stage: ticks move with the row, the centre mark stays put, the tick under it is lit.
  function drawRuler(shown,centres,lit){
    const c=ruler,box=c.getBoundingClientRect();if(!box.width)return;
    const d=screenRatio(),W=Math.round(box.width*d),H=Math.round(box.height*d);
    if(c.width!==W||c.height!==H){c.width=W;c.height=H}
    const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,box.width,box.height);
    const p=row.getBoundingClientRect(),shift=p.left-row.scrollLeft-box.left;
    const mark=p.left+row.clientWidth/2-box.left,fadeW=56,h=box.height;
    const alpha=x=>Math.max(0,Math.min(1,x/fadeW,(box.width-x)/fadeW));
    const litX=lit.offsetLeft+lit.offsetWidth/2;
    for(const t of rulerTicks(centres)){
      const x=t.x+shift;if(x<-2||x>box.width+2)continue;
      const on=t.major&&t.x===litX;
      g.globalAlpha=alpha(x)*(on?1:t.major?.75:.55);
      g.fillStyle=on?'#fff':t.major?'#8a8a8a':'#4a4a4a';
      const len=on?h-6:t.major?(h-6)*.6:(h-6)*.3;
      g.fillRect(Math.round(x)-(on?1:.5),h-len,on?2:1,len)
    }
    // The centre mark: a small triangle pointing down at the tick under it.
    g.globalAlpha=1;g.fillStyle='#fff';
    g.beginPath();g.moveTo(mark-4,0);g.lineTo(mark+4,0);g.lineTo(mark,5);g.closePath();g.fill()
  }
  function centre(b,behavior='instant'){
    if(!row.clientWidth){pending=b;return}
    const left=b.offsetLeft+b.offsetWidth/2-row.clientWidth/2;
    row.scrollTo({left,behavior});pos=set=behavior==='instant'?row.scrollLeft:left;paintStage()
  }
  const running=()=>!paused&&!motion.matches&&onScreen&&!document.hidden&&!$('#detail').open;
  // Only a mouse resting on a project pauses the row, not one in the gaps. Checked every frame, since the row slides under a still mouse.
  const inBox=(r,[x,y])=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
  const under=()=>mouse&&items().find(b=>{const r=b.getBoundingClientRect();return r.width&&inBox(r,mouse)});
  const onProject=()=>stage?!!hover:!!under();
  const centreLeft=b=>b.offsetLeft+b.offsetWidth/2-row.clientWidth/2;
  // Where b sits at full size once centred, in screen space.
  function centreBox(b){
    const p=row.getBoundingClientRect(),w=b.offsetWidth,left=p.left+row.clientWidth/2-w/2,top=p.top+b.offsetTop;
    return {left,right:left+w,top,bottom:top+b.offsetHeight}
  }
  function slideTo(left){
    if(motion.matches){slide=null;row.scrollLeft=left;pos=set=row.scrollLeft;if(!hover)home=null;return}
    slide={from:row.scrollLeft,to:left,t0:performance.now()};kick()
  }
  function setHover(next){
    if(hover?.b!==next?.b){hover?.b.classList.remove('hovered');next?.b.classList.add('hovered');onHover?.(next?.b||null)}
    hover=next;row.classList.toggle('holding',!!hover)
  }
  function release(){
    if(!hover)return;
    setHover(null);
    if(home!==null)slideTo(home)
  }
  // Called on every mouse move and every frame: keep, drop or take the hover.
  function hoverStep(){
    if(!stage)return;
    if(!mouse){release();return}
    if(hover){
      // Reaching the centre slot ends the chase: from here the hover area is just the project.
      if(hover.hull&&inBox(hover.box,mouse))hover.hull=null;
      if(hover.hull?inHull(hover.hull,mouse):inBox(hover.b.getBoundingClientRect(),mouse))return;
      release()
    }
    const b=under();if(!b)return;
    const left=centreLeft(b);
    if(home===null&&Math.abs(left-row.scrollLeft)<2){setHover({b,hull:null,box:null});return}
    if(home===null)home=row.scrollLeft;
    const box=centreBox(b);
    setHover({b,box,hull:chaseHull(mouse,box)});
    slideTo(left)
  }
  function tick(t){
    frame=0;if(!running()&&!slide){last=0;return}
    const dt=last?Math.min(50,t-last):16;last=t;
    if(slide){
      const k=Math.min(1,(t-slide.t0)/SLIDE),e=1-(1-k)**3;
      row.scrollLeft=slide.from+(slide.to-slide.from)*e;pos=set=row.scrollLeft;
      if(k>=1){slide=null;if(!hover){home=null;holdUntil=0}}
      hoverStep();paintStage();
      frame=requestAnimationFrame(tick);return
    }
    const P=period();
    // Back on screen (List -> Row): hiding the row resets its scroll, which isn't a hand scroll, so no hold comes of it.
    if(resync){resync=false;set=pos=row.scrollLeft}
    // Anything else that moved the row (scrollbar, wheel, scrollIntoView) wins; wait before resuming.
    if(Math.abs(row.scrollLeft-set)>2)hold();
    hoverStep();
    if(t>=holdUntil&&!onProject()&&!focused&&!touching){
      hand=false;pos=wrap(pos+SPEED*dt/1000,P);row.scrollLeft=pos;set=row.scrollLeft
    }else{
      // Someone is scrolling by hand: follow them, and keep the loop endless at the seam.
      // A hovered project stays where it is: the row only wraps again once it is back home.
      const x=hover||home!==null?row.scrollLeft:wrap(row.scrollLeft,P);if(x!==row.scrollLeft)row.scrollLeft=x;
      pos=set=row.scrollLeft
    }
    paintStage();
    frame=requestAnimationFrame(tick)
  }
  function kick(){if(!frame&&(running()||slide))frame=requestAnimationFrame(tick)}
  const hold=()=>{holdUntil=performance.now()+HOLD;pos=row.scrollLeft};
  row.addEventListener('scroll',()=>{
    // A paused stage row is still endless: wrap here too (a centred original is always inside the range, so centre() isn't fought).
    if(stage&&!hover&&home===null){const x=wrap(row.scrollLeft,period());if(Math.abs(x-row.scrollLeft)>1){row.scrollLeft=x;pos=set=row.scrollLeft}}
    fade();paintStage()
  },{passive:true});
  // On the stage a vertical wheel moves the row sideways instead of the page.
  // Scrolling by hand takes over from a hover: the row stays where the hand puts it.
  function byHand(){hand=true;slide=null;home=null;setHover(null);hold()}
  function wheel(e){
    if(e.ctrlKey)return;
    const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(!d)return;
    e.preventDefault();byHand();row.scrollLeft+=d*(e.deltaMode===1?16:e.deltaMode===2?row.clientWidth:1)
  }
  if(stage)for(const el of [row,ruler].filter(Boolean))el.addEventListener('wheel',wheel,{passive:false});
  else row.addEventListener('wheel',hold,{passive:true});
  // The ruler: drag it to move the row, or click a long tick to bring its project to the centre.
  if(ruler){
    let drag=null;
    ruler.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      drag={x:e.clientX,start:e.clientX,id:e.pointerId,moved:false};ruler.setPointerCapture(e.pointerId);byHand()
    });
    ruler.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(Math.abs(e.clientX-drag.start)>4)drag.moved=true;
      row.scrollLeft-=e.clientX-drag.x;drag.x=e.clientX;hold()
    });
    const end=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const moved=drag.moved;drag=null;hold();if(moved||e.type!=='pointerup')return;
      const p=row.getBoundingClientRect(),shown=items().filter(b=>b.offsetParent);
      const x=e.clientX-p.left+row.scrollLeft,b=shown[nearestIndex(shown.map(b=>b.offsetLeft+b.offsetWidth/2),x)];
      if(b&&Math.abs(b.offsetLeft+b.offsetWidth/2-x)<=12){hand=false;centre(b,motion.matches?'instant':'smooth')}
    };
    ruler.addEventListener('pointerup',end);ruler.addEventListener('pointercancel',end)
  }
  // The stage repaints on every mouse move too, so hover takes the focus even when the row is still (reduced motion, paused).
  for(const type of ['pointerenter','pointermove'])row.addEventListener(type,e=>{if(e.pointerType==='mouse'){mouse=[e.clientX,e.clientY];hoverStep();paintStage()}});
  row.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){mouse=null;pos=row.scrollLeft;hoverStep();paintStage()}});
  row.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){touching=true;hand=true}hold()});
  for(const type of ['pointerup','pointercancel'])row.addEventListener(type,()=>{touching=false;hold()});
  row.addEventListener('focusout',e=>{if(!row.contains(e.relatedTarget)){focused=false;pos=row.scrollLeft}});
  row.addEventListener('focusin',e=>{
    // Keyboard focus pauses the row until focus leaves; the stage's other focus (a click, the overlay returning it) only holds.
    if(!stage||e.target.matches(':focus-visible'))focused=true;else hold();
    const b=e.target.closest('.feature');if(!b)return;
    const behavior=motion.matches?'instant':'smooth';
    // The stage brings a focused project to the centre; Home keeps it clear of the faded edges.
    if(stage){centre(b,behavior);return}
    const r=b.getBoundingClientRect(),p=row.getBoundingClientRect(),pad=56;
    if(r.right>p.right-pad)row.scrollBy({left:r.right-p.right+pad,behavior});
    else if(r.left<p.left+pad)row.scrollBy({left:r.left-p.left-pad,behavior})
  });
  toggle.addEventListener('click',()=>{
    paused=!paused;pos=row.scrollLeft;
    const label=(paused?'Resume':'Pause')+' project scroller';
    toggle.setAttribute('aria-label',label);toggle.title=label;toggle.classList.toggle('paused',paused);kick()
  });
  new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;if(onScreen){set=pos=row.scrollLeft;last=0;holdUntil=0;resync=true}kick()}).observe(row);
  new ResizeObserver(()=>{
    fade();
    // Hidden (List mode): snap again when it comes back.
    if(stage&&!row.clientWidth)row.classList.remove('ready');
    // The stage opens with a project centred: the one asked for, or the first.
    if(stage&&row.clientWidth&&(!placed||pending)){placed=true;const b=pending||originals()[0];pending=null;if(b)centre(b)}
    paintStage();
    // The first sizes are in place: from the next frame on, changes animate.
    if(stage&&row.clientWidth&&!row.classList.contains('ready'))requestAnimationFrame(()=>requestAnimationFrame(()=>row.classList.add('ready')))
  }).observe(row);fade();
  document.addEventListener('visibilitychange',()=>{last=0;kick()});
  motion.addEventListener('change',()=>{last=0;kick()});
  $('#detail').addEventListener('close',()=>{last=0;kick()});
  // held(): the project a hover holds the focus on, or null; a click anywhere on the row opens it.
  return {centre:b=>{placed=true;centre(b)},held:()=>hover?.b||null}
}
