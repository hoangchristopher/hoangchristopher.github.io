'use strict';
// Interaction sounds, synthesised with Web Audio: no files. On by default; the choice is saved.
// Browsers allow audio only after a gesture, so the context is made on the first press or key.
const sfx=(()=>{
  const KEY='v2-sound',Ctx=window.AudioContext||window.webkitAudioContext;
  // Each play is its own one-shot voice, so quick repeats overlap; a 25 ms floor only stops machine-gun bursts.
  const GAP=25,MAX_VOICES=10;
  // Per-play variation: pitch ±4% (±1% for the musical blips and chime, to stay in tune), volume 85–100%.
  const DRIFT={blip:.01,chime:.01},PITCH=.04;
  let on=true;try{on=localStorage.getItem(KEY)!=='off'}catch{}
  let ctx=null,out=null,noiseBuffer=null,voices=0,loud=-1e9,overlay=-1e9,pitch=1,level=1;
  const last={};
  function unlock(){
    if(!Ctx)return;
    if(!ctx){
      try{if(typeof navigator!=='undefined'&&navigator.audioSession)navigator.audioSession.type='ambient'}catch{}
      try{
        ctx=new Ctx();out=ctx.createGain();out.gain.value=.55;
        const soft=ctx.createBiquadFilter();soft.type='lowpass';soft.frequency.value=7000;
        out.connect(soft).connect(ctx.destination);
        const n=Math.round(ctx.sampleRate*.5);noiseBuffer=ctx.createBuffer(1,n,ctx.sampleRate);
        const d=noiseBuffer.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1
      }catch{ctx=null;return}
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }
  // Capture phase, so the gesture's own sound (a cloth grab, a tap) already has a context.
  for(const type of ['pointerdown','keydown','touchend'])addEventListener(type,unlock,{capture:true,passive:true});
  // One enveloped oscillator: fast attack, exponential decay, optional glide to f2.
  function tone(t,f,dur,vol,type='sine',f2=0){
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f*pitch,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2*pitch,t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol*level,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(out);o.start(t);o.stop(t+dur+.03)
  }
  // A burst of filtered noise, its filter swept from f to f2.
  function noise(t,dur,vol,filter,f,f2=0,q=1){
    const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();
    s.buffer=noiseBuffer;b.type=filter;b.Q.value=q;b.frequency.setValueAtTime(f*pitch,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2*pitch,t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol*level,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(b).connect(g).connect(out);s.start(t);s.stop(t+dur+.03)
  }
  const TICK=t=>tone(t,3100,.02,.018,'triangle');
  const PING=t=>{tone(t,2093,.09,.02);tone(t,4186,.03,.006,'triangle')};
  // Each sound: [length in seconds, how to play it at time t].
  const SOUNDS={
    tap:[.06,t=>{tone(t,1150,.05,.035);tone(t,2300,.014,.012,'triangle')}],
    tick:[.03,TICK],
    // The overlay opens with the tick and closes with the ping (Christopher's pick after listening).
    open:[.03,TICK],
    close:[.1,PING],
    thock:[.16,t=>{noise(t,.05,.08,'lowpass',1800);tone(t,150,.13,.09,'sine',85)}],
    key:[.06,t=>{const r=.9+Math.random()*.2;noise(t,.03,.04,'bandpass',2600*r,0,2);tone(t,420*r,.04,.02,'triangle')}],
    whump:[.36,(t,s=.5)=>{s=Math.min(1,Math.max(0,+s||0));tone(t,110-30*s,.25+.1*s,.05+.06*s,'sine',55);noise(t,.2,.02+.03*s,'lowpass',420)}],
    shimmer:[1,t=>{noise(t,.45,.02,'bandpass',5200,1760,3);tone(t+.32,1760,.6,.02);tone(t+.38,2637,.45,.007)}],
    ping:[.1,PING],
    chime:[.85,t=>{tone(t,1047,.6,.03);tone(t+.09,1568,.7,.025)}],
    lock:[.16,t=>{tone(t,1800,.02,.015,'square');tone(t+.012,180,.14,.07,'sine',90)}],
    blip:[.5,(t,i=0)=>{
      const notes=[784,988,1175];i=notes[i]?i:0;tone(t,notes[i],.08,.022);
      if(i===2)for(const f of notes)tone(t+.07,f,.4,.012)
    }]
  };
  function play(name,arg){
    if(!on||!ctx||document.hidden)return false;
    if(name==='blip')arg=[0,1,2].includes(arg|0)?arg|0:0;
    const now=performance.now(),id=name==='blip'?'blip'+arg:name;
    if(now-(last[id]??-1e9)<GAP)return false;
    // One action, one sound: a tap right after any other sound, or a tick right after the overlay opens or closes, is dropped.
    if(name==='tap'&&now-loud<60||name==='tick'&&now-overlay<60)return false;
    if(voices>=MAX_VOICES)return false;
    last[id]=now;if(name!=='tap')loud=now;if(name==='open'||name==='close')overlay=now;
    const [length,fn]=SOUNDS[name];
    voices++;setTimeout(()=>voices--,length*1000+40);
    const drift=DRIFT[name]??PITCH,p=1+(Math.random()*2-1)*drift,v=.85+Math.random()*.15;
    const go=()=>{pitch=p;level=v;try{fn(ctx.currentTime+.005,arg)}catch{}pitch=level=1};
    if(ctx.state==='running')go();else ctx.resume().then(go,()=>{});
    if(Array.isArray(window.__sfxLog))window.__sfxLog.push(id);
    return true
  }
  const api={
    get on(){return on},
    toggle(){
      on=!on;try{localStorage.setItem(KEY,on?'on':'off')}catch{}
      if(on)play('tap');return on
    }
  };
  for(const name of Object.keys(SOUNDS))api[name]=arg=>play(name,arg);
  return api
})();
