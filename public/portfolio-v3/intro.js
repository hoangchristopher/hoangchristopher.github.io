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
  const n=9;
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
  const palette=['#ff4a55','#ff9b42','#ffe053','#b3ec65','#50e7a8','#49d4ff','#5985ff','#8e65ff','#dc67ef'];
  const start=performance.now();previousIntro=start;
  function draw(time){
    const t=time-start;
    if(t>=1800||motion.matches||document.hidden){closeAperture();return}
    const w=innerWidth,h=innerHeight,d=screenRatio();
    if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){
      c.width=Math.round(w*d);c.height=Math.round(h*d);g.setTransform(d,0,0,d,0,0)
    }
    const dist=Math.hypot(w,h)/2,q=clamp((t-100)/450),p=smooth((t-550)/1250);
    const r=p>0?p*dist*1.23:dist*(1-q);
    const vertices=palette.map((_,i)=>{
      const a=-PI/2+i*TAU/9;
      return [w/2+r*Math.cos(a+p*1.05),h/2+r*Math.sin(a+p*1.05),w/2+2.1*dist*Math.cos(a),h/2+2.1*dist*Math.sin(a)]
    });
    g.clearRect(0,0,w,h);g.save();g.beginPath();g.rect(0,0,w,h);
    if(p>0){g.moveTo(...vertices[0].slice(0,2));vertices.forEach(([x,y])=>g.lineTo(x,y));g.closePath()}
    g.clip('evenodd');g.fillStyle='#000';g.fillRect(0,0,w,h);
    g.lineWidth=1.55;g.globalAlpha=(1-smooth((p-.56)/.44));
    vertices.forEach(([x,y,X,Y],i)=>{g.strokeStyle=palette[i];g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()});
    g.restore();running=requestAnimationFrame(draw)
  }
  draw(start)
}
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
