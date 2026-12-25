import fs from 'node:fs'
import assert from 'node:assert/strict'
const src=fs.readFileSync(new URL('../../public/portfolio-v3/keyboards.js',import.meta.url),'utf8')
const boards=new Function(`${src}\nreturn keyboardLayouts();`)()

// Newest first, with the dates and names shown in the caption.
assert.deepEqual(boards.map(b=>[b.name,b.when]),[
 ['YUNZII AL68','2024 – Present'],
 ['Royal Kludge RK68 (RK855)','2023 – 2025'],
 ['KBDfans KBD67 Lite','2020 – 2024'],
 ['KBDfans KBD75 V2','2020 – 2024'],
 ['KBDfans DZ60RGB ANSI','2019 – 2020'],
 ['Razer BlackWidow Chroma V2','2019 – 2020'],
 ['Corsair Strafe','2018 – 2019'],
])
const keys=b=>b.keys.filter(k=>!k.strip)
assert.deepEqual(boards.map(b=>keys(b).length),[66,68,68,84,61,109,106])

for(const b of boards){
 // The top three rows of the main block end on the same edge.
 const edge=code=>{const k=b.keys.find(k=>k.code===code);assert.ok(k,`${b.name} has ${code}`);return k.x+k.w}
 const right=['Backspace','Backslash','Enter'].map(edge)
 assert.ok(right.every(x=>Math.abs(x-right[0])<1e-9),`${b.name} main block edges ${right}`)
 // No two keys overlap.
 const all=b.keys
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
  const p=all[i],q=all[j]
  const overlap=p.x<q.x+q.w-1e-9&&q.x<p.x+p.w-1e-9&&p.z<q.z+q.d-1e-9&&q.z<p.z+p.d-1e-9
  assert.ok(!overlap,`${b.name}: ${p.code} overlaps ${q.code}`)
 }
 // Everything sits inside the board's footprint.
 for(const k of all)assert.ok(k.x>=0&&k.z>=0&&k.x+k.w<=b.bw+1e-9&&k.z+k.d<=b.bd+1e-9,`${b.name}: ${k.code} inside`)
 // Compact boards are 16 units wide, with the AL68's dial in the top-right corner.
}
for(const b of boards.slice(0,5))assert.ok(b.bw===16||b.bw===15,`${b.name} width ${b.bw}`)
const al68=boards[0]
assert.ok(al68.knob&&al68.strip,'AL68 has its dial and light strip')
assert.ok(boards.slice(1).every(b=>!b.knob&&!b.strip),'only the AL68 has a dial and strip')
console.log('keyboards:',boards.map(b=>`${b.name} ${keys(b).length}`).join(', '))
