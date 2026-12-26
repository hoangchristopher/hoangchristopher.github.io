import fs from 'node:fs'
import assert from 'node:assert/strict'
// The row's maths: centre-stage size and fade, the nearest item, and the endless loop's wrap.
const src=fs.readFileSync(new URL('../../public/portfolio-v3/row.js',import.meta.url),'utf8')
const {stageLook,nearestIndex,wrapLoop,convexHull,inHull,chaseHull,rulerTicks}=new Function(`${src}\nreturn {stageLook,nearestIndex,wrapLoop,convexHull,inHull,chaseHull,rulerTicks};`)()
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
// Hull: a square with a point inside keeps the four corners; inside, edge and outside tests.
const sq=convexHull([[0,0],[10,0],[10,10],[0,10],[5,5]])
assert.equal(sq.length,4)
assert.ok(inHull(sq,[5,5])&&inHull(sq,[0,5])&&!inHull(sq,[11,5])&&!inHull(sq,[5,-1]))
assert.ok(!inHull(convexHull([[0,0],[1,1]]),[0,0]),'fewer than three points hold nothing')
// Chase hull: mouse right of a centre box at x 100..200, y 0..100.
const box={left:100,right:200,top:0,bottom:100}
const right=chaseHull([400,50],box)
assert.ok(inHull(right,[300,50]),'the path to the centre is covered')
assert.ok(inHull(right,[150,50]),'the centre box is covered')
assert.ok(inHull(right,[425,50])&&!inHull(right,[440,50]),'PAD beyond the mouse, away from the centre')
assert.ok(inHull(right,[390,50])&&!inHull(right,[400,90]),'EDGE and PAD around the mouse, no more')
const left=chaseHull([-200,50],box)
assert.ok(inHull(left,[-225,50])&&!inHull(left,[-240,50]),'mirrored on the left')
// Ruler: a long tick per project, four short ones evenly between neighbours.
const ticks=rulerTicks([0,100,200])
assert.equal(ticks.length,3+2*4)
assert.deepEqual(ticks.filter(t=>t.major).map(t=>t.x),[0,100,200])
assert.deepEqual(ticks.filter(t=>!t.major&&t.x<100).map(t=>t.x),[20,40,60,80])
console.log('row: stage look, nearest, wrap, hulls and ruler ticks ok')
