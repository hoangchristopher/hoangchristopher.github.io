'use strict';
// A tiny analytical ray tracer, separate from the original C++ course project.
// The wireframe and the full ray tracer share the same world-space sphere centers and radii.
const rayObjects=[
  [.36,1.03,-.54,1.03],[-.98,.55,.67,.55],[1.06,.32,1.17,.32]
];
function spheres(canvas){
  const g=canvas.getContext('2d',{alpha:false}),data=rayObjects;
  let angle=.66,animation=0,refine=0,disposed=false,lit=false;
  let lx,ly,lz;
  function trace(x,y,z,dx,dy,dz,depth,skip){
    let id=-1,dist=100;
    if(dy<-.0001){dist=-y/dy;id=-2}
    for(let k=0;k<3;k++){
      if(k===skip)continue;
      const s=data[k],a=x-s[0],b=y-s[1],c=z-s[2];
      const u=a*dx+b*dy+c*dz,t=u*u-(a*a+b*b+c*c)+s[3]*s[3];
      if(t<0)continue;
      const d=-u-Math.sqrt(t);
      if(d>.00001&&d<dist){id=k;dist=d}
    }
    if(id===-1){
      if(!depth)return 0;
      const side=dx*lz-dz*lx,front=dx*lx+dz*lz;
      const main=front>0&&dy<.94&&dy>.18&&Math.abs(side)<.62&&Math.abs(side-.29)>.012;
      const rim=front<0&&dy>.015&&dy<.38&&side<.8||dy>.91&&side<.31;
      const strip=side<-.85&&front>.04&&front<.15&&dy>.08;
      const hotspot=Math.pow(Math.max(0,dx*lx+dy*ly+dz*lz),12);
      return (main?185+dy*60:rim?187:strip?230:12+25*dy+80*Math.exp(-Math.abs(dy-.03)*16))+hotspot*70;
    }
    const X=x+dx*dist,Y=y+dy*dist,Z=z+dz*dist;
    if(id===-2){
      const f=X*X+Z*Z;
      let light=(95+42*(lx*X+lz*Z))*Math.exp(-.33*f);
      if(depth>0)light=light*.75+26+51*Math.exp(-f*.18);
      for(const s of data){
        const q=X-s[0],v=Z-s[2],r=s[3];
        const proj=Math.max(0,-(q*lx+v*lz));
        const u=q+proj*lx*.82,w=v+proj*lz*.82;
        light*=1-.86*Math.exp(-(u*u+w*w)*1.62/(r*r));
        light*=1-.94*Math.exp(-(q*q+v*v)*8/(r*r));
      }
      return Math.max(0,light)
    }
    const s=data[id],a=(X-s[0])/s[3],b=(Y-s[1])/s[3],c=(Z-s[2])/s[3];
    const nd=dx*a+dy*b+dz*c;
    let diffuse=Math.max(0,a*lx+b*ly+c*lz);
    const fres=Math.pow(Math.max(0,1+nd),4);
    if(id===1){
      return 12+185*diffuse+32*(b+1)+fres*45-32*Math.exp(-Y*5);
    }
    const rx=dx-2*a*nd,ry=dy-2*b*nd,rz=dz-2*c*nd;
    let value=depth<3?trace(X,Y,Z,rx,ry,rz,depth+1,id):18;
    return (value*.92+19*diffuse+fres*69+7)*(1-.55*Math.exp(-Y*9))
  }
  function draw(quick){
    if(disposed||!canvas.clientWidth||!canvas.clientHeight)return;
    const box=canvas.getBoundingClientRect();
    const d=Math.min(quick?.58:screenRatio(),(quick?290:900)/Math.max(box.width,box.height));
    const w=canvas.width=Math.round(box.width*d),h=canvas.height=Math.round(box.height*d);
    const pixels=g.createImageData(w,h),p=pixels.data;
    lx=-Math.cos(angle)*.84;ly=.54259;lz=Math.sin(angle)*.84;
    const sc=4.17/Math.min(w,h),cs=Math.cos(.18),sn=Math.sin(.18);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=(i+.5-w*.5)*sc,v=(h*.5-j-.5)*sc,len=1/Math.sqrt(u*u+v*v+36);
      const lum=trace(0,2.12,6,u*len,(v*cs-6*sn)*len,(-6*cs-v*sn)*len,0,-3);
      const k=(j*w+i)*4;
      let l=lum*smooth(Math.min(i,w-i,j,h-j)/(Math.min(w,h)*.11));
      p[k]=l*(lit?.7:1);p[k+1]=l*(lit?.84:1);p[k+2]=l*(lit?1.2:1.025);p[k+3]=255
    }
    g.putImageData(pixels,0,0)
  }
  function request(quick){
    if(disposed)return;
    cancelAnimationFrame(animation);clearTimeout(refine);
    animation=requestAnimationFrame(()=>draw(quick));
    if(quick)refine=setTimeout(()=>request(false),110);
  }
  const ro=new ResizeObserver(()=>request(false));ro.observe(canvas);
  return {
    set(value){angle=value*PI/180;request(true)},
    blue(v){lit=v;request(true)},
    destroy(){disposed=true;ro.disconnect();cancelAnimationFrame(animation);clearTimeout(refine)}
  }
}
// Sobel gradient magnitude of a w×h luminance image; the one-pixel border stays 0.
function sobelMagnitude(lum,w,h){
  const edges=new Float32Array(w*h);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x;
    const a=lum[i-w-1],b=lum[i-w],c=lum[i-w+1],f=lum[i-1],g=lum[i+1],l=lum[i+w-1],m=lum[i+w],n=lum[i+w+1];
    edges[i]=Math.hypot(c+2*g+n-a-2*f-l,l+2*m+n-a-2*b-c);
  }
  return edges
}
// Interactive Sobel operator on the garden detail.
function edgesOfPhoto(canvas,initial){
  const ctx=canvas.getContext('2d',{willReadFrequently:true}),photo=new Image();
  let val=initial,original,edges,alive=true;
  function load(){
    if(!photo.naturalWidth||!alive||!canvas.clientWidth||!canvas.clientHeight)return;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const d=Math.min(1.5,710/Math.max(width,height));
    const w=canvas.width=Math.floor(width*d),h=canvas.height=Math.floor(height*d);
    const scale=Math.max(w/photo.width,h/photo.height);
    ctx.drawImage(photo,(w-photo.width*scale)/2,(h-photo.height*scale)/2,photo.width*scale,photo.height*scale);
    original=ctx.getImageData(0,0,w,h);
    const lum=new Float32Array(w*h),p=original.data;
    for(let i=0;i<w*h;i++){lum[i]=p[i*4]*.299+p[i*4+1]*.587+p[i*4+2]*.114}
    edges=sobelMagnitude(lum,w,h);
    draw()
  }
  function draw(){
    if(!original||!alive)return;
    const w=canvas.width,h=canvas.height,b=ctx.createImageData(w,h);
    for(let i=0;i<w*h;i++){
      const k=i*4,l=clamp((edges[i]-val)*1.6,0,255);
      b.data[k]=l;b.data[k+1]=l;b.data[k+2]=l;b.data[k+3]=255
    }
    ctx.putImageData(b,0,0);
  }
  photo.onload=load;photo.src='/portfolio-v3/frames/branches.webp';
  const ro=new ResizeObserver(load);ro.observe(canvas);
  return {set(v){val=v;draw()},original(){if(original)ctx.putImageData(original,0,0)},destroy(){alive=false;ro.disconnect();photo.onload=null}}
}
