import fs from 'node:fs'
import assert from 'node:assert/strict'
const src=fs.readFileSync(new URL('../../public/portfolio-v3/surface.js',import.meta.url),'utf8').replace('return self\n}', 'return {views,anchors,points,limit,step,self,pointer}\n}')
function makeCanvas(width,height){
 const ctx=new Proxy({createRadialGradient(){return {addColorStop(){}}}},{get(o,n){return o[n]||(()=>{})}})
 return {style:{},listeners:{},getContext(){return ctx},getBoundingClientRect:()=>({left:0,top:0,width,height}),setPointerCapture(){},addEventListener(k,v){this.listeners[k]=v}}
}
const build = new Function('main','little','context', `
const PI=Math.PI, TAU=2*PI,clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),smooth=v=>clamp(v)**2*(3-2*clamp(v)),screenRatio=()=>1;
const document={addEventListener(){}},window=document, motion=document, previousIntro=0;
const requestAnimationFrame=()=>1,matchMedia=()=>({matches:false});
const smallScreen={matches:false}, $=()=>({...document,getBoundingClientRect:()=>({height:190})});
class IntersectionObserver{observe(){}}
const sfx=new Proxy({},{get:()=>()=>true});
const ResizeObserver=IntersectionObserver;
${src}
return saddle(main,context,little);`)
const create=(main,little)=>build(main,little,'hero')
const main=makeCanvas(417,338),little=makeCanvas(244,172);
main.parentElement=main;
const dist=p=>Math.hypot(p.x-p.X,p.y-p.Y,p.z-p.Z)
const point=v=>[v.x,v.y]
console.log("View, anchor, hover px, full pull px, other view motion px, residual px")
let largest=0
for(let camera of [0,1])for(let i=0;i<4;i++){
 const {points,anchors,views,limit,step,self,pointer}=create(main,little)
 assert.equal(anchors.length,4);assert.equal(views.length,2);
 const which=views[camera],other=views[1-camera],p=anchors[i];
 const [sx,sy]=point(which.verts[p.idx])
 const [ox,oy]=point(other.verts[p.idx])
 const event=(type,clientX=sx,clientY=sy)=>which.surface.listeners[type]({type,clientX,clientY,pointerId:10,pointerType:'mouse',isPrimary:true,button:0})
 const advance=(count)=>{
  for(let j=0;j<count;j++){
   step(j*16.67)
   for(const view of views)view.render(j*16.67)
   for(const q of anchors){assert.ok(dist(q)<=limit+1e-8);largest=Math.max(largest,dist(q))}
  }
 }
 event('pointermove');advance(20);
 const hover=dist(p)*which.scale;
 event('pointerdown',which.verts[p.idx].x,which.verts[p.idx].y);
 assert.equal(pointer.grab,p)
 const edgeX=sx<which.surface.getBoundingClientRect().width/2?-280:980,edgeY=775
 event('pointermove',edgeX,edgeY);advance(42)
 const moved=dist(p)*which.scale;
 assert.ok(moved>which.scale*.07);
 const coupled=Math.hypot(other.verts[p.idx].x-ox,other.verts[p.idx].y-oy);
 assert.ok(coupled>.5)
 event('pointerup',edgeX,edgeY);advance(60);
 assert.ok(dist(p)*which.scale<1.45)
 console.log(camera?'cloth':'large',i,...[hover,moved,coupled,dist(p)*which.scale].map(v=>v.toFixed(2)))
}
console.log('3D maximum anchor distance',largest)

// The cloth icon runs its own copy of the cloth: one compact view that can still be grabbed.
{
 const icon=makeCanvas(244,172)
 const {anchors,views,limit,step,self,pointer}=build(icon,null,'icon')
 assert.equal(views.length,1);assert.ok(views[0].compact);assert.equal(anchors.length,4)
 assert.equal(typeof self.impulse,'function')
 const view=views[0],p=anchors[0],[sx,sy]=point(view.verts[p.idx])
 const event=(type,clientX=sx,clientY=sy)=>icon.listeners[type]({type,clientX,clientY,pointerId:3,pointerType:'mouse',isPrimary:true,button:0})
 event('pointermove');event('pointerdown')
 assert.equal(pointer.grab,p)
 event('pointermove',sx<122?-280:980,775)
 for(let j=0;j<42;j++){step(j*16.67);view.render(j*16.67);for(const q of anchors)assert.ok(dist(q)<=limit+1e-8)}
 assert.ok(dist(p)*view.scale>view.scale*.07)
 event('pointerup',sx<122?-280:980,775)
 for(let j=0;j<60;j++){step(j*16.67);view.render(j*16.67)}
 assert.ok(dist(p)*view.scale<1.45)
 self.impulse(.5)
 console.log('icon alone: grab ok, pull',(limit*view.scale).toFixed(2),'impulse ok')
}
