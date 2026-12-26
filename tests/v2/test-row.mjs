import fs from 'node:fs'
import assert from 'node:assert/strict'
// The row's maths: centre-stage size and fade, the nearest item, and the endless loop's wrap.
const src=fs.readFileSync(new URL('../../public/portfolio-v3/row.js',import.meta.url),'utf8')
const {stageLook,nearestIndex,wrapLoop,rulerTicks,RULER_STEP,RULER_MINOR}=new Function(`${src}\nreturn {stageLook,nearestIndex,wrapLoop,rulerTicks,RULER_STEP,RULER_MINOR};`)()
const near=(a,b)=>Math.abs(a-b)<1e-9
const look=(d,s,o)=>{const r=stageLook(d);assert.ok(near(r.scale,s)&&near(r.opacity,o),`stageLook(${d}) = ${r.scale}/${r.opacity}, want ${s}/${o}`)}
look(0,1,1)
look(.3,1,1)
look(.5,.825,.8)
look(.7,.65,.6)
look(1,.65,.6)
look(1.2,.65,.6)
look(1.5,.55,.45)
look(1.8,.45,.3)
look(2,.45,.3)
// Eased, not linear: a quarter of the way into the change it has moved less than a quarter.
assert.ok(stageLook(.4).scale>1-.35/4,'eased curve')
look(3,.45,.3)
look(-1,.65,.6)
look(-7,.45,.3)

assert.equal(nearestIndex([100,300,500],290),1)
assert.equal(nearestIndex([100,300,500],-50),0)
assert.equal(nearestIndex([100,300,500],900),2)
assert.equal(nearestIndex([100,300],200),0,'first wins a tie')

assert.equal(wrapLoop(250,100,200),250)
assert.equal(wrapLoop(300,100,200),100)
assert.equal(wrapLoop(310,100,200),110)
assert.equal(wrapLoop(90,100,200),290)
assert.equal(wrapLoop(-450,100,200),150)
assert.equal(wrapLoop(310,100,0),310,'no period: unchanged')
// Ruler: a long tick per project, four short ones evenly between neighbours.
const ticks=rulerTicks([0,100,200])
assert.equal(ticks.length,3+2*4)
assert.deepEqual(ticks.filter(t=>t.major).map(t=>t.x),[0,100,200])
assert.deepEqual(ticks.filter(t=>!t.major&&t.x<100).map(t=>t.x),[20,40,60,80])
assert.equal(RULER_STEP*(RULER_MINOR+1),50,'a project every 50px on the ruler, a tick every 10px')
console.log('row: stage look, nearest, wrap and ruler ticks ok')
