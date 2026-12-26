'use strict';
// One lattice lives in 3D. Each camera stores only its projected vertices and visible wires.
// 'icon' runs the cloth alone in a single small, grabbable view (the cloth project's icon).
function saddle(canvas,context='hero',miniature=null){
  const n=33,mid=16,hero=context==='hero',demo=context==='demo',icon=context==='icon';
  const points=[],anchors=[],edges=[],views=[],removals=[];
  const sin=Math.sin,cos=Math.cos,limit=.115;
  const pointer={view:null,active:false,x:0,y:0,down:false,grab:null,id:null,touch:false};
  const self={spring:1, destroy, impulse};
  let frame=0,prev=0,acc=0,destroyed=false;
  function on(target,type,fn){
    target.addEventListener(type,fn);
    removals.push(()=>target.removeEventListener(type,fn))
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/mid-1,z=j/mid-1;
    const y=1.05*(x*x-z*z)+.45*((1-x)/2)**2*(1-z*z);
    const anchor=(!i||i===n-1)&&j===mid||(!j||j===n-1)&&i===mid;
    const p={idx:points.length,x,y,z,px:x,py:y,pz:z,X:x,Y:y,Z:z,anchor,weight:anchor?.017:1};
    if(anchor)anchors.push(p);
    points.push(p)
  }
  function connect(a,b,diag){
    const p=points[a],q=points[b];
    edges.push({p,q,length:Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z),k:(diag?.7:1)/(p.weight+q.weight)})
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const a=j*n+i;
    if(i<32)connect(a,a+1,false);
    if(j<32)connect(a,a+n,false);
    if(i<32&&j<32){connect(a,a+1+n,true);connect(a+1,a+n,true)}
  }
  function addView(surface,compact){
    const g=surface.getContext('2d'),area=hero&&!compact?surface.parentElement:surface;
    // The standalone icon uses the large camera's angle; the hero's miniature looks from the far side.
    const far=compact&&!icon;
    const ax=(far?-160:-14)*PI/180,el=(far?50:43)*PI/180,roll=(far?0:15)*PI/180;
    // Orthonormal screen basis. It is also the inverse map for a drag made in this view.
    const basisA=[-cos(ax),0,sin(ax)],basisB=[sin(ax)*sin(el),-cos(el),cos(ax)*sin(el)];
    const right=basisA.map((v,i)=>v*cos(roll)-basisB[i]*sin(roll));
    const down=basisA.map((v,i)=>v*sin(roll)+basisB[i]*cos(roll));
    const verts=points.map(p=>({p,x:0,y:0}));
    const view={surface,right,down,verts,compact,render,resize,scale:1,visible:false};
    views.push(view);
    const wire=[],rim=[],nodes=[],stride=compact?2:1;
    // The smaller camera draws every second row, but keeps the full simulation resolution.
    for(let j=0;j<n;j+=stride)for(let i=0;i<n;i+=stride){
      const a=j*n+i;nodes.push(verts[a]);
      if(i<32)(j===0||j===32?rim:wire).push([verts[a],verts[a+stride]]);
      if(j<32)(i===0||i===32?rim:wire).push([verts[a],verts[a+n*stride]])
    }
    function project(scale,tx,ty){
      for(const v of verts){
        const p=v.p;
        v.x=tx+scale*(p.x*right[0]+p.y*right[1]+p.z*right[2]);
        v.y=ty+scale*(p.x*down[0]+p.y*down[1]+p.z*down[2])
      }
    }
    project(1,0,0);
    const xs=verts.map(v=>v.x),ys=verts.map(v=>v.y);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
    let w=0,h=0,tx=0,ty=0;
    const targets=[];
    if(hero&&!compact&&matchMedia('(any-pointer: coarse)').matches){
      for(const p of anchors){
        const target=document.createElement('span');
        target.className='anchor-touch';target.setAttribute('aria-hidden','true');area.append(target);
        targets.push({target,p});removals.push(()=>target.remove())
      }
    }
    function resize(){
      const box=surface.getBoundingClientRect(),d=screenRatio();
      w=box.width;h=box.height;if(!w||!h)return;
      surface.width=Math.round(w*d);surface.height=Math.round(h*d);g.setTransform(d,0,0,d,0,0);
      const target=compact?h*.84:hero&&!smallScreen.matches?$('.display-name').getBoundingClientRect().height*1.40:h*(hero?.87:.82);
      view.scale=Math.min(target/(b-t),w*.89/(r-l));
      tx=w/2-view.scale*(r+l)*.5;ty=h/2-view.scale*(t+b)*.5;
      render(0);
      for(const {target,p} of targets){
        target.style.left=verts[p.idx].x+'px';target.style.top=verts[p.idx].y+'px'
      }
      kick()
    }
    function nearAnchor(){
      if(motion.matches||!hero&&!demo&&!icon)return;
      const reach=pointer.touch?(compact?16:23):clamp(view.scale*.17,compact?10:15,24);
      return anchors.find(p=>Math.hypot(pointer.x-verts[p.idx].x,pointer.y-verts[p.idx].y)<reach)
    }
    function affect(e){
      if(pointer.id!==null&&e.pointerId!==pointer.id)return;
      const box=surface.getBoundingClientRect();
      pointer.x=e.clientX-box.left;pointer.y=e.clientY-box.top;pointer.active=true;
      pointer.view=view;pointer.touch=e.pointerType==='touch';
      if(!pointer.down&&(demo||hero||icon))surface.style.cursor=nearAnchor()?'grab':compact?'pointer':'crosshair';
      kick()
    }
    on(area,'pointermove',affect);
    on(area,'pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||pointer.id!==null)return;
      affect(e);pointer.down=true;pointer.id=e.pointerId;pointer.grab=nearAnchor();
      sfx.whump(pointer.grab?.6:.35);
      pointer.startX=pointer.x;pointer.startY=pointer.y;
      if(demo||compact||pointer.grab)surface.setPointerCapture(e.pointerId);
      if(pointer.grab)surface.style.cursor='grabbing'
    });
    function release(e){
      if(pointer.view!==view||pointer.id!==null&&e.pointerId!==undefined&&pointer.id!==e.pointerId)return;
      pointer.down=false;pointer.grab=null;pointer.id=null;
      if(e.type!=='pointerup'||e.pointerType!=='mouse'||pointer.x<0||pointer.y<0||pointer.x>w||pointer.y>h)pointer.active=false;
      surface.style.cursor=pointer.active&&nearAnchor()?'grab':compact?'pointer':'crosshair';kick()
    }
    on(area,'pointerleave',release);
    for(const name of ['pointerup','pointercancel'])on(area,name,release);
    on(surface,'lostpointercapture',e=>{if(pointer.down)release(e)});
    on(window,'blur',release);
    function wires(paths,color,thickness){
      g.lineWidth=thickness;g.strokeStyle=color;g.beginPath();
      for(const [p,q] of paths){g.moveTo(p.x,p.y);g.lineTo(q.x,q.y)}
      g.stroke()
    }
    function dots(size,color){
      g.fillStyle=color;g.beginPath();
      for(const v of nodes){
        const radius=v.p.anchor?size*(compact?1.85:2.5):size;
        g.moveTo(v.x+radius,v.y);g.arc(v.x,v.y,radius,0,TAU)
      }
      g.fill()
    }
    function render(time){
      if(!w||!h)return;
      const scale=view.scale;
      project(scale,tx,ty);
      g.clearRect(0,0,w,h);
      g.lineJoin='round';g.lineCap='round';
      const width=compact?clamp(scale/76,.63,1.05):clamp(scale/155,.58,.95);
      const dot=compact?clamp(scale*.017,.82,1.4):clamp(scale*.0102,.75,1.36);
      wires(wire,compact?'rgba(211,219,230,.54)':'rgba(202,210,221,.28)',width);
      wires(rim,'rgba(225,230,236,.76)',width*1.32);
      dots(dot,compact?'rgba(248,250,255,.95)':'rgba(238,240,245,.81)');
      const since=time-previousIntro,active=pointer.active&&pointer.view===view;
      const wake=hero&&!compact&&previousIntro&&since>1250&&since<2670&&!motion.matches;
      if(active||wake){
        const radius=clamp(scale*1.04,compact?48:75,159),progress=(since-1250)/1420;
        const x=active?pointer.x:w*(.09+.86*progress),y=active?pointer.y:h*(.68-.39*progress);
        const accent=g.createRadialGradient(x,y,0,x,y,radius);
        accent.addColorStop(0,'#4f91ff');accent.addColorStop(.4,'#619dff');accent.addColorStop(1,'#619dff00');
        g.save();g.beginPath();g.arc(x,y,radius,0,TAU);g.clip();
        if(!active)g.globalAlpha=.95*sin(PI*progress);
        wires(wire,accent,width*1.85);wires(rim,accent,width*2.05);
        dots(dot*1.24,accent);g.restore()
      }
      const handle=pointer.grab||(active&&nearAnchor());
      if(handle){
        const radius=clamp(dot*3.2,2.8,4.4),pos=verts[handle.idx];
        g.save();g.translate(pos.x,pos.y);
        g.beginPath();g.arc(0,0,radius+3,0,TAU);
        g.fillStyle='#0009';g.fill();g.lineWidth=1.1;g.strokeStyle='#70a7ff';g.stroke();
        g.beginPath();g.arc(0,0,radius,0,TAU);g.fillStyle=pointer.grab?'#73adff':'#fff';g.fill();g.restore()
      }
    }
    const observer=new IntersectionObserver(([entry])=>{
      view.visible=entry.isIntersecting;
      if(!view.visible)release({type:'hidden'});
      prev=0;kick()
    });
    const resizer=new ResizeObserver(resize);
    observer.observe(surface);resizer.observe(surface);
    if(hero&&!compact)resizer.observe($('.display-name'));
    removals.push(()=>{resizer.disconnect();observer.disconnect()});
    resize()
  }
  function impulse(strength=1){
    if(motion.matches)return;
    for(const p of points)p.py+=strength*p.weight*.122*Math.exp(-4.6*(p.X*p.X+p.Z*p.Z));
    kick()
  }
  function pull(p){
    const {scale,right,down}=pointer.view;
    const a=(pointer.x-pointer.startX)/scale,b=(pointer.y-pointer.startY)/scale;
    const strength=.255*Math.min(1,limit*2.2/Math.max(.0001,Math.hypot(a,b)));
    p.x+=strength*(right[0]*a+down[0]*b);
    p.y+=strength*(right[1]*a+down[1]*b);
    p.z+=strength*(right[2]*a+down[2]*b)
  }
  function tether(p){
    const x=p.x-p.X,y=p.y-p.Y,z=p.z-p.Z,d2=x*x+y*y+z*z;
    if(d2<=limit*limit)return;
    // Project onto the travel sphere. Remove outward velocity, keeping tangential motion.
    const d=Math.sqrt(d2),a=limit/d;
    p.x=p.X+x*a;p.y=p.Y+y*a;p.z=p.Z+z*a;
    const outward=Math.max(0,((p.x-p.px)*x+(p.y-p.py)*y+(p.z-p.pz)*z)/d2);
    p.px+=x*outward;p.py+=y*outward;p.pz+=z*outward
  }
  function step(t){
    const {scale,verts}=pointer.view||views[0];
    const influence=Math.min(105,scale*.75);
    // Blend from the existing hover indentation into the drag, preserving the shape at pickup.
    const pressure=(pointer.view?.compact ? .76 : 1)*(pointer.grab
      ? .033*(1-smooth(Math.hypot(pointer.x-pointer.startX,pointer.y-pointer.startY)/(scale*.3)))
      : (pointer.down ? .058 : .033));
    for(const p of points){
      const damping=p.anchor?.75:.956;
      const vx=(p.x-p.px)*damping,vy=(p.y-p.py)*damping,vz=(p.z-p.pz)*damping;
      p.px=p.x;p.py=p.y;p.pz=p.z;
      const force=pointer.active&&pressure?smooth(1-Math.hypot(verts[p.idx].x-pointer.x,verts[p.idx].y-pointer.y)/influence):0;
      const sideways=p.anchor?.28:.011*self.spring,vertical=p.anchor?.28:.021*self.spring;
      p.x+=vx+(p.X-p.x)*sideways;
      p.z+=vz+(p.Z-p.z)*sideways;
      p.y+=vy+(p.Y-p.y)*vertical+p.weight*(sin(t*.0017+p.x*3+p.z*2)*.00059-force*pressure+(icon?.0016*Math.cos(t*TAU/5500)*Math.exp(-3*(p.X*p.X+p.Z*p.Z)):0));
      if(pointer.grab===p)pull(p)
    }
    for(let pass=0;pass<6;pass++){
      for(const e of edges){
        const p=e.p,q=e.q;
        const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,d=Math.sqrt(x*x+y*y+z*z);
        const delta=(1-e.length/Math.max(.000001,d))*e.k;
        // A heavier anchor accepts a smaller share of the displacement from each spring.
        const a=p.weight*delta,b=q.weight*delta;
        p.x+=x*a;p.y+=y*a;p.z+=z*a;
        q.x-=x*b;q.y-=y*b;q.z-=z*b
      }
      for(const p of anchors)tether(p)
    }
  }
  function tick(time){
    frame=0;
    if(destroyed||document.hidden||!views.some(v=>v.visible)||(!demo&&$('#detail').open))return;
    if(!motion.matches){
      if(!prev)prev=time;
      acc+=Math.min(45,time-prev);prev=time;
      while(acc>=1000/60){step(time);acc-=1000/60}
    }
    for(const view of views)if(view.visible)view.render(time);
    if(!motion.matches)kick()
  }
  function kick(){if(!frame&&!destroyed)frame=requestAnimationFrame(tick)}
  function destroy(){destroyed=true;cancelAnimationFrame(frame);removals.forEach(fn=>fn())}
  on(document,'visibilitychange',()=>{prev=0;kick()});
  on(motion,'change',()=>{prev=0;kick()});
  on($('#detail'),'close',()=>{prev=0;kick()});
  addView(canvas,icon);
  if(miniature)addView(miniature,true);
  return self
}
