'use strict';
// Live wireframe art for four projects: diffusion, nerf, stitching and rgb.
// projectArt(kind, canvas, trigger, mode) draws into canvas and reacts while trigger is
// hovered, focused (keyboard) or held (touch). mode is 'icon' (hero row), 'preview'
// (Selected work panel) or 'study' (project page). Every drawing uses a 600×400 space.

// Line widths are given in sketch pixels; LW turns them into the current drawing scale.
let artLW=1;
const artLine=(g,a,b,s,w=1.4)=>{g.strokeStyle=s;g.lineWidth=w*artLW;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()};
const artPoly=(g,pts,s,w=1.4,close=true)=>{
  g.strokeStyle=s;g.lineWidth=w*artLW;g.beginPath();
  pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));
  if(close)g.closePath();g.stroke()
};
const ART_W1='rgba(238,240,245,.85)',ART_W2='rgba(202,210,221,.4)';

// Sample N points evenly along polylines drawn in a 0..100 box.
function artSample(paths,N){
  const segs=[];let total=0;
  for(const p of paths)for(let i=1;i<p.length;i++){
    const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);segs.push([p[i-1],p[i],l]);total+=l
  }
  const out=[];
  for(let k=0;k<N;k++){
    let d=(k+.5)/N*total;
    for(const [a,b,l] of segs){if(d<=l){const t=d/l;out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);break}d-=l}
  }
  return out
}
const artArc=(cx,cy,r,a0,a1,n=24)=>[...Array(n+1).keys()].map(i=>{const a=a0+(a1-a0)*i/n;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r]});

// The three images the diffusion particles denoise into, one per hover.
const DIFFUSION_IMAGES=[
  {name:'the Campanile',paths:[
    [[38,96],[38,34],[62,34],[62,96]],[[36,34],[64,34]],[[36,28],[64,28],[64,34],[36,34],[36,28]],
    [[38,28],[50,8],[62,28]],[[50,8],[50,2]],[[44,40],[44,50],[56,50],[56,40],[44,40]],[[50,40],[50,50]],
    [[46,60],[46,88]],[[54,60],[54,88]],[[24,96],[76,96]]]},
  {name:'a rocket ship',paths:[
    [[50,4],[60,22],[60,70],[40,70],[40,22],[50,4]],artArc(50,36,6,0,TAU),[[40,56],[28,74],[40,70]],[[60,56],[72,74],[60,70]],
    [[44,70],[42,80]],[[50,70],[50,84]],[[56,70],[58,80]],[[46,84],[50,96],[54,84]]]},
  {name:'a man wearing a hat',paths:[
    artArc(50,56,17,0,TAU,32),[[22,40],[78,40]],[[34,40],[36,16],[64,16],[66,40]],[[35,32],[65,32]],
    artArc(43,54,2,0,TAU,8),artArc(57,54,2,0,TAU,8),[[44,64],[50,66],[56,64]],[[26,98],[30,82],[42,73]],[[74,98],[70,82],[58,73]]]}
];

function diffusionArt(){
  const N=420,targets=DIFFUSION_IMAGES.map(p=>artSample(p.paths,N));
  // At rest the noise fills a disc of radius R around the canvas centre, evenly.
  const R=170,parts=[...Array(N).keys()].map(()=>{const a=Math.random()*TAU,r=R*Math.sqrt(Math.random()),x=300+r*Math.cos(a),y=200+r*Math.sin(a);return {x,y,x0:x,y0:y,vx:0,vy:0,ph:Math.random()*TAU,k:Math.random()}});
  let which=-1;
  return {
    enter(st){which=(which+1)%3;st.sfx.shimmer()},
    paint(g,now,st){
      const S=400*.0078,ox=300-50*S,oy=200-50*S,T=targets[(which+3)%3];
      const pull=st.on?(st.rm?1:smooth((now-st.since)/650)):0;let hint=0;
      const T2=targets[st.on?(which+3)%3:(which+1)%3];
      g.fillStyle=ART_W1;
      parts.forEach((p,i)=>{
        const tx=ox+T2[i][0]*S,ty=oy+T2[i][1]*S;
        if(st.rm){p.x=st.on?tx:p.x0;p.y=st.on?ty:p.y0}
        else{
          // Brownian drift plus a slow swirl keeps the cloud moving at rest.
          p.vx+=(Math.random()-.5)*.35+Math.cos(now*.0004+p.ph)*.02;p.vy+=(Math.random()-.5)*.35+Math.sin(now*.0005+p.ph)*.02;
          p.vx*=.94;p.vy*=.94;
          if(pull>0){p.vx+=(tx-p.x)*.045*pull;p.vy+=(ty-p.y)*.045*pull;p.vx*=1-.32*pull;p.vy*=1-.32*pull}
          // Outside the disc, a spring pulls the particle back and its outward speed is dropped; a hover lifts the fence.
          const dx=p.x-300,dy=p.y-200,d=Math.hypot(dx,dy),fence=1-pull;
          if(d>R&&fence>0){const ux=dx/d,uy=dy/d,out=Math.max(0,p.vx*ux+p.vy*uy),f=fence*((d-R)*.05+out);p.vx-=ux*f;p.vy-=uy*f}
          p.x+=p.vx;p.y+=p.vy
        }
        g.globalAlpha=.45+.55*(pull>.5?1:p.k);
        g.beginPath();g.arc(p.x+(tx-p.x)*(hint=smooth((.45*st.breath-p.k)/.1)),p.y+(ty-p.y)*hint,(1.5+pull*.4)*artLW,0,TAU);g.fill()
      });
      g.globalAlpha=1;
      if(st.study){
        g.fillStyle='rgba(160,160,160,.8)';g.font=`500 ${12/st.k}px Montserrat, Arial, sans-serif`;
        g.fillText(st.on?DIFFUSION_IMAGES[(which+3)%3].name:'pure noise',22,380)
      }
    },
  }
}

function nerfArt(){
  let orbit=.4,spin=0,built=0;
  const T=.82,Y0=.05,look=[0,.2,0];
  const prof=[[.2,0],[.26,.05],[.29,.14],[.28,.24],[.24,.31],[.2,.34]];
  let g=null,P=null;
  const curve=(pts,col)=>artPoly(g,pts.map(([x,y,z])=>P(x*T,Y0+y*T,z*T)),col,1.2,false);
  const ringAt=(r,y,col,n=26)=>artPoly(g,[...Array(n).keys()].map(i=>{const a=i/n*TAU;return P(Math.cos(a)*r*T,Y0+y*T,Math.sin(a)*r*T)}),col,1.2);
  const ribs=(pts,count,col)=>{for(let m=0;m<count;m++){const a=m/count*TAU;curve(pts.map(([r,y])=>[Math.cos(a)*r,y,Math.sin(a)*r]),col)}};
  const bez=(a,b,c,d,n=14)=>[...Array(n+1).keys()].map(i=>{const t=i/n,u=1-t;return a.map((_,k)=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k])});
  // The Utah teapot, one piece per ray pulse: base, four body rings, ribs, lid, knob, spout, handle.
  const TEAPOT=[
    c=>ringAt(.2,0,c),
    c=>ringAt(.26,.05,c),
    c=>ringAt(.29,.14,c),
    c=>ringAt(.28,.24,c),
    c=>{ringAt(.24,.31,c);ringAt(.2,.34,c)},
    c=>ribs(prof,10,c),
    c=>{ringAt(.13,.36,c,20);ribs([[.2,.34],[.13,.36],[.05,.4]],8,c)},
    c=>{ringAt(.05,.4,c,14);ringAt(.045,.44,c,14);ribs([[.05,.4],[.045,.44],[0,.46]],6,c)},
    c=>{
      const mid=bez([.26,.1,0],[.4,.12,0],[.38,.3,0],[.5,.36,0],10);
      for(const side of [-1,1])curve(mid.map(([x,y],i)=>[x,y+side*(.055-.025*i/10),0]),c);
      for(const i of [0,4,7,10]){const [x,y]=mid[i],r=.055-.025*i/10;curve([...Array(13).keys()].map(j=>{const a=j/12*TAU;return [x,y+Math.cos(a)*r,Math.sin(a)*r]}),c)}
    },
    c=>{for(const z of [-.035,.035])curve(bez([-.24,.27,z],[-.46,.3,z],[-.46,.06,z],[-.26,.08,z]),c)}
  ];
  const PULSE=.009,PERIOD=TAU/PULSE;
  return {
    pieces:TEAPOT.length,
    paint(ctx,now,st){
      g=ctx;
      if(!st.rm){
        const want=st.on?Math.min(.016,.0035+(now-st.since)/1000*.004):0;
        spin+=(want-spin)*(st.on?.05:.03);orbit+=spin+.0012*(1-st.hover)
      }
      const el=.55,S=400*.27,cx=300,cy=400*.6;
      P=(x,y,z)=>{const a=Math.cos(orbit),b=Math.sin(orbit),X=x*a-z*b,Z=x*b+z*a;return [cx+X*S,cy+(Z*Math.sin(el)-y*Math.cos(el))*S,Z]};
      const s=.38,cube=[[-s,0,-s],[s,0,-s],[s,0,s],[-s,0,s],[-s,2*s,-s],[s,2*s,-s],[s,2*s,s],[-s,2*s,s]].map(p=>P(...p));
      for(const [a,b] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]])artLine(g,cube[a],cube[b],ART_W1,1.5);
      const sinceOn=now-st.since;
      const before=built;
      if(st.on)built=st.rm?TEAPOT.length:Math.min(TEAPOT.length,Math.max(0,Math.floor((sinceOn-250)/PERIOD)+1));
      // A ping per piece; the last piece chimes. Reduced motion builds it whole, so only the chime.
      if(st.on&&built>before)built===TEAPOT.length?st.sfx.chime():st.rm||st.sfx.ping();
      for(let k=0;k<built;k++){
        const age=st.on&&!st.rm?sinceOn-250-k*PERIOD:1e9,fresh=clamp(1-age/600);
        g.globalAlpha=st.on?1:st.hover;
        TEAPOT[k](fresh>0?`rgba(${Math.round(238-141*fresh)},${Math.round(240-83*fresh)},255,.9)`:'rgba(238,240,245,.8)')
      }
      g.globalAlpha=1;
      if(!st.on&&st.hover<.02)built=0;
      const N=7;
      for(let i=0;i<N;i++){
        const a=i/N*TAU,R=1.75,hgt=.9+.35*Math.sin(a*2);
        const c=[Math.cos(a)*R,hgt,Math.sin(a)*R];
        const f=look.map((v,k)=>v-c[k]),fl=Math.hypot(...f),fw=f.map(v=>v/fl);
        const rt=[-fw[2],0,fw[0]],rl=Math.hypot(...rt),r=rt.map(v=>v/rl);
        const u=[r[1]*fw[2]-r[2]*fw[1],r[2]*fw[0]-r[0]*fw[2],r[0]*fw[1]-r[1]*fw[0]];
        const d=.3,q=.16,corners=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y])=>P(...c.map((v,k)=>v+fw[k]*d+r[k]*x*q+u[k]*y*q*.75)));
        const C=P(...c);
        g.globalAlpha=C[2]>.3?.45:1;
        for(const p of corners)artLine(g,C,p,ART_W1,1.2);
        artPoly(g,corners,ART_W1,1.2);
        // On hover each camera shoots a solid ray into the object (staggered), which then pulses.
        // Idle: one faint ray at a time pulses from a camera into the empty cube.
        if(!st.rm&&i===Math.floor(now/1100)%N&&st.hover<.99){
          const end=P(...look),pulse=Math.sin(PI*((now%1100)/1100));
          g.globalAlpha=.55*pulse*(1-st.hover);
          artLine(g,C,end,'rgba(97,157,255,.9)',1.3);g.globalAlpha=C[2]>.3?.45:1
        }
        if(st.hover>.01){
          const end=P(...look),reach=st.on&&!st.rm?smooth((sinceOn-i*60)/320):1;
          const pulse=st.rm?.6:.5+.5*Math.sin(now*PULSE-i*.9);
          g.globalAlpha*=st.hover;
          artLine(g,C,[C[0]+(end[0]-C[0])*reach,C[1]+(end[1]-C[1])*reach],`rgba(97,157,255,${.45+.5*pulse})`,1.3+1.1*pulse)
        }
        g.globalAlpha=1
      }
    },
  }
}

function stitchingArt(){
  const feats=[[.62,.3],[.8,.22],[.7,.55],[.92,.6],[.66,.8],[.86,.86]];
  const sky=[[0,.75],[.1,.75],[.1,.5],[.22,.5],[.22,.62],[.35,.62],[.35,.35],[.45,.35],[.45,.7],[.6,.7],[.6,.45],[.75,.45],[.75,.66],[.9,.66],[.9,.55],[1,.55]];
  // The right photo covers the scene from u = 0.55 to 1.55, so its skyline continues the left one.
  const skyR=sky.filter(([u])=>u>=.55).concat([[1.1,.55],[1.1,.4],[1.25,.4],[1.25,.68],[1.4,.68],[1.4,.5],[1.55,.5]]);
  const FW=200,FH=170;
  const rect=(x,y,a)=>{
    const cx=x+FW/2,cy=y+FH/2,c=Math.cos(a),s=Math.sin(a);
    return [[x,y],[x+FW,y],[x+FW,y+FH],[x,y+FH]].map(([px,py])=>[cx+(px-cx)*c-(py-cy)*s,cy+(px-cx)*s+(py-cy)*c])
  };
  const bil=(Q,u,v)=>{const [a,b,c,d]=Q;return [a[0]*(1-u)*(1-v)+b[0]*u*(1-v)+c[0]*u*v+d[0]*(1-u)*v,a[1]*(1-u)*(1-v)+b[1]*u*(1-v)+c[1]*u*v+d[1]*(1-u)*v]};
  let k=0;
  return {
    paint(g,now,st){
      const was=k;
      k=st.rm?(st.on?1:0):k+((st.on?1:0)-k)*(st.on?.045:.07);
      if(Math.abs(k-(st.on?1:0))<.002)k=st.on?1:0;
      if(st.on&&was<.97&&k>=.97)st.sfx.lock();
      const e=Math.max(smooth(k),.2*st.breath),L={x:30+70*e,y:115};
      // Apart, the left photo leans left and the right photo leans right; reeled in, both sit square.
      const tilt=.12*(1-e),LQ=rect(L.x,L.y,-tilt),apartX=375,Q=rect(apartX+(L.x+FW*.55-apartX)*e,L.y,tilt);
      artPoly(g,LQ,ART_W1,1.5);
      artPoly(g,sky.map(([u,v])=>bil(LQ,u,v)),ART_W2,1.2,false);
      artPoly(g,Q,ART_W1,1.5);
      artPoly(g,skyR.map(([u,v])=>bil(Q,clamp(u-.55),v)),ART_W2,1.2,false);
      for(const [u,v] of feats){
        const a=bil(LQ,u,v),b=bil(Q,clamp(u-.55),v);
        artLine(g,a,b,`rgba(97,157,255,${.8*(1-e)+.1})`,1.2);
        g.fillStyle=ART_W1;for(const p of [a,b]){g.beginPath();g.arc(p[0],p[1],3*artLW,0,TAU);g.fill()}
      }
    },
  }
}

function rgbArt(){
  const church=(g,ox,oy,s)=>{
    g.beginPath();
    g.rect(ox-52*s,oy+8*s,104*s,52*s);
    g.rect(ox-21*s,oy-22*s,42*s,30*s);
    g.moveTo(ox-25*s,oy-22*s);g.bezierCurveTo(ox-39*s,oy-46*s,ox-5*s,oy-58*s,ox,oy-74*s);
    g.moveTo(ox+25*s,oy-22*s);g.bezierCurveTo(ox+39*s,oy-46*s,ox+5*s,oy-58*s,ox,oy-74*s);
    g.moveTo(ox,oy-74*s);g.lineTo(ox,oy-92*s);g.moveTo(ox-7*s,oy-86*s);g.lineTo(ox+7*s,oy-86*s);
    g.moveTo(ox-10*s,oy+60*s);g.lineTo(ox-10*s,oy+34*s);g.arc(ox,oy+34*s,10*s,PI,0);g.lineTo(ox+10*s,oy+60*s);
    g.moveTo(ox-80*s,oy+60*s);g.lineTo(ox+80*s,oy+60*s);
    g.stroke()
  };
  // Red on top, blue bottom-left, green bottom-right: tilted and slightly overlapping at rest.
  const plates=[
    {col:'rgb(255,70,70)',dx:0,dy:-.36,tilt:.07},
    {col:'rgb(70,120,255)',dx:-.42,dy:.3,tilt:-.12},
    {col:'rgb(70,235,120)',dx:.42,dy:.3,tilt:.12}];
  let k=0;
  return {
    paint(g,now,st){
      const was=k;
      k=st.rm?(st.on?1:0):k+((st.on?1:0)-k)*.06;
      if(Math.abs(k-(st.on?1:0))<.002)k=st.on?1:0;
      // A blip as each layer lines up; reduced motion jumps there, so only the last.
      if(st.on)[.3,.6,.9].forEach((edge,i)=>{if(was<edge&&k>=edge&&(!st.rm||i===2))st.sfx.blip(i)});
      const e=Math.max(smooth(k),.28*st.breath),s=.92,cx=300,cy=208,FW=190*s,FH=180*s,spread=1-e;
      g.globalCompositeOperation='lighter';
      for(const p of plates){
        g.save();g.translate(cx+p.dx*FW*spread,cy+p.dy*FH*spread);g.rotate(p.tilt*spread);
        g.strokeStyle=p.col;g.globalAlpha=.9;g.lineWidth=1.6*artLW;
        church(g,0,6*s,s*.95);
        g.globalAlpha=.35;g.lineWidth=1.2*artLW;g.strokeRect(-FW/2,-FH/2,FW,FH);
        g.restore()
      }
      g.globalAlpha=1;g.globalCompositeOperation='source-over'
    },
  }
}

const PROJECT_ART={diffusion:diffusionArt,nerf:nerfArt,stitching:stitchingArt,rgb:rgbArt};
const QUIET=new Proxy({},{get:()=>()=>false});

function projectArt(kind,canvas,trigger,mode='icon'){
  const art=PROJECT_ART[kind](),g=canvas.getContext('2d'),study=mode==='study';
  const st={on:false,since:0,hover:0,rm:motion.matches,study,k:1};
  const removals=[];
  let w=0,h=0,d=1,frame=0,visible=false,dead=false,hovering=false,focused=false,held=false,pinned=false;
  function on(target,type,fn,opts){target.addEventListener(type,fn,opts);removals.push(()=>target.removeEventListener(type,fn,opts))}
  function update(){
    const next=hovering||focused||held||pinned;
    if(next===st.on)return;
    st.on=next;st.since=performance.now();
    // Only a click (the overlay demo's button) makes the drawing sound; hover, focus and touch holds stay silent.
    st.sfx=pinned?sfx:QUIET;
    if(next)art.enter?.(st);
    kick()
  }
  function resize(){
    const box=canvas.getBoundingClientRect();
    w=box.width;h=box.height;d=screenRatio();if(!w||!h)return;
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    st.k=Math.min(w/600,h/400);
    draw(performance.now())
  }
  function draw(now){
    if(!w||!h)return;
    st.rm=motion.matches;
    st.hover=st.rm?(st.on?1:0):st.hover+((st.on?1:0)-st.hover)*.07;
    if(Math.abs(st.hover-(st.on?1:0))<.002)st.hover=st.on?1:0;
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
    const k=st.k;
    g.setTransform(d*k,0,0,d*k,d*(w-600*k)/2,d*(h-400*k)/2);
    g.lineJoin='round';g.lineCap='round';
    artLW=(study?1:.73)/k;
    // Idle breathing, 0..1 over six seconds, offset per icon so they never pulse together.
    st.breath=st.rm?0:(1-st.hover)*(.5-.5*Math.cos(now*TAU/6000+({diffusion:0,nerf:1.6,stitching:3.2,rgb:4.8})[kind]));
    art.paint(g,now,st)
  }
  function tick(now){
    frame=0;
    if(dead||!visible||document.hidden||(!study&&$('#detail').open))return;
    draw(now);
    // With reduced motion each state change draws once; otherwise every icon keeps breathing.
    if(!st.rm)kick()
  }
  function kick(){if(!frame&&!dead)frame=requestAnimationFrame(tick)}
  on(trigger,'pointerenter',e=>{if(e.pointerType!=='touch'){hovering=true;update()}});
  on(trigger,'pointerleave',e=>{if(e.pointerType!=='touch'){hovering=false;update()}});
  on(trigger,'focus',()=>{focused=trigger.matches(':focus-visible');update()});
  on(trigger,'blur',()=>{focused=false;update()});
  // On touch screens, holding a finger on the art plays the hover state.
  on(trigger,'pointerdown',e=>{if(e.pointerType==='touch'){held=true;update()}});
  for(const type of ['pointerup','pointercancel'])on(trigger,type,e=>{if(e.pointerType==='touch'){held=false;update()}});
  on(document,'visibilitychange',kick);
  on(motion,'change',kick);
  on($('#detail'),'close',kick);
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;kick()});
  const ro=new ResizeObserver(resize);
  io.observe(canvas);ro.observe(canvas);
  removals.push(()=>{io.disconnect();ro.disconnect()});
  return {
    get on(){return st.on},
    set(v){pinned=!!v;update()},
    destroy(){dead=true;cancelAnimationFrame(frame);removals.forEach(fn=>fn())}
  }
}
