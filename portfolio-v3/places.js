'use strict';
// Wireframe drawings for Home's featured job and school, in the same 600×400 space and style as projects.js
// (load after it): card (Visa) and campanile (UC Berkeley). They join ROW_ART, so projectArt
// draws them, breathes them at rest and plays them on hover, focus or a touch hold.

// A turned view: yaw about the vertical axis, a small fixed pitch, orthographic. World y points up.
function placeView(yaw,pitch,scale,cx,cy){
  const cY=Math.cos(yaw),sY=Math.sin(yaw),cP=Math.cos(pitch),sP=Math.sin(pitch);
  return ([x,y,z])=>{
    const X=x*cY+z*sY,Z=z*cY-x*sY;
    return [cx+X*scale,cy-(y*cP-Z*sP)*scale,y*sP+Z*cP]
  }
}
const PLACE_BLUE=a=>'rgba(97,157,255,'+a+')';

// Visa: a payment card turned in space. At rest it sways; turned on, it swings to face you, contactless
// waves ripple out from the reader mark and the card number lights up group by group.
function cardArt(){
  const W=150,H=94.5,R=11;
  // The card's outline as a rounded rectangle in its own plane (x right, y up).
  const outline=[];
  for(const [cx,cy,a0] of [[W-R,H-R,0],[-W+R,H-R,PI/2],[-W+R,-H+R,PI],[W-R,-H+R,PI*1.5]])
    for(let i=0;i<=6;i++){const a=a0+i/6*PI/2;outline.push([cx+Math.cos(a)*R,cy+Math.sin(a)*R])}
  return {
    paint(g,now,st){
      const h=st.hover,t=now/1000,b=st.breath;
      const yaw=(1-h)*(-.62+.16*b),pitch=.18+(1-h)*.22;
      const P=placeView(yaw,pitch,1.18,300,206-(1-h)*8*b);
      const at=(x,y,z=0)=>P([x,y,z]);
      // Thickness: a faint back face, then the front.
      artPoly(g,outline.map(([x,y])=>at(x,y,-5)),ART_W2,1);
      artPoly(g,outline.map(([x,y])=>at(x,y)),ART_W1,1.6);
      // The chip: a rounded square with its contact lines.
      const chip=[[-118,22],[-80,22],[-80,-6],[-118,-6]];
      artPoly(g,chip.map(([x,y])=>at(x,y)),ART_W1,1.3);
      artLine(g,at(-118,8),at(-80,8),ART_W2,1);artLine(g,at(-99,22),at(-99,-6),ART_W2,1);
      artLine(g,at(-108,22),at(-108,8),ART_W2,1);artLine(g,at(-90,8),at(-90,-6),ART_W2,1);
      // The contactless mark: four short arcs beside the chip.
      const waves=[0,1,2,3].map(i=>artArc(-60+i*7,8,6+i*6,-PI/3.2,PI/3.2,10));
      waves.forEach((arc,i)=>artPoly(g,arc.map(([x,y])=>at(x,y)),i<2?ART_W1:ART_W2,1.2,false));
      // Card number: four groups of four. Turned on, each group lights in turn.
      const lit=st.on?(st.rm?4:clamp((now-st.since)/900)*4):0;
      for(let k=0;k<4;k++){
        const on=k<lit;
        for(let j=0;j<4;j++){
          const x=-120+k*62+j*12;
          artLine(g,at(x,-38),at(x+7,-38),on?PLACE_BLUE(.95):ART_W1,on?2:1.6)
        }
      }
      // Holder name and expiry, as plain strokes.
      artLine(g,at(-120,-66),at(-40,-66),ART_W2,1.4);artLine(g,at(40,-66),at(76,-66),ART_W2,1.4);
      // A wordmark bar at the top right stands in for the brand.
      artLine(g,at(84,64),at(126,64),ART_W1,2.2);
      // Turned on: contactless rings ripple outward from the mark, in the card's plane.
      if(h>.02){
        g.globalAlpha=h;
        const n=st.rm?2:3;
        for(let i=0;i<n;i++){
          const f=st.rm?(i+1)/3:((t*.9+i/n)%1),r=34+f*120;
          g.globalAlpha=h*(st.rm?.6:1-f);
          artPoly(g,artArc(-40,8,r,-PI/4,PI/4,18).map(([x,y])=>at(x,y,0)),PLACE_BLUE(.95),1.4,false)
        }
        g.globalAlpha=1
      }
    }
  }
}

// UC Berkeley: Sather Tower, the Campanile, as a turning wireframe. At rest it sways slowly; turned on, it
// swings to face you, its clock hands spin round and land on 12:00 or 6:00 (at random), and rings spread
// from the belfry like the bells.
function campanileArt(){
  const S=30,FACES=[0,1,2,3];
  // Points on face k: u across the face (-1..1), y up, the face pushed out by d (default the shaft's half width).
  const onFace=(k,u,y,d=S)=>{const a=k*PI/2,nx=Math.sin(a),nz=Math.cos(a);return [nx*d+nz*u*d,y,nz*d-nx*u*d]};
  // Hands, in turns of the dial (0 is 12 o'clock), one pair per face. At rest they creep on; turned on,
  // they spin forward and ease to a stop: the minute hand at 12, the hour hand at 12 or 6.
  const LAND=2400,minute=FACES.map(k=>k),hour=FACES.map(k=>k/12);
  let last=null,seen=null,from=null,to=null;
  const spin=(now,st)=>{
    const dt=last==null?0:Math.min(.1,(now-last)/1000);last=now;
    if(st.on&&st.since!==seen){
      seen=st.since;const at=Math.random()<.5?0:.5;from={m:minute.slice(),h:hour.slice()};
      to={m:minute.map(m=>Math.ceil(m)+4),h:hour.map(h=>{const d=((at-h)%1+1)%1;return h+d+(d<.25?1:0)})}
    }
    if(st.on&&to){
      const f=st.rm?1:1-Math.pow(1-clamp((now-st.since)/LAND),3);
      for(const k of FACES){minute[k]=from.m[k]+(to.m[k]-from.m[k])*f;hour[k]=from.h[k]+(to.h[k]-from.h[k])*f}
    }else if(!st.rm)for(const k of FACES){minute[k]+=dt*.08;hour[k]+=dt*.08/12}
  };
  return {
    paint(g,now,st){
      const h=st.hover,b=st.breath,t=now/1000;
      spin(now,st);
      const yaw=.55+(1-h)*(.34*(b-.5)),pitch=.16;
      const P=placeView(yaw,pitch,1.02,300,376);
      // A face toward the viewer draws bright; one turned away draws faint.
      const facing=k=>{const a=k*PI/2;return Math.cos(a)*Math.cos(yaw)-Math.sin(a)*Math.sin(yaw)};
      const line=(k,pts,w=1.2,bright)=>artPoly(g,pts.map(p=>P(p)),bright??(facing(k)>.05)?ART_W1:ART_W2,w,false);
      const ring=(y,d)=>FACES.map(k=>onFace(k,-1,y,d)).concat([onFace(0,-1,y,d)]);
      // Ground, plinth, shaft, the cornice under the belfry and over it.
      artPoly(g,ring(0,S+26).map(p=>P(p)),ART_W2,1,false);
      for(const [y,d] of [[0,S+6],[10,S+6],[10,S],[226,S],[232,S+5],[238,S+5],[238,S],[278,S],[282,S+4],[288,S+4]])
        artPoly(g,ring(y,d).map(p=>P(p)),ART_W2,1,false);
      for(const k of FACES){
        // The edges of the shaft and belfry, and the shaft's long grooves.
        line(k,[onFace(k,-1,10),onFace(k,-1,226)],1.4);
        for(const u of [-.45,0,.45])line(k,[onFace(k,u,24),onFace(k,u,190)],1);
        // The clock face, high on the shaft.
        const clock=artArc(0,206,13,0,TAU,24).map(([u,y])=>onFace(k,u/S,y,S+.5));
        line(k,clock,1.2);
        const m=minute[k],hr=hour[k];
        line(k,[onFace(k,0,206,S+.6),onFace(k,Math.sin(m*TAU)*11/S,206+Math.cos(m*TAU)*11,S+.6)],1.2);
        line(k,[onFace(k,0,206,S+.6),onFace(k,Math.sin(hr*TAU)*7/S,206+Math.cos(hr*TAU)*7,S+.6)],1.4);
        // The belfry: two tall arched openings on each face.
        line(k,[onFace(k,-1,238),onFace(k,-1,278)],1.4);
        for(const c of [-.45,.45]){
          const arch=[[c-.3,244],[c-.3,264]].concat(artArc(c,264,.3,PI,0,8).map(([u,y])=>[u,264+(y-264)*S*.8])).concat([[c+.3,244]]);
          line(k,arch.map(([u,y])=>onFace(k,u,y)),1.1)
        }
      }
      // The spire: a pyramid to the lantern and its point.
      const top=[0,342,0];
      for(const k of FACES)line(k,[onFace(k,-1,288),top],1.3,facing(k)>-.5?ART_W1:ART_W2);
      artLine(g,P(top),P([0,358,0]),ART_W1,1.3);
      // Turned on: the bells ring out as rings spreading from the belfry.
      if(h>.02){
        const n=st.rm?2:3;
        for(let i=0;i<n;i++){
          const f=st.rm?(i+1)/3:((t*.7+i/n)%1),r=S+8+f*110;
          g.globalAlpha=h*(st.rm?.55:1-f);
          artPoly(g,artArc(0,0,r,0,TAU,36).map(([x,z])=>P([x,258,z])),PLACE_BLUE(.95),1.3);
          g.globalAlpha=1
        }
      }
    }
  }
}
Object.assign(ROW_ART,{card:cardArt,campanile:campanileArt});
