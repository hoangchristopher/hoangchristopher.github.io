import fs from 'node:fs'
import assert from 'node:assert/strict'
// Runs the four project drawings against a recording canvas, driving hover, focus, touch and time by hand.
const src=fs.readFileSync(new URL('../../public/portfolio-v3/projects.js',import.meta.url),'utf8')

function harness(reduced=false){
 let now=0,queue=[],timers=[]
 const listeners=t=>({l:{},addEventListener(k,f){(this.l[k]??=[]).push(f)},removeEventListener(k,f){this.l[k]=(this.l[k]||[]).filter(x=>x!==f)},fire(k,e={}){for(const f of this.l[k]||[])f(e)}})
 const document=listeners(),motion={...listeners(),matches:reduced},detail={...listeners(),open:false}
 let observed=[]
 class IntersectionObserver{constructor(cb){this.cb=cb}observe(){observed.push(this)}disconnect(){}}
 class ResizeObserver{constructor(cb){this.cb=cb}observe(){observed.push(this)}disconnect(){}}
 const env=new Function('document','motion','detail','IntersectionObserver','ResizeObserver','clock','setTimeout','clearTimeout',`
  const PI=Math.PI,TAU=2*PI,clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),smooth=v=>clamp(v)**2*(3-2*clamp(v));
  const screenRatio=()=>1,$=()=>detail,performance={now:clock.now};
  const requestAnimationFrame=f=>clock.raf(f),cancelAnimationFrame=()=>{};
  ${src}
  return {projectArt,PROJECT_ART,DIFFUSION_IMAGES};`)
 const clock={now:()=>now,raf:f=>{queue.push(f);return queue.length}}
 const later=(f,ms)=>{timers.push({f,at:now+ms});return timers.length},cancel=id=>{if(timers[id-1])timers[id-1].f=null}
 const api=env(document,motion,detail,IntersectionObserver,ResizeObserver,clock,later,cancel)
 function makeCanvas(width,height){
  const calls={stroke:0,fill:0,arc:0}
  const ctx=new Proxy({calls},{get(o,n){if(n in o)return o[n];if(n in calls)return()=>calls[n]++;return ()=>{}},set(o,n,v){o[n]=v;return true}})
  return {calls,width:0,height:0,getContext:()=>ctx,getBoundingClientRect:()=>({width,height})}
 }
 return {api,makeCanvas,observed:()=>observed,
  start(){for(const o of observed.splice(0))o.cb([{isIntersecting:true}])},
  advance(ms){const end=now+ms;while(now<end){now+=16;for(const t of timers)if(t.f&&t.at<=now){const f=t.f;t.f=null;f()}for(const f of queue.splice(0))f(now)}},
  pending:()=>queue.length,trigger:()=>({...listeners(),matches:()=>true})}
}

const kinds=['diffusion','nerf','stitching','rgb']
{
 const h=harness()
 assert.deepEqual(Object.keys(h.api.PROJECT_ART),kinds)
 assert.deepEqual(h.api.DIFFUSION_IMAGES.map(i=>i.name),['the Campanile','a rocket ship','a man wearing a hat'])
}
for(const reduced of [false,true])for(const mode of ['icon','preview','study'])for(const kind of kinds){
 const h=harness(reduced),c=h.makeCanvas(mode==='study'?760:338,mode==='study'?470:238),t=h.trigger()
 const art=h.api.projectArt(kind,c,t,mode);h.start()
 assert.equal(c.width,mode==='study'?760:338,'sized to the canvas')
 h.advance(200)
 const rest=c.calls.stroke+c.calls.fill;assert.ok(rest>0,`${kind} ${mode} draws at rest`)
 // Mouse hover turns it on; leaving turns it off.
 t.fire('pointerenter',{pointerType:'mouse'});assert.equal(art.on,true);h.advance(2500)
 t.fire('pointerleave',{pointerType:'mouse'});assert.equal(art.on,false);h.advance(1500)
 // Keyboard focus counts only when it is focus-visible; a touch hold counts while the finger is down.
 t.fire('focus');assert.equal(art.on,true);t.fire('blur');assert.equal(art.on,false)
 t.fire('pointerdown',{pointerType:'touch'});assert.equal(art.on,true);t.fire('pointerup',{pointerType:'touch'});assert.equal(art.on,false)
 // The study's toggle button pins it on.
 art.set(true);assert.equal(art.on,true);art.set(false);assert.equal(art.on,false)
 if(reduced){h.advance(100);assert.equal(h.pending(),0,`${kind} ${mode}: reduced motion settles`)}
 art.destroy()
}
// The NeRF teapot gains a piece each pulse and is complete after ten; reduced motion shows it whole at once.
{
 const strokesAfter=(reduced,ms)=>{
  const h=harness(reduced),c=h.makeCanvas(338,238),t=h.trigger(),art=h.api.projectArt('nerf',c,t,'icon');h.start();h.advance(100)
  if(reduced){const before=c.calls.stroke;t.fire('pointerenter',{pointerType:'mouse'});h.advance(16);return c.calls.stroke-before}
  t.fire('pointerenter',{pointerType:'mouse'});h.advance(ms);const before=c.calls.stroke;h.advance(16);return c.calls.stroke-before
 }
 const early=strokesAfter(false,400),late=strokesAfter(false,8200),instant=strokesAfter(true,50)
 assert.ok(late>early+20,`teapot grows: ${early} → ${late} strokes per frame`)
 assert.ok(instant>=late-2,`reduced motion draws the whole teapot: ${instant} vs ${late}`)
 console.log('nerf strokes per frame: start',early,'built',late,'reduced',instant)
}
// play(): one unprompted cycle that ends by itself; skipped with reduced motion or while already on.
for(const kind of kinds){
 const h=harness(),c=h.makeCanvas(338,238),t=h.trigger(),art=h.api.projectArt(kind,c,t,'icon');h.start();h.advance(100)
 art.play();assert.equal(art.on,true,`${kind} plays`)
 h.advance(kind==='nerf'?7000:1500);assert.equal(art.on,true,`${kind} still playing mid-cycle`)
 h.advance(kind==='nerf'?2000:1200);assert.equal(art.on,false,`${kind} cycle ends`)
 t.fire('pointerenter',{pointerType:'mouse'});art.play();h.advance(3000);assert.equal(art.on,true,`${kind}: hover outlasts play`)
 const r=harness(true),rc=r.makeCanvas(338,238),ra=r.api.projectArt(kind,rc,r.trigger(),'icon');r.start();ra.play();assert.equal(ra.on,false,`${kind}: no play with reduced motion`)
}
console.log('projects: 4 kinds × 3 modes × 2 motion settings ok, play() cycles ok')
