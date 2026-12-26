import fs from 'node:fs'
import assert from 'node:assert/strict'
// Runs sound.js against a fake Web Audio context, fake storage and a hand-driven clock.
const src=fs.readFileSync(new URL('../../public/portfolio-v3/sound.js',import.meta.url),'utf8')
const NAMES=['tap','open','close','tick','thock','key','whump','shimmer','ping','chime','lock','blip']

function harness({audio=true,stored=null,storageThrows=false}={}){
 let now=0,timers=[],made=0,started=0
 const listeners={}
 const store={v:stored}
 const localStorage={getItem(k){if(storageThrows)throw new Error('no');return k==='v2-sound'?store.v:null},setItem(k,v){if(storageThrows)throw new Error('no');store.v=v}}
 // Params record what they are set to, so tests can read each voice's pitch and peak volume.
 const param=()=>({value:0,set:[],ramp:[],setValueAtTime(v){this.set.push(v)},linearRampToValueAtTime(){},exponentialRampToValueAtTime(v){this.ramp.push(v)},setTargetAtTime(){}})
 const oscs=[],gains=[]
 const node=()=>({connect(n){return n},disconnect(){},gain:param(),frequency:param(),Q:param(),detune:param(),type:'',buffer:null,start(){started++},stop(){}})
 let lastCtx=null
 class FakeContext{constructor(){made++;lastCtx=this;this.state='suspended';this.currentTime=0;this.destination=node();this.sampleRate=8000}
  resume(){this.state='running';return Promise.resolve()}
  createOscillator(){const n=node();oscs.push(n);return n} createGain(){const n=node();gains.push(n);return n} createBiquadFilter(){return node()} createBufferSource(){return node()}
  createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}}}
 const window={__sfxLog:[]}
 if(audio)window.AudioContext=FakeContext
 const document={hidden:false}
 const navigator={audioSession:{type:'auto'}}
 if(!audio)window.__noaudio=1
 const addEventListener=(t,f)=>{(listeners[t]??=[]).push(f)}
 const performance={now:()=>now}
 const setTimeout=(f,ms)=>{timers.push({f,at:now+ms})}
 const sfx=new Function('window','document','localStorage','addEventListener','performance','setTimeout','navigator',`${src}\nreturn sfx;`)(window,document,localStorage,addEventListener,performance,setTimeout,navigator)
 return {sfx,window,document,store,navigator,setState(v){lastCtx&&(lastCtx.state=v)},ctx:()=>lastCtx,
  gesture(t='pointerdown'){for(const f of listeners[t]||[])f({})},
  advance(ms){now+=ms;for(const t of timers)if(t.f&&t.at<=now){const f=t.f;t.f=null;f()}},
  made:()=>made,started:()=>started,oscs,gains}
}
const flush=()=>new Promise(r=>setImmediate(r))

// Silent before the first gesture; one context is made on it.
{
 const h=harness()
 assert.equal(h.sfx.on,true,'on by default')
 assert.equal(h.sfx.tap(),false,'silent before a gesture');assert.equal(h.made(),0)
 h.gesture();assert.equal(h.made(),1);h.gesture('keydown');assert.equal(h.made(),1,'one context')
}
// Every named sound schedules tones once unlocked.
for(const name of NAMES){
 const h=harness();h.gesture();await flush()
 const before=h.started()
 assert.equal(h.sfx[name](name==='blip'?2:.5),true,`${name} plays`)
 await flush()
 assert.ok(h.started()>before,`${name} starts at least one source`)
 assert.deepEqual(h.window.__sfxLog,[name==='blip'?'blip2':name])
}
// Off: silent, saved, and read back by a fresh page.
{
 const h=harness();h.gesture()
 assert.equal(h.sfx.toggle(),false);assert.equal(h.store.v,'off');assert.equal(h.sfx.tick(),false)
 const again=harness({stored:'off'});again.gesture();assert.equal(again.sfx.on,false);assert.equal(again.sfx.tap(),false)
 assert.equal(again.sfx.toggle(),true);assert.equal(again.store.v,'on')
 assert.deepEqual(again.window.__sfxLog,['tap'],'turning on plays one tap')
}
// Unreadable storage means on, and toggling does not throw.
{
 const h=harness({storageThrows:true});assert.equal(h.sfx.on,true);h.gesture();assert.equal(h.sfx.toggle(),false)
}
// Minimum gaps.
{
 const h=harness();h.gesture()
 // Every sound shares one 25 ms floor, so quick repeats overlap instead of being dropped.
 assert.equal(h.sfx.tick(),true);h.advance(20);assert.equal(h.sfx.tick(),false,'tick inside 25 ms');h.advance(5);assert.equal(h.sfx.tick(),true,'tick 25 ms later overlaps the first')
 h.advance(500);assert.equal(h.sfx.open(),true);h.advance(20);assert.equal(h.sfx.open(),false,'open inside 25 ms');h.advance(10);assert.equal(h.sfx.open(),true)
 h.advance(500);assert.equal(h.sfx.ping(),true);h.advance(30);assert.equal(h.sfx.ping(),true,'pings 30 ms apart both play')
}
// A tick right after the overlay opens or closes is dropped (focus moving back to the opener is not a new action).
{
 const h=harness();h.gesture()
 assert.equal(h.sfx.close(),true);h.advance(10);assert.equal(h.sfx.tick(),false);h.advance(100);assert.equal(h.sfx.tick(),true)
 h.advance(500);assert.equal(h.sfx.ping(),true);h.advance(10);assert.equal(h.sfx.tick(),true,'only open/close silence a tick')
}
// A tap right after an overlay sound is dropped (the same click already made a sound).
{
 const h=harness();h.gesture()
 assert.equal(h.sfx.close(),true);h.advance(10);assert.equal(h.sfx.tap(),false);h.advance(100);assert.equal(h.sfx.tap(),true)
}
// A tap right after any other sound is dropped.
{
 const h=harness();h.gesture()
 assert.equal(h.sfx.lock(),true);h.advance(10);assert.equal(h.sfx.tap(),false,'tap after lock');h.advance(100);assert.equal(h.sfx.tap(),true)
}
// The three blips keep separate gaps; a bad index is blip0.
{
 const h=harness();h.gesture()
 assert.equal(h.sfx.blip(0),true);h.advance(70);assert.equal(h.sfx.blip(1),true);h.advance(70);assert.equal(h.sfx.blip(2),true)
 h.advance(500);assert.equal(h.sfx.blip(5),true)
 assert.deepEqual(h.window.__sfxLog,['blip0','blip1','blip2','blip0'])
 h.advance(10);assert.equal(h.sfx.blip(0),false,'blip0 repeats inside 25 ms')
}
// iOS: ambient audio session, and an interrupted context is resumed.
{
 const h=harness();h.gesture()
 assert.equal(h.navigator.audioSession.type,'ambient')
 h.setState('interrupted');h.gesture();assert.equal(h.ctx().state,'running','interrupted context resumed')
}
// At most ten voices; one frees when it ends.
{
 const h=harness();h.gesture()
 const order=['tap','tick','ping','thock','key','lock','whump','shimmer','blip','open']
 for(const n of order)assert.equal(h.sfx[n](),true,`${n} fits`)
 assert.equal(h.sfx.chime(),false,'eleventh voice dropped')
 h.advance(2000);assert.equal(h.sfx.chime(),true,'free again after the voices end')
}
// Hidden tab: silent.
{
 const h=harness();h.gesture();h.document.hidden=true;assert.equal(h.sfx.tap(),false)
}
// No Web Audio: every call is silent and nothing throws.
{
 const h=harness({audio:false});h.gesture()
 for(const name of NAMES)assert.equal(h.sfx[name](1),false)
 assert.equal(h.sfx.toggle(),false);assert.equal(h.sfx.toggle(),true)
}
// Every play varies a little: pitch by up to ±4% (±1% for the musical blips and chime), volume between 85% and 100%.
{
 const spread=(name,base,peak,cents)=>{
  const h=harness();h.gesture();const f=[],v=[]
  for(let i=0;i<60;i++){const o=h.oscs.length,g=h.gains.length;assert.equal(h.sfx[name](0),true);h.advance(2000)
   f.push(h.oscs[o].frequency.set[0]);v.push(h.gains[g].gain.ramp[0])}
  const lo=Math.min(...f)/base,hi=Math.max(...f)/base,vlo=Math.min(...v)/peak,vhi=Math.max(...v)/peak
  assert.ok(lo>=1-cents-1e-9&&hi<=1+cents+1e-9,`${name} pitch within ±${cents*100}%: ${lo.toFixed(3)}–${hi.toFixed(3)}`)
  assert.ok(hi-lo>cents*.6,`${name} pitch actually varies: ${lo.toFixed(3)}–${hi.toFixed(3)}`)
  assert.ok(vlo>=.85-1e-9&&vhi<=1+1e-9&&vhi-vlo>.05,`${name} volume 85–100% and varies: ${vlo.toFixed(3)}–${vhi.toFixed(3)}`)
 }
 spread('tick',3100,.018,.04)
 spread('ping',2093,.02,.04)
 spread('blip',784,.022,.01)
 spread('chime',1047,.03,.01)
}
console.log('sound: engine guards, setting and every named sound ok')
