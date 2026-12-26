'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const smallScreen = matchMedia('(max-width: 700px)');
const PI=Math.PI, TAU=2*PI;
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const smooth=v=>clamp(v)**2*(3-2*clamp(v));
const screenRatio=()=>Math.min(2,window.devicePixelRatio||1);
function symbol(c) {
  const g=c.getContext('2d');
  const s=c.width/2;
  g.save();g.translate(s,s);g.beginPath();g.arc(0,0,s,0,TAU);g.fillStyle='#f5f5f5';g.fill();g.clip();
  const n=8;
  g.beginPath();
  for(let i=0;i<n;i++){
    const a=TAU*i/n-PI/2;
    g.lineTo(s*.373*Math.cos(a),s*.373*Math.sin(a))
  }
  g.closePath();g.fillStyle='black';g.fill();
  g.strokeStyle='#000';g.lineWidth=s*.058;g.lineCap='round';
  g.beginPath();
  for(let i=0;i<n;i++){
    const a=TAU*i/n-PI/2;
    const x=s*.37*Math.cos(a),y=s*.37*Math.sin(a);
    g.moveTo(x,y);
    g.lineTo(x+s*Math.cos(a-PI/2+PI/n),y+s*Math.sin(a-PI/2+PI/n))
  }
  g.stroke();g.restore()
}
$$('.iris').forEach(symbol);
const icon=document.createElement('link');icon.rel='icon';icon.href=$('.iris').toDataURL();document.head.append(icon);
let running=0,previousIntro=0;
function closeAperture(){
  cancelAnimationFrame(running);running=0;
  $('#aperture').hidden=true;
}
function playIntro(){
  closeAperture();
  if(motion.matches)return;
  const c=$('#aperture'),g=c.getContext('2d');
  c.hidden=false;
  // 8-blade camera aperture (ported from the retired v2 ApertureIntro). Mint #50e7a8 dropped.
  const palette=['#ff4a55','#ff9b42','#ffe053','#b3ec65','#49d4ff','#5985ff','#8e65ff','#dc67ef'];
  const N=palette.length,OPEN_RADIUS=1.3,MAX_TWIST=1.05,BLADE_GRAYS=[14,22];
  const start=performance.now();previousIntro=start;
  function strokeRay(color,x0,y0,x1,y1){g.strokeStyle=color;g.shadowColor=color;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}
  function draw(time){
    const t=time-start;
    if(t>=1800||motion.matches||document.hidden){closeAperture();return}
    const w=innerWidth,h=innerHeight,d=screenRatio();
    if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){
      c.width=Math.round(w*d);c.height=Math.round(h*d);g.setTransform(d,0,0,d,0,0)
    }
    g.clearRect(0,0,w,h);g.fillStyle='#000';
    if(t<100){g.fillRect(0,0,w,h);running=requestAnimationFrame(draw);return}
    const cx=w/2,cy=h/2,dist=Math.hypot(cx,cy),outer=2*Math.hypot(w,h);
    const q=clamp((t-100)/450),p=smooth((t-550)/1250),twist=p*MAX_TWIST;
    const vertexAngle=k=>-PI/2+k*TAU/N+twist;
    // Blade edge k runs along the opening's side v_k -> v_{k+1}; at radius 0 every edge
    // passes through the center, where the converging rays arrive.
    const edgeAngle=k=>(vertexAngle(k)+vertexAngle(k+1))/2+PI/2;
    g.lineWidth=1.75;g.lineCap='round';
    if(p<=0){
      // Converge: each ray tip moves inward along its future blade edge.
      g.fillRect(0,0,w,h);g.shadowBlur=10;
      const tip=dist*(1-q);
      for(let k=0;k<N;k++){const a=edgeAngle(k);strokeRay(palette[k],cx+Math.cos(a)*outer,cy+Math.sin(a)*outer,cx+Math.cos(a)*tip,cy+Math.sin(a)*tip)}
      g.shadowBlur=0;running=requestAnimationFrame(draw);return
    }
    // Open: an 8-gon grows and twists; blades fill everything outside it.
    const radius=p*dist*OPEN_RADIUS;
    const vertex=k=>{const a=vertexAngle(((k%N)+N)%N);return [cx+Math.cos(a)*radius,cy+Math.sin(a)*radius]};
    const along=(pt,k)=>{const a=edgeAngle(k);return [pt[0]+Math.cos(a)*outer,pt[1]+Math.sin(a)*outer]};
    g.save();g.beginPath();g.rect(0,0,w,h);
    for(let k=0;k<N;k++){const [x,y]=vertex(k);if(k)g.lineTo(x,y);else g.moveTo(x,y)}
    g.closePath();g.clip('evenodd');g.shadowBlur=0;g.fillRect(0,0,w,h);
    const shade=1-smooth((p-.35)/.5); // gray early, pure black by p ~ .85
    for(let k=0;k<N;k++){
      const a=vertex(k+1),b=vertex(k+2),fa=along(a,k),fb=along(b,k+1),v=Math.round(BLADE_GRAYS[k%2]*shade);
      g.fillStyle='rgb('+v+','+v+','+v+')';
      g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(fb[0],fb[1]);g.lineTo(fa[0],fa[1]);g.closePath();g.fill()
    }
    const alpha=1-smooth((p-.55)/.45);
    if(alpha>0){
      g.globalAlpha=alpha;g.shadowBlur=10;
      for(let k=0;k<N;k++){const a=vertex(k),f=along(vertex(k+1),k);strokeRay(palette[k],a[0],a[1],f[0],f[1])}
    }
    g.restore();running=requestAnimationFrame(draw)
  }
  draw(start)
}
if($('#aperture')){
  let cold=true;
  try{cold=!sessionStorage.getItem('apertureShown');sessionStorage.setItem('apertureShown','1')}catch{}
  if((cold&&!location.hash||location.search.includes('intro=1'))&&scrollY<1)playIntro();
  addEventListener('keydown',e=>{if(running)closeAperture()});
  addEventListener('pointerdown',()=>{if(running)closeAperture()});
  addEventListener('wheel',()=>{if(running)closeAperture()},{passive:true});
  $('#replay').onclick=()=>{
    window.scrollTo({top:0,behavior:'instant'});
    history.replaceState(null,'',location.pathname);
    $('.mark').focus({preventScroll:true});playIntro();
  };
  $('#replay').hidden=motion.matches;
  motion.addEventListener('change',()=>{$('#replay').hidden=motion.matches;closeAperture()});
}
