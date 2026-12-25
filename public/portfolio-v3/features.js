'use strict';
// A live orthographic view of the ray-tracer scene. Rotate the camera and key light separately.
function wireSpheres(canvas,button){
  const ctx=canvas.getContext('2d'),sin=Math.sin,cos=Math.cos;
  const target=[0,0,0],now=[0,0,0],velocity=[0,0,0];
  let width,height,frame=0,previous=0,visible=false,drag=null;
  const count=22;
  // Subdivide each grid line so the silhouette and lighting stay smooth on high-DPI screens.
  function makeGrid(longs,lats){
    const steps=4,cols=longs*steps,rows=lats*steps,verts=[],segments=[],dots=[];
    for(let i=0;i<cols;i++)for(let j=0;j<=rows;j++){
      if(i%steps&&j%steps)continue;
      const u=i*TAU/cols,v=PI*(j/rows-.5);
      const p={x:cos(v)*sin(u),y:sin(v),z:cos(v)*cos(u)};
      verts[i*(rows+1)+j]=p;
      if(!((i%steps)||(j%steps))&&(j&&j<rows||i===0))dots.push(p)
    }
    for(let i=0;i<cols;i++)for(let j=0;j<=rows;j++){
      const idx=i*(rows+1)+j;
      if(j%steps===0&&j&&j<rows)segments.push([verts[idx],verts[((i+1)%cols)*(rows+1)+j]]);
      if(i%steps===0&&j<rows)segments.push([verts[idx],verts[idx+1]])
    }
    return {verts:verts.filter(Boolean),segments,dots}
  }
  const grids=[makeGrid(28,17),makeGrid(20,12),makeGrid(16,10)];
  const bins=Array.from({length:count},()=>[]);
  function draw(){
    if(!width||!height)return;
    const hot=clamp(now[0]),x=now[1],y=now[2];
    const yaw=-.035-.115*now[0]+x*.32,tilt=.224+y*.13+.045*now[0];
    const cy=cos(yaw),sy=sin(yaw),ct=cos(tilt),st=sin(tilt);

    // The light is fixed at the upper left at rest. Sliding the pointer sweeps it across the mesh.
    const az=-.92+hot*1.32+x*1.38,el=.69-y*.59;
    const lx=cos(el)*sin(az),ly=sin(el),lz=cos(el)*cos(az);
    const invH=1/Math.sqrt(2+2*lz),hx=lx*invH,hy=ly*invH,hz=(1+lz)*invH;
    const lines=[],points=[];
    for(let i=0;i<count;i++){
      const value=i/(count-1),accent=hot*clamp(.3+value*1.2);
      const a=Math.round(222-143*accent+Math.max(0,value-.79)*665*accent);
      const b=Math.round(229-76*accent+Math.max(0,value-.79)*405*accent);
      const shade=a+','+b+','+Math.round(239+16*accent);
      lines.push('rgba('+shade+','+(.27+value*.73)+')');
      points.push('rgba('+shade+','+(.62+value*.38)+')')
    }
    const objects=rayObjects.map(([X,Y,Z,R],i)=>{
      const z=Z*cy-X*sy;
      return {i,x:X*cy+Z*sy,y:Y*ct-z*st,R,depth:Y*st+z*ct}
    }).sort((a,b)=>a.depth-b.depth);
    // Adjust the framing in world space, keeping the smallest sphere in view at steep angles.
    const low=Math.min(...objects.map(o=>o.y-o.R)),high=Math.max(...objects.map(o=>o.y+o.R));
    const left=Math.min(...objects.map(o=>o.x-o.R)),right=Math.max(...objects.map(o=>o.x+o.R));
    const scale=Math.min(width/3.72,height/2.88,.91*height/(high-low),.93*width/(right-left));
    ctx.clearRect(0,0,width,height);ctx.lineCap='round';
    for(const {i,x:worldX,y:worldY,R} of objects){
      const cx=width*.5+scale*(worldX-(left+right)*.5),my=height*.5-scale*(worldY-(low+high)*.5),r=R*scale;
      const {verts,segments,dots}=grids[i];
      const spin=yaw+[.17,-.31,.28][i],pitch=tilt+[.06,.24,.05][i];
      const roll=[-.17,.2,-.3][i]+.075*x;
      const c=cos(roll),s=sin(roll),a=cos(pitch),b=sin(pitch),co=cos(spin),si=sin(spin);
      for(const p of verts){
        const u=p.x*co+p.z*si,z=p.z*co-p.x*si,v=p.y*a-z*b;
        const nx=u*c-v*s,ny=v*c+u*s,nz=p.y*b+z*a;
        p.sx=cx+r*nx;p.sy=my-r*ny;p.zView=nz;
        if(nz<-.14){p.light=0;continue}
        const diffuse=Math.max(0,nx*lx+ny*ly+nz*lz);
        const glow=Math.max(0,nx*hx+ny*hy+nz*hz);
        const fresnel=(1-Math.max(0,nz))**3;
        p.light=clamp(.07+.64*diffuse+.54*glow**29+.24*fresnel);
      }
      // Occlude the far spheres and cull each grid edge behind its own horizon.
      ctx.beginPath();ctx.arc(cx,my,r,0,TAU);
      ctx.fillStyle='#000';ctx.fill();ctx.strokeStyle=lines[12];ctx.lineWidth=.86;ctx.stroke();
      ctx.save();ctx.clip();
      const spot=ctx.createRadialGradient(cx+r*hx,my-r*hy,0,cx+r*hx,my-r*hy,r*.45);
      const glowColor= Math.round(237-hot*137)+','+Math.round(245-hot*80)+',255,';
      spot.addColorStop(0,'rgba(247,250,255,'+(.51+hot*.31)+')');
      spot.addColorStop(.14,'rgba('+glowColor+(.2+hot*.24)+')');
      spot.addColorStop(.47,'rgba('+glowColor+(.054+hot*.069)+')');
      spot.addColorStop(1,'rgba('+glowColor+'0)');
      ctx.fillStyle=spot;ctx.fillRect(cx-r,my-r,2*r,2*r);
      for(const bin of bins)bin.length=0;
      for(const edge of segments){
        const a=edge[0],b=edge[1];
        if(a.zView+b.zView<0)continue;
        const shade=Math.round(((a.light??0)+(b.light??0))*.5*(count-1));
        bins[shade].push(edge)
      }
      for(let band=0;band<count;band++){
        if(!bins[band].length)continue;
        ctx.beginPath();
        for(const [p,q] of bins[band]){ctx.moveTo(p.sx,p.sy);ctx.lineTo(q.sx,q.sy)}
        ctx.strokeStyle=lines[band];
        ctx.lineWidth=clamp(scale/84,.54,1.02)*(.91+band/(count-1)*.55);ctx.stroke()
      }
      for(const p of dots){
        if(p.zView<.085)continue;
        const bright=p.light;
        ctx.fillStyle=points[Math.round(bright*(count-1))];
        ctx.beginPath();ctx.arc(p.sx,p.sy,clamp(scale/67,.68,1.15)*(.68+bright*.62),0,TAU);ctx.fill()
      }
      ctx.restore()
    }
  }
  function request(){
    if(!frame&&visible&&!document.hidden&&!$('#detail').open)frame=requestAnimationFrame(tick)
  }
  function tick(time){
    frame=0;
    if(!visible||document.hidden||$('#detail').open)return;
    const dt=clamp(previous?(time-previous)*.001:1/60,.002,.04);previous=time;
    let settled=true;
    for(let i=0;i<3;i++){
      // Exact damped spring step, with a slower release than attack.
      const rate=target[0]?22:13,delta=now[i]-target[i],v=velocity[i]+rate*delta;
      const damp=Math.exp(-rate*dt);
      now[i]=target[i]+(delta+dt*v)*damp;
      velocity[i]=(velocity[i]-dt*v*rate)*damp;
      if(Math.abs(now[i]-target[i])>.0006||Math.abs(velocity[i])>.009)settled=false;
      if(motion.matches){now[i]=i===0?target[0]:0;velocity[i]=0}
    }
    draw();
    if(!motion.matches&&!settled)request();else previous=0
  }
  function point(e){
    if(!e.isPrimary||e.pointerType==='touch'&&!e.buttons)return;
    const box=canvas.getBoundingClientRect();
    target[0]=1;target[1]=clamp(2*(e.clientX-box.left)/box.width-1,-1,1);
    target[2]=clamp(2*(e.clientY-box.top)/box.height-1,-1,1);
    request()
  }
  function rest(){
    drag=null;target.fill(0);request()
  }
  button.addEventListener('pointerenter',point);
  button.addEventListener('pointermove',point);
  button.addEventListener('pointerleave',()=>{if(drag===null)rest()});
  button.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag=e.pointerId;button.setPointerCapture(drag);point(e)
  });
  button.addEventListener('pointerup',e=>{
    drag=null;
    if(e.pointerType!=='mouse'||!button.matches(':hover'))rest()
  });
  button.addEventListener('pointercancel',rest);
  button.addEventListener('focus',()=>{if(button.matches(':focus-visible')){target[0]=1;request()}});
  button.addEventListener('blur',rest);
  button.addEventListener('keydown',e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();target[0]=1;
    const horizontal=e.key==='ArrowLeft'||e.key==='ArrowRight',i=horizontal?1:2;
    target[i]=clamp(target[i]+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-.26:.26),-1,1);request()
  });
  window.addEventListener('blur',rest);
  document.addEventListener('visibilitychange',request);
  motion.addEventListener('change',request);
  $('#detail').addEventListener('close',rest);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request()}).observe(canvas);
  new ResizeObserver(()=>{
    const box=canvas.getBoundingClientRect(),d=screenRatio();width=box.width;height=box.height;
    canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);
    ctx.setTransform(d,0,0,d,0,0);draw()
  }).observe(canvas);
  // One unprompted cycle: the light sweeps across the spheres, then settles.
  let sweep=0;
  function play(){
    if(motion.matches||drag!==null||button.matches(':hover,:focus-visible'))return;
    cancelAnimationFrame(sweep);const start=performance.now();
    const step=t=>{
      if(button.matches(':hover,:focus-visible')||drag!==null)return;
      const p=(t-start)/1700;
      if(p>=1){rest();return}
      target[0]=1;target[1]=-.9+1.8*smooth(p);target[2]=-.15+.35*Math.sin(PI*p);request();
      sweep=requestAnimationFrame(step)
    };
    sweep=requestAnimationFrame(step)
  }
  return {play}
}
// The hero row scrolls sideways; a fade marks each edge that has more. Unless motion is reduced it
// glides left forever: a live copy of the icons follows the originals, and the scroll position
// wraps by exactly one set's width so the seam never shows.
function featureScroller(row,toggle,players){
  const SPEED=28,HOLD=4000,PLAY_AFTER=2000;
  let pos=0,set=0,last=0,frame=0,paused=false,hovered=false,focused=false,touching=false,holdUntil=0,onScreen=false;
  const fade=()=>{
    const max=row.scrollWidth-row.clientWidth;
    row.classList.toggle('more-left',row.scrollLeft>2);
    row.classList.toggle('more-right',row.scrollLeft<max-2)
  };
  const period=()=>{const a=row.querySelector('.feature'),b=row.querySelector('.feature.copy');return b?b.offsetLeft-a.offsetLeft:0};
  const running=()=>!paused&&!motion.matches&&onScreen&&!document.hidden&&!$('#detail').open;
  function tick(t){
    frame=0;if(!running()){last=0;return}
    const dt=last?Math.min(50,t-last):16;last=t;
    const P=period();
    // Anything else that moved the row (scrollbar, arrow keys, scrollIntoView) wins; wait before resuming.
    if(Math.abs(row.scrollLeft-set)>2)hold();
    if(t>=holdUntil&&!hovered&&!focused&&!touching){
      pos+=SPEED*dt/1000;if(P>0&&pos>=P)pos-=P;row.scrollLeft=pos;set=row.scrollLeft
    }else{
      // Someone is scrolling by hand: follow them, and keep the loop endless at the seam.
      if(P>0&&row.scrollLeft>=P)row.scrollLeft-=P;
      pos=set=row.scrollLeft
    }
    frame=requestAnimationFrame(tick)
  }
  function kick(){if(!frame&&running())frame=requestAnimationFrame(tick)}
  const hold=()=>{holdUntil=performance.now()+HOLD;pos=row.scrollLeft};
  row.addEventListener('scroll',fade,{passive:true});
  row.addEventListener('wheel',hold,{passive:true});
  row.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hovered=true});
  row.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hovered=false;pos=row.scrollLeft}});
  row.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')touching=true;hold()});
  for(const type of ['pointerup','pointercancel'])row.addEventListener(type,()=>{touching=false;hold()});
  row.addEventListener('focusout',e=>{if(!row.contains(e.relatedTarget)){focused=false;pos=row.scrollLeft}});
  // Keep a focused icon clear of the faded edges (browsers leave half-visible ones where they are).
  row.addEventListener('focusin',e=>{
    focused=true;
    const b=e.target.closest('.feature');if(!b)return;
    const r=b.getBoundingClientRect(),p=row.getBoundingClientRect(),pad=56,behavior=motion.matches?'instant':'smooth';
    if(r.right>p.right-pad)row.scrollBy({left:r.right-p.right+pad,behavior});
    else if(r.left<p.left+pad)row.scrollBy({left:r.left-p.left-pad,behavior})
  });
  toggle.addEventListener('click',()=>{
    paused=!paused;pos=row.scrollLeft;
    const label=(paused?'Resume':'Pause')+' project scroller';
    toggle.setAttribute('aria-label',label);toggle.title=label;toggle.classList.toggle('paused',paused);kick()
  });
  // Each icon plays one cycle once it has been fully in view for two seconds, every time it appears.
  const timers=new Map(),full=new Set();
  const arm=b=>{clearTimeout(timers.get(b));timers.set(b,setTimeout(()=>{if(full.has(b)&&onScreen&&!document.hidden&&!$('#detail').open&&!motion.matches)players.get(b)?.()},PLAY_AFTER))};
  const seen=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(e.intersectionRatio>=.98){if(!full.has(e.target)){full.add(e.target);arm(e.target)}}
      else{full.delete(e.target);clearTimeout(timers.get(e.target))}
    }
  },{root:row,threshold:[.5,.98]});
  for(const b of players.keys())seen.observe(b);
  new IntersectionObserver(([entry])=>{
    const was=onScreen;onScreen=entry.isIntersecting;
    if(onScreen&&!was)full.forEach(arm);
    kick()
  }).observe(row);
  new ResizeObserver(fade).observe(row);fade();
  document.addEventListener('visibilitychange',()=>{last=0;kick()});
  motion.addEventListener('change',()=>{last=0;kick()});
  $('#detail').addEventListener('close',()=>{last=0;kick()})
}
function bindFeatures(sculpture,open){
  const row=$('.features'),players=new Map();
  // The loop's second set: live copies that open their project but stay out of Tab order and screen readers.
  for(const b of [...row.children]){
    const copy=b.cloneNode(true);copy.classList.add('copy');
    copy.setAttribute('aria-hidden','true');copy.tabIndex=-1;copy.removeAttribute('aria-description');
    copy.querySelector('canvas').removeAttribute('id');row.append(copy)
  }
  for(const button of $$('.feature')){
    const kind=button.dataset.project,canvas=button.querySelector('canvas'),copy=button.classList.contains('copy');
    if(kind==='ray')players.set(button,wireSpheres(canvas,button).play);
    else if(kind==='cloth'){
      const cloth=copy?saddle(canvas,'icon'):sculpture;
      button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')cloth.impulse(.24)});
      button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))cloth.impulse(.35)});
      button.addEventListener('keydown',e=>{
        if(e.key.startsWith('Arrow')&&!e.repeat){e.preventDefault();cloth.impulse(.7)}
      });
      players.set(button,()=>cloth.impulse(.55))
    }else players.set(button,projectArt(kind,canvas,button,'icon').play)
  }
  featureScroller(row,$('.features-toggle'),players);
  for(const button of $$('.feature')){
    let origin=null,moved=false;
    button.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      moved=false;origin={x:e.clientX,y:e.clientY,time:e.timeStamp}
    });
    function measure(e){
      if(origin&&e.isPrimary&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>5)moved=true
    }
    button.addEventListener('pointermove',measure);
    button.addEventListener('pointerup',e=>{
      measure(e);
      if(origin&&e.timeStamp-origin.time>480)moved=true;
      origin=null
    });
    button.addEventListener('pointercancel',()=>{origin=null;moved=true});
    button.addEventListener('click',e=>{
      if(e.detail&&moved){e.preventDefault();return}
      open(button.dataset.project)
    })
  }
}
