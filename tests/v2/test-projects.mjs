import fs from 'node:fs'
import assert from 'node:assert/strict'
// Runs the four project drawings against a recording canvas, driving hover, focus, touch and time by hand.
// places.js (Home's Visa and UC Berkeley drawings) joins ROW_ART, so it runs in the same harness.
const src=fs.readFileSync(new URL('../../public/portfolio-v3/projects.js',import.meta.url),'utf8')+'\n'+fs.readFileSync(new URL('../../public/portfolio-v3/places.js',import.meta.url),'utf8').replace("'use strict';",'')

function harness(reduced=false){
 let now=0,queue=[],timers=[]
 const listeners=t=>({l:{},addEventListener(k,f){(this.l[k]??=[]).push(f)},removeEventListener(k,f){this.l[k]=(this.l[k]||[]).filter(x=>x!==f)},fire(k,e={}){for(const f of this.l[k]||[])f(e)}})
 const document=listeners(),motion={...listeners(),matches:reduced},detail={...listeners(),open:false}
 let observed=[]
 class IntersectionObserver{constructor(cb){this.cb=cb}observe(){observed.push(this)}disconnect(){}}
 class ResizeObserver{constructor(cb){this.cb=cb}observe(){observed.push(this)}disconnect(){}}
 const env=new Function('document','motion','detail','IntersectionObserver','ResizeObserver','clock','setTimeout','clearTimeout','sfx',`
  const PI=Math.PI,TAU=2*PI,clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),smooth=v=>clamp(v)**2*(3-2*clamp(v));
  const screenRatio=()=>1,$=()=>detail,performance={now:clock.now};
  const requestAnimationFrame=f=>clock.raf(f),cancelAnimationFrame=()=>{};
  ${src}
  return {projectArt,PROJECT_ART,ROW_ART,DIFFUSION_IMAGES};`)
 const clock={now:()=>now,raf:f=>{queue.push(f);return queue.length}}
 const later=(f,ms)=>{timers.push({f,at:now+ms});return timers.length},cancel=id=>{if(timers[id-1])timers[id-1].f=null}
 const played=[],sfx=new Proxy({},{get:(o,n)=>i=>{played.push(n==='blip'?'blip'+i:n);return true}})
 const api=env(document,motion,detail,IntersectionObserver,ResizeObserver,clock,later,cancel,sfx)
 function makeCanvas(width,height){
  const calls={stroke:0,fill:0,arc:0}
  const ctx=new Proxy({calls},{get(o,n){if(n in o)return o[n];if(n in calls)return()=>calls[n]++;return ()=>{}},set(o,n,v){o[n]=v;return true}})
  return {calls,width:0,height:0,getContext:()=>ctx,getBoundingClientRect:()=>({width,height})}
 }
 return {api,played,makeCanvas,observed:()=>observed,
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
// Idle breathing: with nothing pointing at it, every icon keeps animating; reduced motion stays still.
for(const kind of kinds){
 const h=harness(),c=h.makeCanvas(338,238),art=h.api.projectArt(kind,c,h.trigger(),'icon');h.start()
 h.advance(12000);assert.ok(h.pending()>0,`${kind} keeps breathing at rest`);assert.equal(art.on,false)
 const r=harness(true),rc=r.makeCanvas(338,238);r.api.projectArt(kind,rc,r.trigger(),'icon');r.start();r.advance(500)
 assert.equal(r.pending(),0,`${kind}: no breathing with reduced motion`)
}
// Diffusion at rest: the noise fills a round cloud centred on the canvas, and returns to it after a hover.
for(const reduced of [false,true]){
 const h=harness(reduced),d=h.api.PROJECT_ART.diffusion();let pts=[]
 const g=new Proxy({},{get:(o,n)=>n==='arc'?(x,y)=>pts.push([x,y]):n in o?o[n]:()=>{},set:(o,n,v)=>(o[n]=v,true)})
 const frames=(ms,st)=>{for(let t=0;t<ms;t+=16){pts=[];d.paint(g,t,{on:0,since:0,rm:reduced,breath:0,hover:0,k:1,...st})}}
 const check=when=>{
  const r=pts.map(([x,y])=>Math.hypot(x-300,y-200)),far=Math.max(...r)
  assert.ok(far<=176,`diffusion ${when}: every particle inside the circle (farthest ${far.toFixed(1)})`)
  assert.ok(far>=150,`diffusion ${when}: the cloud fills the circle (farthest ${far.toFixed(1)})`)
  for(const [sx,sy] of [[1,1],[1,-1],[-1,1],[-1,-1]])assert.ok(pts.filter(([x,y])=>(x-300)*sx>0&&(y-200)*sy>0).length>60,`diffusion ${when}: every quadrant filled`)
 }
 frames(20000);check('at rest')
 if(!reduced){d.enter({sfx:{shimmer(){}}});frames(3000,{on:1});frames(8000);check('after a hover')}
}
console.log('projects: diffusion rests in a circle')
// The row's two extra drawings: Filters (Laplacian stack) and PhotoGENic (viewfinder). They stay out of
// PROJECT_ART so the list preview and the overlays keep their own content.
{
 const h=harness()
 assert.deepEqual(Object.keys(h.api.ROW_ART),['filters','photo','card','catalog','campanile'])
 assert.ok(!('filters' in h.api.PROJECT_ART)&&!('photo' in h.api.PROJECT_ART))
}
for(const reduced of [false,true])for(const kind of ['filters','photo','card','catalog','campanile']){
 const h=harness(reduced),c=h.makeCanvas(338,238),t=h.trigger()
 const art=h.api.projectArt(kind,c,t,'icon');h.start();h.advance(200)
 assert.ok(c.calls.stroke>0,`${kind} draws at rest`)
 t.fire('pointerenter',{pointerType:'mouse'});assert.equal(art.on,true);h.advance(2500)
 t.fire('pointerleave',{pointerType:'mouse'});assert.equal(art.on,false);h.advance(1500)
 assert.deepEqual(h.played,[],`${kind}: silent in the row`)
 if(reduced){h.advance(100);assert.equal(h.pending(),0,`${kind}: reduced motion settles`)}
 else{h.advance(12000);assert.ok(h.pending()>0,`${kind} keeps breathing at rest`)}
 art.destroy()
}
// Hovering a row drawing keeps it silent, including the ones that sound when the overlay's button pins them.
for(const kind of kinds){
 const h=harness(),c=h.makeCanvas(338,238),t=h.trigger(),art=h.api.projectArt(kind,c,t,'icon');h.start()
 t.fire('pointerenter',{pointerType:'mouse'});h.advance(3000);t.fire('pointerleave',{pointerType:'mouse'});h.advance(500)
 assert.deepEqual(h.played,[],`${kind}: hover in the row is silent`)
 assert.equal(art.on,false);art.destroy()
}
// Sounds: a drawing sounds only when a click turns it on (the overlay demo's button), never on hover.
// Reduced motion jumps to the end, so only the last sound plays.
{
 const run=(kind,reduced,ms,how='click')=>{const h=harness(reduced),c=h.makeCanvas(338,238),t=h.trigger();const art=h.api.projectArt(kind,c,t,'study');h.start();h.advance(100);h.played.length=0
  if(how==='click')art.set(true);else if(how==='hover')t.fire('pointerenter',{pointerType:'mouse'});else{t.fire('pointerdown',{pointerType:'touch'})}
  h.advance(ms);return h.played.join()}
 assert.equal(run('diffusion',false,1500),'shimmer')
 assert.equal(run('diffusion',true,100),'shimmer')
 const nerf=run('nerf',false,9000).split(',');assert.equal(nerf.length,10,'one sound per teapot piece');assert.ok(nerf.slice(0,9).every(s=>s==='ping'));assert.equal(nerf[9],'chime')
 assert.equal(run('nerf',true,100),'chime')
 assert.equal(run('stitching',false,3000),'lock')
 assert.equal(run('stitching',true,100),'lock')
 assert.equal(run('rgb',false,3000),'blip0,blip1,blip2')
 assert.equal(run('rgb',true,100),'blip2')
 for(const kind of kinds)for(const how of ['hover','touch'])for(const reduced of [false,true])
  assert.equal(run(kind,reduced,9000,how),'',`${kind}: ${how} is silent${reduced?' (reduced motion)':''}`)
 // At rest nothing sounds, however long it breathes.
 for(const kind of kinds){const h=harness(),c=h.makeCanvas(338,238);h.api.projectArt(kind,c,h.trigger(),'icon');h.start();h.advance(12000);assert.deepEqual(h.played,[],`${kind} is silent at rest`)}
}
console.log('projects: sounds ok')
console.log('projects: 4 kinds × 3 modes × 2 motion settings ok, idle breathing ok')
