import fs from 'node:fs'
import assert from 'node:assert/strict'
// The Projects page's pure helpers: search matching and which mode the page opens in.
const src=fs.readFileSync(new URL('../../public/portfolio-v3/projects-view.js',import.meta.url),'utf8')
const {projectMatches,startView}=new Function(`${src}\nreturn {projectMatches,startView};`)()

const nerf={title:'Neural Radiance Fields',sub:'3D reconstruction · PyTorch',paragraphs:['A neural radiance field learns a whole 3D scene from ordinary photographs.','I calibrated my camera with ArUco tags.']}
// An empty or blank query matches everything.
assert.equal(projectMatches(nerf,''),true)
assert.equal(projectMatches(nerf,'   '),true)
// Title, subtitle and paragraphs all count; case is ignored.
assert.equal(projectMatches(nerf,'radiance'),true)
assert.equal(projectMatches(nerf,'PYTORCH'),true)
assert.equal(projectMatches(nerf,'aruco'),true)
// Every word must appear somewhere.
assert.equal(projectMatches(nerf,'camera pytorch'),true)
assert.equal(projectMatches(nerf,'camera spring'),false)
assert.equal(projectMatches(nerf,'cloth'),false)
// A project without paragraphs still matches on its title.
assert.equal(projectMatches({title:'PhotoGENic',sub:'Photography tools'},'photogenic'),true)

// The URL wins, then the saved choice, then row.
assert.equal(startView('',null),'row')
assert.equal(startView('','list'),'list')
assert.equal(startView('?view=row','list'),'row')
assert.equal(startView('?view=list',null),'list')
assert.equal(startView('?select=nerf&view=list','row'),'list')
// Anything unknown is ignored.
assert.equal(startView('?view=grid','junk'),'row')
assert.equal(startView('?view=grid','list'),'list')
console.log('projects-view: search and starting mode ok')
