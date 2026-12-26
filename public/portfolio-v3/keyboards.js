'use strict';
// The hero's keyboards: floating wireframe keys drawn in a fixed isometric view.
// Keys press under the pointer, type on their own while the pointer is away,
// and a click (or Enter/Space) lifts the board away and assembles the next one.

// A row is a string of tokens: "Code", "Code:width", "Code:width:depth", or "_:width" for a gap.
// "@z" at the start sets the row's depth position (otherwise one unit below the previous row).
function keyboardLayouts(){
  const NUM='Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal';
  const QW='Tab:1.5 KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash:1.5';
  const AS='CapsLock:1.75 KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter:2.25';
  const ZX='KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash';
  const FULL=(pre,top='')=>[
    `@0 ${pre[0]} Escape _:1 F1 F2 F3 F4 _:0.5 F5 F6 F7 F8 _:0.5 F9 F10 F11 F12 _:0.25 PrintScreen ScrollLock Pause ${top}`,
    `@1.25 ${pre[1]} Backquote ${NUM} Backspace:2 _:0.25 Insert Home PageUp _:0.25 NumLock NumpadDivide NumpadMultiply NumpadSubtract`,
    `${pre[2]} ${QW} _:0.25 Delete End PageDown _:0.25 Numpad7 Numpad8 Numpad9 NumpadAdd:1:2`,
    `${pre[3]} ${AS} _:3.5 Numpad4 Numpad5 Numpad6`,
    `${pre[4]} ShiftLeft:2.25 ${ZX} ShiftRight:2.75 _:1.25 ArrowUp _:1.25 Numpad1 Numpad2 Numpad3 NumpadEnter:1:2`,
    `${pre[5]} ControlLeft:1.25 MetaLeft:1.25 AltLeft:1.25 Space:6.25 AltRight:1.25 MetaRight:1.25 ContextMenu:1.25 ControlRight:1.25 _:0.25 ArrowLeft ArrowDown ArrowRight _:0.25 Numpad0:2 NumpadDecimal`
  ];
  const SIXTY_FIVE='ControlLeft:1.25 MetaLeft:1.25 AltLeft:1.25 Space:6.25 AltRight Fn ControlRight ArrowLeft ArrowDown ArrowRight';
  // Newest first; each click steps back in time and wraps to the AL68.
  const BOARDS=[
    {name:'YUNZII AL68',when:'2024 – Present',knob:{x:15.5,z:.5},strip:{x:12.5,z:4},rows:[
      `Escape ${NUM} Backspace:2`,`${QW} Delete`,`${AS} PageUp`,`ShiftLeft:2.25 ${ZX} ShiftRight:1.75 ArrowUp PageDown`,
      'ControlLeft:1.25 MetaLeft:1.25 AltLeft:1.25 Space:6.25 Fn:1.25 ControlRight:1.25 _:0.5 ArrowLeft ArrowDown ArrowRight']},
    {name:'Royal Kludge RK68',when:'2023 – 2025',rows:[
      `Escape ${NUM} Backspace:2 Home`,`${QW} PageUp`,`${AS} PageDown`,`ShiftLeft:2.25 ${ZX} ShiftRight:1.75 ArrowUp End`,SIXTY_FIVE]},
    {name:'KBDfans KBD67 Lite',when:'2020 – 2024',rows:[
      `Escape ${NUM} Backspace:2 Backquote`,`${QW} Delete`,`${AS} PageUp`,`ShiftLeft:2.25 ${ZX} ShiftRight:1.75 ArrowUp PageDown`,SIXTY_FIVE]},
    {name:'KBDfans KBD75 V2',when:'2020 – 2024',rows:[
      'Escape F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 PrintScreen Insert Delete',`Backquote ${NUM} Backspace:2 Home`,`${QW} PageUp`,`${AS} PageDown`,
      `ShiftLeft:2.25 ${ZX} ShiftRight:1.75 ArrowUp End`,SIXTY_FIVE]},
    {name:'KBDfans DZ60RGB ANSI',when:'2019 – 2020',rows:[
      `Escape ${NUM} Backspace:2`,QW,AS,`ShiftLeft:2.25 ${ZX} ShiftRight:2.75`,
      'ControlLeft:1.25 MetaLeft:1.25 AltLeft:1.25 Space:6.25 AltRight:1.25 Fn:1.25 ContextMenu:1.25 ControlRight:1.25']},
    {name:'Razer BlackWidow Chroma V2',when:'2019 – 2020',rows:FULL(['_:1.25','M1 _:0.25','M2 _:0.25','M3 _:0.25','M4 _:0.25','M5 _:0.25'])},
    {name:'Corsair Strafe',when:'2018 – 2019',rows:FULL(['','','','','',''],'_:2.25 Brightness WinLock')}
  ];
  return BOARDS.map(b=>{
    const keys=[];let z=-1;
    for(const row of b.rows){
      const t=row.trim().split(/\s+/).filter(Boolean);
      z=t[0]&&t[0][0]==='@'?parseFloat(t.shift().slice(1)):z+1;
      let x=0;
      for(const tok of t){
        const [code,w='1',d='1']=tok.split(':');
        if(code!=='_')keys.push({code,x,z,w:+w,d:+d});
        x+=+w
      }
    }
    if(b.strip)keys.push({code:'',x:b.strip.x,z:b.strip.z,w:.5,d:1,strip:true});
    const bw=Math.max(...keys.map(k=>k.x+k.w),b.knob?b.knob.x+.5:0),bd=Math.max(...keys.map(k=>k.z+k.d));
    return {name:b.name,when:b.when,knob:b.knob||null,strip:b.strip||null,keys,bw,bd}
  })
}

function keyboards(canvas,caption){
  const boards=keyboardLayouts();
  const g=canvas.getContext('2d');
  const CAP_H=.42,BASE=.385,GAP=.09,KR=.4,KH=.62,REST0=BASE,REST1=BASE+CAP_H+.165,PAD=.3;
  const DROP_MS=260,OUT_MS=340,EDGE='rgba(215,215,215,.78)',INSET='rgba(200,200,200,.22)';
  const AZ=-.36,EL=.74,cA=Math.cos(AZ),sA=Math.sin(AZ),cE=Math.cos(EL),sE=Math.sin(EL);
  // Every compact board is drawn at the size a 16.7-unit-wide board would fill; wider boards shrink.
  const REF_W=16.7,REF_D=5;
  const when=caption.querySelector('.kb-when'),what=caption.querySelector('.kb-name'),count=caption.querySelector('.kb-count');
  let w=0,h=0,OX=0,OY=0,unit=1,S=1,cx=0,cz=0;
  let B,keys,order,press,dropAt,assembled,start=0,bi=0,introSeen=previousIntro;
  let mouse=null,leaving=null,knobAngle=0,knobTarget=0,knobSpin=0,last=0;
  let idleKey=-1,idleUntil=0,nextIdle=0,frame=0,visible=false;
  const down=new Set();

  const P=(x,y,z)=>{x-=cx;z-=cz;const a=x*cA-z*sA,d=x*sA+z*cA;return [OX+a*S,OY+(d*sE-y*cE)*S]};
  function extent(bw,bd){
    // Screen-space bounds of a bw×bd footprint between the base and the key tops, at scale 1.
    let l=1e9,r=-1e9,t=1e9,b=-1e9;
    for(const x of [0,bw])for(const z of [0,bd])for(const y of [REST0,REST1]){
      const X=x-bw/2,Z=z-bd/2,a=X*cA-Z*sA,d=X*sA+Z*cA,v=d*sE-y*cE;
      l=Math.min(l,a);r=Math.max(r,a);t=Math.min(t,v);b=Math.max(b,v)
    }
    return {l,r,t,b}
  }
  function resize(){
    const box=canvas.getBoundingClientRect(),d=screenRatio();
    w=box.width;h=box.height;if(!w||!h)return;
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);g.setTransform(d,0,0,d,0,0);
    const e=extent(REF_W,REF_D),gap=Math.max(10,w*.035),capH=caption.offsetHeight||0;
    unit=Math.min(w*.94/(e.r-e.l),(h-gap-capH)/(e.b-e.t));
    // Centre the board, then lift it if the caption would fall off the bottom.
    let top=(h-(e.b-e.t)*unit)/2;
    top=Math.max(0,Math.min(top,h-(e.b-e.t)*unit-gap-capH));
    OX=w/2-(e.l+e.r)/2*unit;OY=top-e.t*unit;
    caption.style.left=(OX+(e.l+(e.r-e.l)*.16)*unit)+'px';
    caption.style.top=(OY+e.b*unit+gap)+'px';
    if(B)fit();
    draw(performance.now())
  }
  function fit(){S=unit*Math.min(1,REF_W/B.bw);cx=B.bw/2;cz=B.bd/2}
  function load(i,now){
    bi=i;B=boards[i];keys=B.keys;fit();
    press=keys.map(()=>0);
    order=keys.map((k,j)=>j).sort((a,b)=>(keys[a].z+keys[a].d-keys[b].z-keys[b].d)||(keys[b].x-keys[a].x));
    const step=7.5*Math.min(1,REF_W/B.bw);
    dropAt=keys.map(k=>120+(k.z*16+k.x)*step);assembled=Math.max(...dropAt)+DROP_MS;
    // Wait for the aperture to open; with reduced motion the board is simply there.
    start=motion.matches?now-assembled:Math.max(now,previousIntro&&now-previousIntro<900?previousIntro+900:now);
    when.textContent=B.when;what.textContent=B.name;count.textContent=`${i+1}/${boards.length}`;
    caption.classList.remove('out');
    canvas.setAttribute('aria-label',`${B.name}, ${B.when.replace(' – ',' to ').replace('Present','present')}. Press to show the next keyboard.`)
  }
  function next(){
    const now=performance.now();
    if(leaving||now-start<assembled)return;
    sfx.thock();
    if(motion.matches){load((bi+1)%boards.length,now);kick();return}
    leaving=now;caption.classList.add('out');kick()
  }

  function quad(pts,fill,stroke,lw=1){
    g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
  }
  function box(x0,y0,z0,x1,y1,z1){
    quad([P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)],'#000',EDGE);
    quad([P(x0,y0,z0),P(x0,y0,z1),P(x0,y1,z1),P(x0,y1,z0)],'#000',EDGE);
    quad([P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)],'#000',EDGE)
  }
  const ring=y=>[...Array(28).keys()].map(i=>{const a=i/28*TAU;return P(B.knob.x+Math.cos(a)*KR,y,B.knob.z+Math.sin(a)*KR)});
  const sides=pts=>{let lo=0,hi=0;pts.forEach((p,i)=>{if(p[0]<pts[lo][0])lo=i;if(p[0]>pts[hi][0])hi=i});return [lo,hi]};
  function knob(lift){
    const edge='rgba(215,215,215,.8)',bot=ring(BASE+lift),top=ring(BASE+KH+lift),n=bot.length;
    for(let i=0;i<n;i++){const j=(i+1)%n;quad([bot[i],bot[j],top[j],top[i]],'#000',null)}
    quad(top,'#000',edge,1.2);
    const y=BASE+KH+lift,at=r=>P(B.knob.x+Math.cos(knobAngle)*KR*r,y,B.knob.z+Math.sin(knobAngle)*KR*r);
    const [m0,m1]=[at(.25),at(.8)];
    g.strokeStyle=edge;g.lineWidth=1.6;g.beginPath();g.moveTo(m0[0],m0[1]);g.lineTo(m1[0],m1[1]);g.stroke();
    const [lo,hi]=sides(bot);
    g.lineWidth=1.2;
    for(const i of [lo,hi]){g.beginPath();g.moveTo(bot[i][0],bot[i][1]);g.lineTo(top[i][0],top[i][1]);g.stroke()}
    g.beginPath();
    for(let k=0;k<=n;k++){const i=(lo+k)%n;if(k)g.lineTo(bot[i][0],bot[i][1]);else g.moveTo(bot[i][0],bot[i][1]);if(i===hi)break}
    g.stroke()
  }
  const inPoly=(pt,poly)=>{
    let c=false;
    for(let a=0,b=poly.length-1;a<poly.length;b=a++){
      const [xa,ya]=poly[a],[xb,yb]=poly[b];
      if((ya>pt[1])!==(yb>pt[1])&&pt[0]<(xb-xa)*(pt[1]-ya)/(yb-ya)+xa)c=!c
    }
    return c
  };
  function keyAt(pt){
    let hit=-1;
    for(const i of order){
      const k=keys[i];if(k.strip)continue;
      const x0=k.x+GAP,x1=k.x+k.w-GAP,z0=k.z+GAP,z1=k.z+k.d-GAP;
      if(inPoly(pt,[P(x0,REST1,z0),P(x1,REST1,z0),P(x1,REST1,z1),P(x0,REST1,z1)])||
         inPoly(pt,[P(x0,REST0,z1),P(x1,REST0,z1),P(x1,REST1,z1),P(x0,REST1,z1)]))hit=i
    }
    return hit
  }
  function knobAt(pt){
    if(!B.knob)return false;
    const bot=ring(BASE),top=ring(BASE+KH),[lo,hi]=sides(bot);
    return inPoly(pt,top)||inPoly(pt,bot)||inPoly(pt,[bot[lo],bot[hi],top[hi],top[lo]])
  }
  const overBoard=pt=>{
    const X1=B.bw+PAD,Z1=B.bd+PAD;
    return inPoly(pt,[P(-PAD,REST1,-PAD),P(X1,REST1,-PAD),P(X1,REST1,Z1),P(X1,REST0,Z1),P(-PAD,REST0,Z1),P(-PAD,REST1,Z1)])
  };

  function draw(now){
    if(!w||!h||!B)return;
    const dt=Math.min(50,last?now-last:16);last=now;
    if(leaving&&now-leaving>OUT_MS){leaving=null;load((bi+1)%boards.length,now)}
    const t=now-start,out=leaving?(now-leaving)/OUT_MS:0;
    const onKnob=!leaving&&mouse&&knobAt(mouse);
    if(!motion.matches){
      knobSpin+=((onKnob?.0025:0)-knobSpin)*(onKnob?.08:.04);
      knobTarget+=knobSpin*dt
    }
    knobAngle+=(knobTarget-knobAngle)*.18;
    const onBoard=mouse&&(overBoard(mouse)||onKnob),hoverKey=onBoard&&!onKnob&&!leaving?keyAt(mouse):-1;
    if(now>=idleUntil)idleKey=-1;
    if(motion.matches||onBoard||leaving||t<assembled)nextIdle=Math.max(nextIdle,now+500);
    else if(now>=nextIdle){
      let n;do n=Math.floor(Math.random()*keys.length);while(n===idleKey||keys[n].strip);
      idleKey=n;idleUntil=now+110+Math.random()*60;nextIdle=now+150+Math.random()*230
    }
    canvas.style.cursor=hoverKey>=0||onKnob?'pointer':'default';
    g.clearRect(0,0,w,h);g.lineJoin='round';
    for(const i of order){
      const k=keys[i];
      // Arriving: drop in, staggered. Leaving: lift away, staggered the same way but faster.
      const p=clamp((t-dropAt[i])/DROP_MS);if(p<=0)continue;
      const q=leaving?clamp(out*1.6-(dropAt[i]-120)/(assembled-120)*.6):0;
      const ease=1-(1-p)**3,lift=(1-ease)*5+q*q*4;
      g.globalAlpha=Math.min(1,ease*1.5)*(1-q);
      if(k.strip){
        const y=BASE+lift,sx=k.x+.2,z0=k.z+GAP+.04,z1=k.z+1-GAP-.04;
        quad([P(sx,y,z0),P(sx+.1,y,z0),P(sx+.1,y,z1),P(sx,y,z1)],EDGE,null);continue
      }
      const held=down.has(k.code)||i===hoverKey||i===idleKey;
      press[i]+=((held?.34:0)-press[i])*.4;
      const y0=BASE+lift-press[i],y1=y0+CAP_H+.165,x0=k.x+GAP,x1=k.x+k.w-GAP,z0=k.z+GAP,z1=k.z+k.d-GAP;
      box(x0,y0,z0,x1,y1,z1);
      const ins=.09;
      quad([P(x0+ins,y1,z0+ins),P(x1-ins,y1,z0+ins),P(x1-ins,y1,z1-ins*1.6),P(x0+ins,y1,z1-ins*1.6)],null,INSET)
    }
    if(B.knob&&t>120){g.globalAlpha=clamp((t-120)/280)*(1-clamp(out*1.6));knob(out*out*4)}
    g.globalAlpha=1
  }
  function tick(now){
    frame=0;
    if(!visible||document.hidden||$('#detail').open)return;
    // Replaying the intro re-assembles the current board behind the aperture.
    if(previousIntro!==introSeen){introSeen=previousIntro;leaving=null;load(bi,now)}
    draw(now);kick()
  }
  function kick(){if(!frame)frame=requestAnimationFrame(tick)}

  const local=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  canvas.addEventListener('pointermove',e=>{mouse=local(e)});
  canvas.addEventListener('pointerleave',()=>{mouse=null});
  canvas.addEventListener('pointercancel',()=>{mouse=null});
  canvas.addEventListener('click',e=>{if(keyAt(local(e))>=0)next()});
  canvas.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();next()}
  });
  canvas.addEventListener('wheel',e=>{
    if(!mouse||!knobAt(mouse))return;
    e.preventDefault();sfx.tick();knobTarget+=Math.sign(e.deltaY)*.35
  },{passive:false});
  // While the pointer rests on the board, typing on a real keyboard presses the matching keys.
  addEventListener('keydown',e=>{if(mouse||document.activeElement===canvas){down.add(e.code);if(!e.repeat&&!$('#detail').open&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!(document.activeElement===canvas&&(e.key==='Enter'||e.key===' ')))sfx.key()}});
  addEventListener('keyup',e=>down.delete(e.code));
  addEventListener('blur',()=>down.clear());

  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;kick()}).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange',()=>{last=0;kick()});
  $('#detail').addEventListener('close',()=>{last=0;kick()});
  motion.addEventListener('change',kick);
  load(0,performance.now());
  resize()
}
