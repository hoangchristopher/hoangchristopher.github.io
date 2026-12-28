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
    // Idle breathing: the view sways slowly while nothing is pointing at it (always animating).
    const rest=motion.matches?0:1-clamp(now[0]),bt=performance.now()*TAU/6000+.4;
    const hot=clamp(now[0]),x=now[1]+.34*rest*Math.sin(bt),y=now[2]+.12*rest*Math.cos(bt);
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
    if(!motion.matches)request();else previous=0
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
    target[i]=clamp(target[i]+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-.26:.26),-1,1);sfx.tick();request()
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
}
// Wires a project row: live copies for the loop (one set after the originals; on the stage, one before
// and one after), each drawing, click-to-open (a drag is not a click) and the scroller.
// cloth: the saddle already drawing the original cloth canvas (Home's icon); otherwise each gets its own.
// On the stage a mouse click on a side project brings it to the centre; a click on the centre one opens it.
// loop: false (Work) makes no copies, so the row has two ends. drift, label, onFocus: see featureScroller.
// An item without a canvas (a company mark) has no drawing to wire.
function bindFeatures(row,toggle,open,{cloth=null,stage=false,ruler=null,loop=true,drift=true,label=null,onFocus=null,step,ends=false,snap=false}={}){
  const originals=[...row.children];
  // The loop's other sets: live copies that open their project but stay out of Tab order and screen readers.
  const copies=()=>originals.map(b=>{
    const copy=b.cloneNode(true);copy.classList.add('copy');
    copy.setAttribute('aria-hidden','true');copy.tabIndex=-1;copy.removeAttribute('aria-description');
    copy.querySelector('canvas')?.removeAttribute('id');return copy
  });
  if(loop){if(stage)row.prepend(...copies());row.append(...copies())}
  else row.classList.add('no-loop');
  const buttons=[...row.querySelectorAll('.feature')],drawings=new Map();
  for(const button of buttons){
    const kind=button.dataset.project,canvas=button.querySelector('canvas'),copy=button.classList.contains('copy');
    if(!canvas)continue;
    if(kind==='ray')wireSpheres(canvas,button);
    else if(kind==='cloth'){
      const sheet=(!copy&&cloth)||saddle(canvas,'icon');
      button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')sheet.impulse(.24)});
      button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))sheet.impulse(.35)});
      button.addEventListener('keydown',e=>{
        if(e.key.startsWith('Arrow')&&!e.repeat){e.preventDefault();sheet.impulse(.7);sfx.whump(.7)}
      })
    }else drawings.set(button,projectArt(kind,canvas,button,'icon'))
  }
  const scroller=featureScroller(row,toggle,{stage,ruler,drift,label,onFocus,step,ends,snap});
  // While a click's selection lasts, the other projects ignore the mouse (no hover), so their clicks land on
  // the row: route them to the project under the pointer, which takes the selection. A drag is not a click.
  if(stage){
    let down=null;
    row.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
    row.addEventListener('click',e=>{
      if(!scroller.selected()||e.target.closest('.feature'))return;
      if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
      const b=scroller.at(e.clientX,e.clientY);
      if(b)scroller.centred(b)?open(b.dataset.project):scroller.glide(b)
    })
  }
  for(const button of buttons){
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
      // Enter or Space (no detail) always opens: the keyboard has already brought the project to the centre.
      if(stage&&e.detail&&!scroller.centred(button)){scroller.glide(button);return}
      open(button.dataset.project)
    })
  }
  return {scroller,drawings}
}
