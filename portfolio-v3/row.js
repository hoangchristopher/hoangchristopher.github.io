'use strict';
// The sideways project row: Home's hero row and the Projects page's centre stage.
// Unless motion is reduced it drifts left forever: live copies sit beside the originals and the scroll
// position wraps by exactly one set's width, so the seam never shows. Keyboard focus, a touch, any hand
// scroll, or (Home's row only) a mouse resting on a project pauses it; it resumes HOLD ms later.
// With stage on, every project is sized and faded by its distance from the centre, the nearest one
// carries .focus. A mouse resting on a project makes it the focus where it stands, and the drift carries on
// under it, so the focus passes to whatever slides under the mouse next; a click
// on a side project brings it to the centre. Under the stage a compact tick ruler (a long tick per project,
// four short ones between, RULER_STEP apart) slides past a still centre mark as the row moves.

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
// Ticks of the ruler: each project's centre x, with RULER_MINOR evenly spaced ticks between neighbours.
// On the ruler a project is RULER_STEP*(RULER_MINOR+1) px from the next, whatever the row's slot width.
const RULER_MINOR=4,RULER_STEP=10;
function rulerTicks(xs){
  const out=[];
  xs.forEach((x,i)=>{
    out.push({x,major:true,i});
    const n=xs[i+1];if(n===undefined)return;
    for(let k=1;k<=RULER_MINOR;k++)out.push({x:x+(n-x)*k/(RULER_MINOR+1),major:false})
  });
  return out
}

// drift: false keeps the row still (Work's timeline); it moves only by hand, click, Tab or the ruler. toggle may then be null.
// label(item): text over that item's long tick on the ruler ('' for none). onFocus(item): the item at the centre changed.
// step: px between ruler ticks (RULER_STEP unless given). ends: the ticks run on past the first and last items, fading out.
// snap: once a hand scroll or a ruler drag settles, the nearest item glides to the centre (for a still row).
function featureScroller(row,toggle,{stage=false,ruler=null,drift=true,label=null,onFocus=null,step=RULER_STEP,ends=false,snap=false}={}){
  const per=step*(RULER_MINOR+1);
  const SPEED=28,HOLD=2000;
  let pos=0,set=0,last=0,frame=0,paused=false,mouse=null,focused=false,touching=false,holdUntil=0,onScreen=false;
  let resync=false,placed=false,pending=null,current=null,centreItem=null;
  // hand: the row was last moved by hand, so projects passing the centre tick.
  // glide: where a smooth centre() is heading; the loop doesn't wrap until it gets there (a copy may lie past the seam).
  // selected: the project a click brought to the centre. Until the drift moves again only it can be hovered
  // (or pause the row); a click on another project hands the selection over.
  let hand=false,glide=null,glideUntil=0,selected=null;
  const gliding=()=>{if(glide!==null&&(Math.abs(row.scrollLeft-glide)<1||performance.now()>glideUntil))glide=null;return glide!==null};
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
    const hovered=stage&&hoveredNow();
    shown.forEach((b,i)=>{
      const d=(centres[i]-mid)/slot;
      const {scale,opacity}=stageLook(!hovered?d:b===hovered?0:Math.max(Math.abs(d),1));
      b.style.setProperty('--stage-scale',scale.toFixed(3));b.style.setProperty('--stage-opacity',opacity.toFixed(3))
    });
    const nearest=shown[nearestIndex(centres,mid)],near=hovered||nearest;
    if(nearest!==centreItem){centreItem=nearest;onFocus?.(nearest)}
    if(near!==current){
      current?.classList.remove('focus');near.classList.add('focus');current=near;
      if(hand&&!hovered)sfx.tick()
    }
    if(ruler)drawRuler(centres.map(c=>(c-mid)/slot),shown)
  }
  // The ruler under the stage: ticks slide with the row past the still centre mark. at: each project's
  // distance from the centre in slots.
  function drawRuler(at,shown){
    const c=ruler,box=c.getBoundingClientRect();if(!box.width)return;
    const d=screenRatio(),W=Math.round(box.width*d),H=Math.round(box.height*d);
    if(c.width!==W||c.height!==H){c.width=W;c.height=H}
    const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,box.width,box.height);
    // With labels the ticks are shorter, so the text fits over them in the same height.
    const mark=box.width/2,h=box.height,fadeW=RULER_STEP*4,top=label?12:0;
    const alpha=x=>Math.max(0,Math.min(1,x/fadeW,(box.width-x)/fadeW));
    const ticks=rulerTicks(at.map(a=>mark+a*per));
    // Past the ends: short ticks, fading out over ENDS of them.
    if(ends&&ticks.length){
      const ENDS=12,first=ticks[0].x,last=ticks[ticks.length-1].x;
      for(let k=1;k<=ENDS;k++)for(const x of [first-k*step,last+k*step])ticks.push({x,major:false,fade:1-k/(ENDS+1)})
    }
    g.fillStyle='#7f7f7f';
    for(const t of ticks){
      const x=t.x;if(x<0||x>box.width)continue;
      g.globalAlpha=alpha(x)*(t.major?.6:.35)*(t.fade??1);
      const len=t.major?(label?14:22):(label?7:10);g.fillRect(Math.round(x-1.5),h-len,3,len);
      // Labels sit over their long ticks; the one at the centre mark is lit.
      const text=t.major&&label?label(shown[t.i]):'';
      if(text){
        const lit=Math.abs(x-mark)<per/2;
        g.save();g.globalAlpha=alpha(x)*(lit?1:.75);g.fillStyle=lit?'#f3f3f3':'#8a8a8a';
        g.font='500 11px Montserrat, Arial, sans-serif';g.textAlign='center';g.textBaseline='alphabetic';
        g.fillText(text,x,top-2);g.restore();g.fillStyle='#7f7f7f'
      }
    }
    g.globalAlpha=1;g.fillStyle='#f3f3f3';g.fillRect(Math.round(mark-1.5),top,3,h-top)
  }
  function centre(b,behavior='instant'){
    if(!row.clientWidth){pending=b;return}
    const left=b.offsetLeft+b.offsetWidth/2-row.clientWidth/2;
    if(behavior!=='instant'){glide=Math.max(0,Math.min(left,row.scrollWidth-row.clientWidth));glideUntil=performance.now()+1500}
    row.scrollTo({left,behavior});pos=set=behavior==='instant'?row.scrollLeft:left;paintStage()
  }
  const running=()=>drift&&!paused&&!motion.matches&&onScreen&&!document.hidden&&!$('#detail').open;
  // Only a mouse resting on a project pauses the row, not one in the gaps. Checked every frame, since the row slides under a still mouse.
  const inBox=(r,[x,y])=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
  const under=()=>mouse&&items().find(b=>{const r=b.getBoundingClientRect();return r.width&&inBox(r,mouse)});
  const hoveredNow=()=>{const u=under();return selected&&u!==selected?null:u};
  const onProject=()=>!!hoveredNow();
  function select(b){
    selected?.classList.remove('selected');selected=b;b?.classList.add('selected');row.classList.toggle('locked',!!b)
  }
  const slotWidth=()=>{const shown=items().filter(b=>b.offsetParent);return shown[1]?shown[1].offsetLeft-shown[0].offsetLeft:shown[0]?.offsetWidth||1};
  // Whether b is the project nearest the centre (within half a slot of it).
  const centred=b=>Math.abs(b.offsetLeft+b.offsetWidth/2-row.scrollLeft-row.clientWidth/2)<slotWidth()/2;
  function tick(t){
    frame=0;if(!running()){last=0;return}
    const dt=last?Math.min(50,t-last):16;last=t;

    const P=period();
    // Back on screen (List -> Row): hiding the row resets its scroll, which isn't a hand scroll, so no hold comes of it.
    if(resync){resync=false;set=pos=row.scrollLeft}
    // Anything else that moved the row (scrollbar, wheel, scrollIntoView) wins; wait before resuming.
    if(Math.abs(row.scrollLeft-set)>2)hold();
    if(t>=holdUntil&&(stage||!onProject())&&!focused&&!touching){
      // The drift moving again ends a click's selection: everything is hoverable once more.
      if(selected)select(null);
      hand=false;pos=wrap(pos+SPEED*dt/1000,P);row.scrollLeft=pos;set=row.scrollLeft
    }else{
      // Someone is scrolling by hand: follow them, and keep the loop endless at the seam.
      const x=gliding()?row.scrollLeft:wrap(row.scrollLeft,P);if(x!==row.scrollLeft)row.scrollLeft=x;
      pos=set=row.scrollLeft
    }
    paintStage();
    frame=requestAnimationFrame(tick)
  }
  function kick(){if(!frame&&running())frame=requestAnimationFrame(tick)}
  const hold=()=>{holdUntil=performance.now()+HOLD;pos=row.scrollLeft};
  // Snap: SETTLE ms after the last scroll, with no finger down and no ruler held, bring the nearest item to the centre.
  const SETTLE=180;let snapTimer=0,rulerHeld=false;
  function settle(){
    if(!snap)return;clearTimeout(snapTimer);
    snapTimer=setTimeout(()=>{
      if(rulerHeld||touching||gliding())return;
      const shown=items().filter(b=>b.offsetParent);if(!shown.length)return;
      const mid=row.scrollLeft+row.clientWidth/2,b=shown[nearestIndex(shown.map(x=>x.offsetLeft+x.offsetWidth/2),mid)];
      if(Math.abs(b.offsetLeft+b.offsetWidth/2-mid)>=1)centre(b,motion.matches?'instant':'smooth')
    },SETTLE)
  }
  row.addEventListener('scroll',()=>{
    if(!gliding())settle();
    // A paused stage row is still endless: wrap here too (a centred original is always inside the range, so centre() isn't fought).
    if(stage&&!gliding()){const x=wrap(row.scrollLeft,period());if(Math.abs(x-row.scrollLeft)>1){row.scrollLeft=x;pos=set=row.scrollLeft}}
    fade();paintStage()
  },{passive:true});
  // On the stage a vertical wheel moves the row sideways instead of the page.
  function byHand(){hand=true;glide=null;hold()}
  function wheel(e){
    if(e.ctrlKey)return;
    const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(!d)return;
    e.preventDefault();byHand();row.scrollLeft+=d*(e.deltaMode===1?16:e.deltaMode===2?row.clientWidth:1)
  }
  if(stage)for(const el of [row,ruler].filter(Boolean))el.addEventListener('wheel',wheel,{passive:false});
  else row.addEventListener('wheel',hold,{passive:true});
  // The ruler: drag it to move the row (its ticks follow the pointer), or click a long tick to bring its project to the centre.
  if(ruler){
    let drag=null;
    ruler.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      drag={x:e.clientX,start:e.clientX,id:e.pointerId,moved:false};rulerHeld=true;ruler.setPointerCapture(e.pointerId);byHand()
    });
    ruler.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(Math.abs(e.clientX-drag.start)>4)drag.moved=true;
      row.scrollLeft-=(e.clientX-drag.x)*slotWidth()/per;drag.x=e.clientX;hold()
    });
    const end=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const moved=drag.moved;drag=null;rulerHeld=false;hold();settle();if(moved||e.type!=='pointerup')return;
      // Each project's long tick sits per px on the ruler for every slot it is from the centre; take the one clicked.
      const box=ruler.getBoundingClientRect(),slot=slotWidth(),mid=row.scrollLeft+row.clientWidth/2;
      const shown=items().filter(b=>b.offsetParent),xs=shown.map(b=>box.left+box.width/2+(b.offsetLeft+b.offsetWidth/2-mid)/slot*per);
      const i=nearestIndex(xs,e.clientX);
      if(shown[i]&&Math.abs(xs[i]-e.clientX)<=6){hand=false;centre(shown[i],motion.matches?'instant':'smooth')}
    };
    ruler.addEventListener('pointerup',end);ruler.addEventListener('pointercancel',end)
  }
  // The stage repaints on every mouse move too, so hover takes the focus even when the row is still (reduced motion, paused).
  for(const type of ['pointerenter','pointermove'])row.addEventListener(type,e=>{if(e.pointerType==='mouse'){mouse=[e.clientX,e.clientY];paintStage()}});
  // With the drift off (paused, reduced motion) it never moves again, so leaving the row ends a selection instead.
  row.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){mouse=null;if(selected&&(paused||motion.matches))select(null);pos=row.scrollLeft;paintStage()}});
  row.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){touching=true;hand=true}hold()});
  for(const type of ['pointerup','pointercancel'])row.addEventListener(type,()=>{touching=false;hold();settle()});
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
  toggle?.addEventListener('click',()=>{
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
  // centre(b, behavior) brings b to the centre; centred(b) says whether it is the project at the centre.
  // glide(b): a click on b brings it to the centre and selects it. selected(): that project, or null.
  // at(x, y): the project under a screen point (the others ignore the mouse while one is selected).
  function glide_(b){select(b);hand=false;centre(b,motion.matches?'instant':'smooth')}
  const at=(x,y)=>items().find(b=>{const r=b.getBoundingClientRect();return r.width&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom});
  return {centre:(b,behavior)=>{placed=true;hand=false;centre(b,behavior)},centred,glide:glide_,selected:()=>selected,at}
}
