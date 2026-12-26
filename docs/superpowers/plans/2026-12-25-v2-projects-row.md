# v2 Projects center-stage row Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The v2 Projects page opens on a looping, drifting center-stage row of all 8 projects, with a Row / List switch; list mode is today's list and preview plus search.

**Architecture:** Home's row scroller moves from `features.js` into a new `row.js` and gains an optional `stage` mode (size and fade by distance from the centre, `.focus` on the nearest). `bindFeatures` is generalised so the Projects page can build its own row from `items`. Two new drawings join `projects.js` in a separate `ROW_ART` map so the list preview and overlays keep their current content. Pure helpers for search and the starting mode live in a new `projects-view.js`.

**Tech Stack:** Astro 6 pages, plain deferred classic scripts in `public/portfolio-v3/` (shared top-level globals), Canvas 2D, node `assert` tests, puppeteer-core browser checks.

**Spec:** `docs/superpowers/specs/2026-12-25-v2-projects-row-design.md`

## Global Constraints

- Scope: `/v2/projects/` only. Home's row must look and behave exactly as today; every existing Home check must still pass.
- Deferred classic scripts share top-level globals: a top-level name defined in two files throws. Check with `grep -n "^function NAME\|^const NAME\|^let NAME" public/portfolio-v3/*.js` before adding one. Ignore Finder duplicates named `* 2.js` / `* 3.js`.
- Center stage: 0 slots → scale 1, opacity 1; 1 slot → scale .65, opacity .6; 2 or more slots → scale .45, opacity .3; linear between.
- Only the item nearest the centre shows its description (`line`).
- Row mode at 1280×720: no page scroll, footer visible.
- `localStorage` key `v2-projects-view`, values `row` / `list`, default `row`; `?view=row|list` overrides for that visit; switching uses `history.replaceState`.
- `?select=<id>`: row mode starts with that project centred; list mode highlights it as today.
- Search: case-insensitive over title, subtitle and paragraphs; empty result shows exactly `No projects match` and an empty preview; Escape clears; not saved, not in the URL. No filter chips.
- Sound: a `tick` when a row project gets `:focus-visible` focus; nothing on hover, drift or focus handover; the switch's sound is the site-wide button `tap` (do not call `sfx` for it — the delegated click handler in `site.js` already taps every button). Drawings make no sound in the row.
- The Filters and PhotoGENic overlays and list previews stay as they are.
- Never stage `.DS_Store`, `.astro/*`, `.superpowers/*` or any `* 2.*` / `* 3.*` file. Stage by explicit path; never `git add -A` or `git commit -a`.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Work on branch `v2-projects-row`. Never push.

## Rulings made while planning (spec interpretation)

- **The new drawings' "in focus".** The spec says the stack spreads further and the viewfinder flashes "when the item is in focus" (nearest the centre). `projectArt` gains a silent `focus(v)` that turns a drawing on without sound; in the stage row it is driven by the centre item. All six `projectArt` drawings in the row therefore animate as they pass the centre (diffusion denoises, NeRF casts rays, and so on); the Ray Tracer and cloth keep their hover behaviour. Cost if wrong: drop the `onFocus` → `focus()` wiring in Task 4 (one function).
- **Pause button.** The stage row keeps Home's small pause/resume button beside it (moving content must be pausable). Cost if wrong: remove one button.
- **Search with several words** matches projects containing every word. Cost if wrong: one line in `projectMatches`.

## How to run things

- Node tests: `for t in projects keyboards saddle sound row projects-view; do node tests/v2/test-$t.mjs || echo "$t FAIL"; done`
- Build: `pnpm build` (must exit 0).
- Preview: if nothing answers on port 4398, start `pnpm astro preview --port 4398` in the background and stop that process when the task is done. Re-run `pnpm build` before each browser check; preview serves `dist/`.
- Browser check: `node tests/v2/pages-check.mjs "$PWD/node_modules/.pnpm/puppeteer-core@24.40.0/node_modules/puppeteer-core" http://localhost:4398` — last line must be `ALL PASS`.

## File structure

- Create `public/portfolio-v3/projects-view.js` — `projectMatches(p, query)`, `startView(search, stored)`. Pure, no DOM.
- Create `public/portfolio-v3/row.js` — `stageLook`, `nearestIndex`, `wrapLoop`, `featureScroller(row, toggle, opts)` (moved from `features.js`).
- Modify `public/portfolio-v3/features.js` — delete `featureScroller`; generalise `bindFeatures(row, toggle, open, opts)`.
- Modify `public/portfolio-v3/home.js` — new `bindFeatures` call.
- Modify `public/portfolio-v3/studies.js` — extract `sobelMagnitude`.
- Modify `public/portfolio-v3/projects.js` — `stackArt`, `viewfinderArt`, `ROW_ART`, `focus(v)`.
- Modify `public/portfolio-v3/site.js` — `line` on each project.
- Modify `public/portfolio-v3/list.js` — build the stage row, switch, `?view`, `?select` in row mode, search.
- Modify `src/pages/v2/index.astro`, `src/pages/v2/projects/index.astro`, `src/layouts/V2Page.astro` (noscript list), `public/portfolio-v3/style.css`.
- Create `tests/v2/test-row.mjs`, `tests/v2/test-projects-view.mjs`; modify `tests/v2/test-projects.mjs`, `tests/v2/pages-check.mjs`.

---

### Task 1: Search and starting-mode helpers

**Files:**
- Create: `public/portfolio-v3/projects-view.js`
- Test: `tests/v2/test-projects-view.mjs`

**Interfaces:**
- Produces: `projectMatches(p, query) → boolean` where `p` is an `items[id]` object (`title`, `sub`, `paragraphs`); `startView(search, stored) → 'row' | 'list'` where `search` is `location.search` and `stored` is the raw `localStorage` value (or `null`).

- [ ] **Step 1: Write the failing test**

`tests/v2/test-projects-view.mjs`:

```js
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
```

- [ ] **Step 2: Run it and see it fail**

Run: `node tests/v2/test-projects-view.mjs`
Expected: FAIL — `ENOENT` (the file does not exist yet).

- [ ] **Step 3: Write the helpers**

`public/portfolio-v3/projects-view.js`:

```js
'use strict';
// Pure helpers for the Projects page (list.js uses them; tests/v2/test-projects-view.mjs runs them in node).

// Does a project match the search box? Every word must appear in its title, subtitle or paragraphs; case is ignored.
function projectMatches(p,query){
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if(!words.length)return true;
  const text=[p.title,p.sub,...(p.paragraphs||[])].join(' ').toLowerCase();
  return words.every(w=>text.includes(w))
}
// Which mode the page opens in: ?view= wins, then the saved choice, then row.
function startView(search,stored){
  const asked=new URLSearchParams(search).get('view');
  for(const v of [asked,stored])if(v==='row'||v==='list')return v;
  return 'row'
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `node tests/v2/test-projects-view.mjs`
Expected: `projects-view: search and starting mode ok`

- [ ] **Step 5: Commit**

```bash
git add public/portfolio-v3/projects-view.js tests/v2/test-projects-view.mjs
git commit -m "Add search and starting-mode helpers for the Projects page

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Move the row scroller into row.js and add stage mode

Home must behave exactly as before; stage mode is added but only used by Task 4.

**Files:**
- Create: `public/portfolio-v3/row.js`
- Modify: `public/portfolio-v3/features.js` (delete `featureScroller`, lines ~168–225; rewrite `bindFeatures`, lines ~226–268)
- Modify: `public/portfolio-v3/home.js` (the `bindFeatures(clothIcon,showProject);` line)
- Modify: `src/pages/v2/index.astro` (scripts list)
- Test: `tests/v2/test-row.mjs`

**Interfaces:**
- Produces:
  - `stageLook(d) → {scale, opacity}` (d in slots, either sign).
  - `nearestIndex(centres: number[], mid: number) → index` (first on a tie).
  - `wrapLoop(x, lo, period) → x` moved by whole periods into `[lo, lo+period)`; unchanged when `period <= 0`.
  - `featureScroller(row, toggle, {stage=false, onFocus=null}={}) → {centre(button)}`. In stage mode the item nearest the centre gets class `focus` and `onFocus(button)` is called each time that changes; each shown item gets CSS custom properties `--stage-scale` and `--stage-opacity`. `centre(button)` scrolls that item to the centre (deferred until the row has a width).
  - `bindFeatures(row, toggle, open, {cloth=null, stage=false, onFocus=null}={}) → {scroller, drawings: Map<button, projectArt handle>}`. Copies: one set appended; with `stage`, one set prepended as well. `cloth`: an existing `saddle` for the original cloth canvas (Home passes its icon); otherwise each cloth canvas gets `saddle(canvas,'icon')`.

- [ ] **Step 1: Write the failing test**

`tests/v2/test-row.mjs`:

```js
import fs from 'node:fs'
import assert from 'node:assert/strict'
// The row's maths: centre-stage size and fade, the nearest item, and the endless loop's wrap.
const src=fs.readFileSync(new URL('../../public/portfolio-v3/row.js',import.meta.url),'utf8')
const {stageLook,nearestIndex,wrapLoop}=new Function(`${src}\nreturn {stageLook,nearestIndex,wrapLoop};`)()
const near=(a,b)=>Math.abs(a-b)<1e-9
const look=(d,s,o)=>{const r=stageLook(d);assert.ok(near(r.scale,s)&&near(r.opacity,o),`stageLook(${d}) = ${r.scale}/${r.opacity}, want ${s}/${o}`)}
look(0,1,1)
look(.5,.825,.8)
look(1,.65,.6)
look(1.5,.55,.45)
look(2,.45,.3)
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
console.log('row: stage look, nearest and wrap ok')
```

- [ ] **Step 2: Run it and see it fail**

Run: `node tests/v2/test-row.mjs`
Expected: FAIL — `ENOENT`.

- [ ] **Step 3: Create `row.js`**

Move `featureScroller` out of `features.js` (delete it and its three-line comment there) and write `public/portfolio-v3/row.js`:

```js
'use strict';
// The sideways project row: Home's hero row and the Projects page's centre stage.
// Unless motion is reduced it drifts left forever: live copies sit beside the originals and the scroll
// position wraps by exactly one set's width, so the seam never shows. A mouse resting on a project,
// keyboard focus, a touch, or any hand scroll pauses it; it resumes HOLD ms later.
// With stage on, every project is sized and faded by its distance from the centre, the nearest one
// carries .focus, and onFocus(button) runs whenever that changes.

// Scale and opacity d slots from the centre: 1/1 at 0, .65/.6 at 1, .45/.3 from 2 on, linear between.
const STAGE_LOOK=[[1,1],[.65,.6],[.45,.3]];
function stageLook(d){
  d=Math.min(Math.abs(d),2);
  const i=Math.min(Math.floor(d),1),t=d-i,a=STAGE_LOOK[i],b=STAGE_LOOK[i+1];
  return {scale:a[0]+(b[0]-a[0])*t,opacity:a[1]+(b[1]-a[1])*t}
}
// Index of the centre closest to mid; the first one wins a tie.
function nearestIndex(centres,mid){
  let best=0;
  for(let i=1;i<centres.length;i++)if(Math.abs(centres[i]-mid)<Math.abs(centres[best]-mid))best=i;
  return best
}
// x moved by whole periods into [lo, lo+period); unchanged when there is no period.
function wrapLoop(x,lo,period){return period>0?lo+((x-lo)%period+period)%period:x}

function featureScroller(row,toggle,{stage=false,onFocus=null}={}){
  const SPEED=28,HOLD=4000;
  let pos=0,set=0,last=0,frame=0,paused=false,mouse=null,focused=false,touching=false,holdUntil=0,onScreen=false;
  let placed=false,pending=null,current=null;
  const fade=()=>{
    const max=row.scrollWidth-row.clientWidth;
    row.classList.toggle('more-left',row.scrollLeft>2);
    row.classList.toggle('more-right',row.scrollLeft<max-2)
  };
  const items=()=>[...row.querySelectorAll('.feature')];
  const originals=()=>[...row.querySelectorAll('.feature:not(.copy)')];
  // One set's width: from the first item to the item one set later. 0 while the copies are hidden (reduced motion).
  const period=()=>{const all=items(),b=all[originals().length];return b&&b.offsetParent?b.offsetLeft-all[0].offsetLeft:0};
  // Home wraps at the end of the first set. The stage keeps its centre inside the originals' set,
  // so a centred original (Tab focus, ?select) never wraps away.
  function wrap(x,P){
    if(!stage)return P>0&&x>=P?x-P:x;
    const o=originals()[0];if(!o||P<=0)return x;
    const slot=P/originals().length;
    return wrapLoop(x,o.offsetLeft+o.offsetWidth/2-slot/2-row.clientWidth/2,P)
  }
  function paintStage(){
    if(!stage)return;
    const shown=items().filter(b=>b.offsetParent);if(!shown.length)return;
    const slot=shown[1]?shown[1].offsetLeft-shown[0].offsetLeft:shown[0].offsetWidth;
    const mid=row.scrollLeft+row.clientWidth/2,centres=shown.map(b=>b.offsetLeft+b.offsetWidth/2);
    shown.forEach((b,i)=>{
      const {scale,opacity}=stageLook((centres[i]-mid)/slot);
      b.style.setProperty('--stage-scale',scale.toFixed(3));b.style.setProperty('--stage-opacity',opacity.toFixed(3))
    });
    const near=shown[nearestIndex(centres,mid)];
    if(near!==current){current?.classList.remove('focus');near.classList.add('focus');current=near;onFocus?.(near)}
  }
  function centre(b,behavior='instant'){
    if(!row.clientWidth){pending=b;return}
    const left=b.offsetLeft+b.offsetWidth/2-row.clientWidth/2;
    row.scrollTo({left,behavior});pos=set=behavior==='instant'?row.scrollLeft:left;paintStage()
  }
  const running=()=>!paused&&!motion.matches&&onScreen&&!document.hidden&&!$('#detail').open;
  // Only a mouse resting on a project pauses the row, not one in the gaps. Checked every frame, since the row slides under a still mouse.
  const onProject=()=>!!mouse&&items().some(b=>{const r=b.getBoundingClientRect();return mouse[0]>=r.left&&mouse[0]<=r.right&&mouse[1]>=r.top&&mouse[1]<=r.bottom});
  function tick(t){
    frame=0;if(!running()){last=0;return}
    const dt=last?Math.min(50,t-last):16;last=t;
    const P=period();
    // Anything else that moved the row (scrollbar, wheel, scrollIntoView) wins; wait before resuming.
    if(Math.abs(row.scrollLeft-set)>2)hold();
    if(t>=holdUntil&&!onProject()&&!focused&&!touching){
      pos=wrap(pos+SPEED*dt/1000,P);row.scrollLeft=pos;set=row.scrollLeft
    }else{
      // Someone is scrolling by hand: follow them, and keep the loop endless at the seam.
      const x=wrap(row.scrollLeft,P);if(x!==row.scrollLeft)row.scrollLeft=x;
      pos=set=row.scrollLeft
    }
    paintStage();
    frame=requestAnimationFrame(tick)
  }
  function kick(){if(!frame&&running())frame=requestAnimationFrame(tick)}
  const hold=()=>{holdUntil=performance.now()+HOLD;pos=row.scrollLeft};
  row.addEventListener('scroll',()=>{fade();paintStage()},{passive:true});
  // On the stage a vertical wheel moves the row sideways instead of the page.
  if(stage)row.addEventListener('wheel',e=>{
    const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(!d)return;
    e.preventDefault();row.scrollLeft+=d*(e.deltaMode===1?16:e.deltaMode===2?row.clientWidth:1);hold()
  },{passive:false});
  else row.addEventListener('wheel',hold,{passive:true});
  for(const type of ['pointerenter','pointermove'])row.addEventListener(type,e=>{if(e.pointerType==='mouse')mouse=[e.clientX,e.clientY]});
  row.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){mouse=null;pos=row.scrollLeft}});
  row.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')touching=true;hold()});
  for(const type of ['pointerup','pointercancel'])row.addEventListener(type,()=>{touching=false;hold()});
  row.addEventListener('focusout',e=>{if(!row.contains(e.relatedTarget)){focused=false;pos=row.scrollLeft}});
  row.addEventListener('focusin',e=>{
    focused=true;
    const b=e.target.closest('.feature');if(!b)return;
    const behavior=motion.matches?'instant':'smooth';
    // The stage brings a focused project to the centre; Home keeps it clear of the faded edges.
    if(stage){centre(b,behavior);return}
    const r=b.getBoundingClientRect(),p=row.getBoundingClientRect(),pad=56;
    if(r.right>p.right-pad)row.scrollBy({left:r.right-p.right+pad,behavior});
    else if(r.left<p.left+pad)row.scrollBy({left:r.left-p.left-pad,behavior})
  });
  toggle.addEventListener('click',()=>{
    paused=!paused;pos=row.scrollLeft;
    const label=(paused?'Resume':'Pause')+' project scroller';
    toggle.setAttribute('aria-label',label);toggle.title=label;toggle.classList.toggle('paused',paused);kick()
  });
  new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;kick()}).observe(row);
  new ResizeObserver(()=>{
    fade();
    // The stage opens with a project centred: the one asked for, or the first.
    if(stage&&row.clientWidth&&(!placed||pending)){placed=true;const b=pending||originals()[0];pending=null;if(b)centre(b)}
    paintStage()
  }).observe(row);fade();
  document.addEventListener('visibilitychange',()=>{last=0;kick()});
  motion.addEventListener('change',()=>{last=0;kick()});
  $('#detail').addEventListener('close',()=>{last=0;kick()});
  return {centre:b=>{placed=true;centre(b)}}
}
```

Note for the implementer: in stage mode `offsetLeft` must be measured from the row itself, which needs `position:relative` on the row (Task 4 adds it in CSS). Home's maths only uses differences of `offsetLeft`, so it is unaffected.

- [ ] **Step 4: Generalise `bindFeatures` in `features.js`**

Replace the whole `bindFeatures` function with:

```js
// Wires a project row: live copies for the loop (one set after the originals; on the stage, one before
// and one after), each drawing, click-to-open (a drag is not a click) and the scroller.
// cloth: the saddle already drawing the original cloth canvas (Home's icon); otherwise each gets its own.
function bindFeatures(row,toggle,open,{cloth=null,stage=false,onFocus=null}={}){
  const originals=[...row.children];
  // The loop's other sets: live copies that open their project but stay out of Tab order and screen readers.
  const copies=()=>originals.map(b=>{
    const copy=b.cloneNode(true);copy.classList.add('copy');
    copy.setAttribute('aria-hidden','true');copy.tabIndex=-1;copy.removeAttribute('aria-description');
    copy.querySelector('canvas').removeAttribute('id');return copy
  });
  if(stage)row.prepend(...copies());
  row.append(...copies());
  const buttons=[...row.querySelectorAll('.feature')],drawings=new Map();
  for(const button of buttons){
    const kind=button.dataset.project,canvas=button.querySelector('canvas'),copy=button.classList.contains('copy');
    if(kind==='ray')wireSpheres(canvas,button);
    else if(kind==='cloth'){
      const sheet=(!copy&&cloth)||saddle(canvas,'icon');
      button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')sheet.impulse(.24)});
      button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))sheet.impulse(.35)});
      button.addEventListener('keydown',e=>{
        if(e.key.startsWith('Arrow')&&!e.repeat){e.preventDefault();sheet.impulse(.7);sfx.whump(.7)}
      })
    }else drawings.set(button,projectArt(kind,canvas,button,'icon'))
  }
  const scroller=featureScroller(row,toggle,{stage,onFocus});
  for(const button of buttons){
    let origin=null,moved=false;
    button.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      moved=false;origin={x:e.clientX,y:e.clientY,time:e.timeStamp}
    });
    function measure(e){
      if(origin&&e.isPrimary&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>5)moved=true
    }
    button.addEventListener('pointermove',measure);
    button.addEventListener('pointerup',e=>{
      measure(e);
      if(origin&&e.timeStamp-origin.time>480)moved=true;
      origin=null
    });
    button.addEventListener('pointercancel',()=>{origin=null;moved=true});
    button.addEventListener('click',e=>{
      if(e.detail&&moved){e.preventDefault();return}
      open(button.dataset.project)
    })
  }
  return {scroller,drawings}
}
```

- [ ] **Step 5: Update Home**

In `public/portfolio-v3/home.js` replace `bindFeatures(clothIcon,showProject);` with:

```js
bindFeatures($('.features'),$('.features-toggle'),showProject,{cloth:clothIcon});
```

In `src/pages/v2/index.astro` change the scripts list to load `row.js` before `features.js`:

```astro
  scripts={['surface.js','studies.js','projects.js','keyboards.js','row.js','features.js']} page={['home.js']}>
```

- [ ] **Step 6: Run the tests and the Home checks**

Run: `node tests/v2/test-row.mjs` → `row: stage look, nearest and wrap ok`
Run the node tests, `pnpm build` and `pages-check.mjs` (see "How to run things").
Expected: all node tests ok, build 0, `ALL PASS` (in particular every `home` check and "The project row pauses only when the mouse is on a project").

- [ ] **Step 7: Commit**

```bash
git add public/portfolio-v3/row.js public/portfolio-v3/features.js public/portfolio-v3/home.js src/pages/v2/index.astro tests/v2/test-row.mjs
git commit -m "Move the project row scroller into row.js and add a centre-stage mode

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: The Laplacian stack and viewfinder drawings

**Files:**
- Modify: `public/portfolio-v3/studies.js` (`edgesOfPhoto`, ~lines 86–119)
- Modify: `public/portfolio-v3/projects.js` (after `rgbArt`; `PROJECT_ART` line ~238; `projectArt` ~241–304; header comment lines 2–5)
- Test: `tests/v2/test-projects.mjs`

**Interfaces:**
- Consumes: the existing art API — `PROJECT_ART`-style factories return `{paint(g, now, st), enter?(st)}`; `st.on`, `st.hover` (eased 0..1), `st.breath` (0..1 idle wave, 0 while on or reduced), `st.rm` (reduced motion); drawing space 600×400; `artLine`, `artPoly`, `artArc`, `ART_W1`, `ART_W2`, `artLW`.
- Produces:
  - `sobelMagnitude(lum: Float32Array, w, h) → Float32Array` in `studies.js`.
  - `stackArt()`, `viewfinderArt()`, `const ROW_ART={filters:stackArt,photo:viewfinderArt}` in `projects.js`. `projectArt(kind, …)` accepts any key of `PROJECT_ART` or `ROW_ART`. `PROJECT_ART` keeps exactly its four keys (the list preview and overlays test `id in PROJECT_ART`).
  - The `projectArt` handle gains `focus(v)`: turns the drawing on (like hover) without enabling sound; `set(v)` still pins it on with sound.

- [ ] **Step 1: Write the failing tests**

In `tests/v2/test-projects.mjs`:

1. In the harness's `new Function` body, change `return {projectArt,PROJECT_ART,DIFFUSION_IMAGES};` to `return {projectArt,PROJECT_ART,ROW_ART,DIFFUSION_IMAGES};`.
2. Insert just before the line `// Sounds: a drawing sounds only when a click turns it on`:

```js
// The row's two extra drawings: Filters (Laplacian stack) and PhotoGENic (viewfinder). They stay out of
// PROJECT_ART so the list preview and the overlays keep their own content.
{
 const h=harness()
 assert.deepEqual(Object.keys(h.api.ROW_ART),['filters','photo'])
 assert.ok(!('filters' in h.api.PROJECT_ART)&&!('photo' in h.api.PROJECT_ART))
}
for(const reduced of [false,true])for(const kind of ['filters','photo']){
 const h=harness(reduced),c=h.makeCanvas(338,238),t=h.trigger()
 const art=h.api.projectArt(kind,c,t,'icon');h.start();h.advance(200)
 assert.ok(c.calls.stroke>0,`${kind} draws at rest`)
 t.fire('pointerenter',{pointerType:'mouse'});assert.equal(art.on,true);h.advance(2500)
 t.fire('pointerleave',{pointerType:'mouse'});assert.equal(art.on,false);h.advance(1500)
 // focus() (the stage's centre item) turns it on without sound; it goes off again with focus(false).
 art.focus(true);assert.equal(art.on,true);h.advance(1500);art.focus(false);assert.equal(art.on,false)
 assert.deepEqual(h.played,[],`${kind}: silent in the row`)
 if(reduced){h.advance(100);assert.equal(h.pending(),0,`${kind}: reduced motion settles`)}
 else{h.advance(12000);assert.ok(h.pending()>0,`${kind} keeps breathing at rest`)}
 art.destroy()
}
// focus() keeps every drawing silent, including the ones that sound when the overlay's button pins them.
for(const kind of kinds){
 const h=harness(),c=h.makeCanvas(338,238),art=h.api.projectArt(kind,c,h.trigger(),'icon');h.start()
 art.focus(true);h.advance(3000);art.focus(false);h.advance(500)
 assert.deepEqual(h.played,[],`${kind}: centre focus is silent`)
}
```

- [ ] **Step 2: Run it and see it fail**

Run: `node tests/v2/test-projects.mjs`
Expected: FAIL — `Object.keys` of `undefined` (`ROW_ART` is not defined; the `new Function` throws a ReferenceError).

- [ ] **Step 3: Extract the Sobel helper in `studies.js`**

Above `edgesOfPhoto` add:

```js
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
```

and in `edgesOfPhoto`'s `load()` replace

```js
    edges=new Float32Array(w*h);
    for(let i=0;i<w*h;i++){lum[i]=p[i*4]*.299+p[i*4+1]*.587+p[i*4+2]*.114}
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x;
      const a=lum[i-w-1],b=lum[i-w],c=lum[i-w+1],f=lum[i-1],g=lum[i+1],l=lum[i+w-1],m=lum[i+w],n=lum[i+w+1];
      edges[i]=Math.hypot(c+2*g+n-a-2*f-l,l+2*m+n-a-2*b-c);
    }
```

with

```js
    for(let i=0;i<w*h;i++){lum[i]=p[i*4]*.299+p[i*4+1]*.587+p[i*4+2]*.114}
    edges=sobelMagnitude(lum,w,h);
```

- [ ] **Step 4: Add the two drawings to `projects.js`**

Update the header comment's first line to `// Live wireframe art for the project row and overlays: diffusion, nerf, stitching and rgb (PROJECT_ART),`
and add a second line `// plus filters and photo (ROW_ART, row only).`

After `rgbArt` (before `const PROJECT_ART`) add:

```js
// Filters & Frequencies: the garden photograph split into a Laplacian-style stack — blurred at the back,
// its outlines in the middle, the finest edges in blue at the front. The layers fan apart and close;
// turned on, they spread further. Until the photo loads (and in node tests) only the frames draw.
const STACK_W=240,STACK_H=160;
function stackLayers(photo){
  const W=STACK_W*2,H=STACK_H*2,make=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
  const cover=(ctx,filter)=>{
    const s=Math.max(W/photo.naturalWidth,H/photo.naturalHeight);ctx.filter=filter;
    ctx.drawImage(photo,(W-photo.naturalWidth*s)/2,(H-photo.naturalHeight*s)/2,photo.naturalWidth*s,photo.naturalHeight*s);ctx.filter='none'
  };
  const back=make();cover(back.getContext('2d'),'grayscale(1) blur(5px) brightness(.8)');
  const src=make(),sctx=src.getContext('2d',{willReadFrequently:true});cover(sctx,'none');
  const p=sctx.getImageData(0,0,W,H).data,lum=new Float32Array(W*H);
  for(let i=0;i<W*H;i++)lum[i]=p[i*4]*.299+p[i*4+1]*.587+p[i*4+2]*.114;
  const edges=sobelMagnitude(lum,W,H);
  // Outlines: every clear edge in soft white. Fine detail: only the strongest, in the site's blue.
  const paint=(lo,span,[r,g,b],peak)=>{
    const c=make(),ctx=c.getContext('2d'),out=ctx.createImageData(W,H);
    for(let i=0;i<W*H;i++){const a=clamp((edges[i]-lo)/span)*peak;const k=i*4;out.data[k]=r;out.data[k+1]=g;out.data[k+2]=b;out.data[k+3]=a*255}
    ctx.putImageData(out,0,0);return c
  };
  return [back,paint(50,110,[238,240,245],.75),paint(150,140,[97,157,255],1)]
}
function stackArt(){
  let layers=null;
  if(typeof Image!=='undefined'){
    const photo=new Image();
    photo.onload=()=>{try{layers=stackLayers(photo)}catch{layers=null}};
    photo.src='/portfolio-v3/frames/branches.webp'
  }
  const frames=[ART_W2,ART_W2,'rgba(97,157,255,.95)'];
  return {
    paint(g,now,st){
      // Resting spread breathes between .35 and .6; turned on it opens to 1.
      const spread=.35+.25*st.breath+.4*st.hover;
      for(let i=0;i<3;i++){
        const x=300-STACK_W/2+(i-1)*70*spread,y=200-STACK_H/2-(i-1)*44*spread;
        if(layers){g.globalAlpha=i?1:.7;g.drawImage(layers[i],x,y,STACK_W,STACK_H);g.globalAlpha=1}
        artPoly(g,[[x,y],[x+STACK_W,y],[x+STACK_W,y+STACK_H],[x,y+STACK_H]],frames[i],i===2?1.6:1.2)
      }
    }
  }
}
// PhotoGENic: a viewfinder framing a portrait. Focus brackets hunt around the face and lock onto it as the
// drawing turns on, the portrait sharpening as they do; each time it turns on, the frame flashes once.
function viewfinderArt(){
  let flash=0;
  const BLUE='rgba(97,157,255,.95)';
  function portrait(g,dx,stroke){
    g.strokeStyle=stroke;g.lineWidth=1.5*artLW;g.beginPath();
    g.arc(300+dx,168,44,0,TAU);
    g.moveTo(208+dx,330);g.bezierCurveTo(214+dx,262,250+dx,236,300+dx,236);g.bezierCurveTo(350+dx,236,386+dx,262,392+dx,330);
    g.stroke()
  }
  return {
    enter(st){if(!st.rm)flash=1},
    paint(g,now,st){
      const h=st.hover,hunt=st.rm?0:1-h,t=now/1000;
      // Viewfinder corners and a faint scene: a horizon and a window behind the sitter.
      for(const [x,y] of [[120,62],[480,62],[120,338],[480,338]]){
        const sx=x<300?1:-1,sy=y<200?1:-1;
        artPoly(g,[[x+sx*36,y],[x,y],[x,y+sy*36]],ART_W1,1.6,false)
      }
      artLine(g,[132,300],[468,300],ART_W2,1);
      artPoly(g,[[392,104],[452,104],[452,196],[392,196]],ART_W2,1);
      // Out of focus the portrait doubles; in focus the copies meet in one crisp line.
      const off=6*hunt;
      if(off>.2){g.globalAlpha=.45;portrait(g,-off,ART_W2);portrait(g,off,ART_W2);g.globalAlpha=1}
      portrait(g,0,h>.5?ART_W1:ART_W2);
      // Brackets: wander and sit wide while hunting, close onto the face when on.
      const cx=300+hunt*26*Math.sin(t*1.3),cy=168+hunt*14*Math.sin(t*1.9+1),r=58+hunt*30,L=14;
      for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
        const x=cx+sx*r,y=cy+sy*r;
        artPoly(g,[[x-sx*L,y],[x,y],[x,y-sy*L]],BLUE,1.6,false)
      }
      if(flash>.02){
        g.globalAlpha=flash;artPoly(g,[[112,54],[488,54],[488,346],[112,346]],BLUE,3);g.globalAlpha=1;
        flash*=.88
      }else flash=0
    }
  }
}
```

Then:
- after `const PROJECT_ART=…;` add `const ROW_ART={filters:stackArt,photo:viewfinderArt};`
- in `projectArt`, change `const art=PROJECT_ART[kind](),` to `const art=(PROJECT_ART[kind]||ROW_ART[kind])(),`
- in `projectArt`'s state, add `centred=false` to the `let w=0,h=0,…,pinned=false` list
- in `update()`, change `const next=hovering||focused||held||pinned;` to `const next=hovering||focused||held||pinned||centred;`
- in `draw()`'s breathing offsets object, add the two new kinds: `({diffusion:0,nerf:1.6,stitching:3.2,rgb:4.8,filters:.8,photo:2.4})[kind]`
- in the returned handle, after `set(v){pinned=!!v;update()},` add:

```js
    // The stage's centre item: on like a hover, and just as silent.
    focus(v){centred=!!v;update()},
```

Check: `grep -n "^const STACK_W\|^function stackLayers\|^function stackArt\|^function viewfinderArt\|^const ROW_ART\|^function sobelMagnitude" public/portfolio-v3/*.js` shows each exactly once (ignore `* 2.js`/`* 3.js`).

- [ ] **Step 5: Run the tests**

Run: the node tests (see "How to run things"). Expected: all ok, including `test-projects.mjs`.
Run: `pnpm build` and `pages-check.mjs`. Expected: build 0, `ALL PASS` (the Filters overlay still draws its Sobel edges).

- [ ] **Step 6: Commit**

```bash
git add public/portfolio-v3/studies.js public/portfolio-v3/projects.js tests/v2/test-projects.mjs
git commit -m "Draw a Laplacian stack for Filters and a viewfinder for PhotoGENic

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Row mode and the Row / List switch on the Projects page

**Files:**
- Modify: `src/pages/v2/projects/index.astro`
- Modify: `src/layouts/V2Page.astro` (noscript hide list, line ~77)
- Modify: `public/portfolio-v3/site.js` (`line` field on the 8 projects)
- Modify: `public/portfolio-v3/list.js`
- Modify: `public/portfolio-v3/style.css`
- Test: `tests/v2/pages-check.mjs`

**Interfaces:**
- Consumes: `bindFeatures(row, toggle, open, {stage:true, onFocus})` → `{scroller:{centre}, drawings}` (Task 2); `projectArt` handle `.focus(v)` (Task 3); `startView(search, stored)` (Task 1); `items[id].line`.
- Produces: `document.body.dataset.view` is `'row'` or `'list'`; `.view-switch button[data-view]` with `aria-pressed`; `#stage .stage-row .feature` buttons (originals have no `.copy`), each with `.line`; `window.onItemList(id)` works in both modes.

- [ ] **Step 1: Write the failing browser checks**

In `tests/v2/pages-check.mjs`:

1. Existing list checks now need list mode. Change these `open("/v2/projects/…")` calls to add `?view=list`:
   - the block starting `const { page, errs } = await open("/v2/projects/");` before `projects: eight rows in order` → `open("/v2/projects/?view=list")`
   - in `// Sound: list ticks…` → `open("/v2/projects/?view=list")`
   - in the overlay-standardisation section, `const p2 = await open("/v2/projects/");` → `open("/v2/projects/?view=list")`
2. The cross-page check now lands in row mode. Replace the `home → All projects` record line and the `evaluate` above it with:

```js
  const r = await page.evaluate(() => ({ path: location.pathname, open: document.querySelector("#detail").open, view: document.body.dataset.view, focus: document.querySelector("#stage .feature.focus")?.dataset.project }));
  record("home → All projects: lands on /v2/projects/ with NeRF centred, overlay closed", r.path === "/v2/projects/" && !r.open && r.view === "row" && r.focus === "nerf", JSON.stringify(r));
```

3. Insert above `// @@MORE@@`:

```js
// Projects: row mode is the default and fits one desktop screen with the footer.
{
  const { page, errs } = await open("/v2/projects/", { width: 1280, height: 720 });
  const r = await page.evaluate(() => ({
    view: document.body.dataset.view,
    over: document.documentElement.scrollHeight - innerHeight,
    foot: document.querySelector(".site-foot").getBoundingClientRect().bottom <= innerHeight + 1,
    count: document.querySelectorAll("#stage .feature:not(.copy)").length,
    order: [...document.querySelectorAll("#stage .feature:not(.copy)")].map((b) => b.dataset.project).join(),
    listHidden: getComputedStyle(document.querySelector("#archive")).display === "none",
  }));
  record("projects row: default mode is row", r.view === "row", r.view);
  record("projects row@1280x720: no page scroll, footer visible", r.over <= 0 && r.foot, JSON.stringify(r));
  record("projects row: eight projects in order", r.order === "ray,cloth,diffusion,nerf,stitching,rgb,filters,photo", r.order);
  record("projects row: list hidden", r.listHidden);
  // The focused item is the one nearest the centre, full size, and only it shows its line.
  const f = await page.evaluate(() => {
    const row = document.querySelector("#stage .stage-row"), mid = row.getBoundingClientRect().left + row.clientWidth / 2;
    const shown = [...row.querySelectorAll(".feature")].filter((b) => b.offsetParent);
    const dist = (b) => { const q = b.getBoundingClientRect(); return Math.abs(q.left + q.width / 2 - mid); };
    const nearest = shown.reduce((a, b) => (dist(b) < dist(a) ? b : a));
    const focus = row.querySelectorAll(".feature.focus");
    const visibleLines = shown.filter((b) => +getComputedStyle(b.querySelector(".line")).opacity > 0.5);
    return { one: focus.length === 1, same: focus[0] === nearest, scale: +getComputedStyle(focus[0]).getPropertyValue("--stage-scale"), lines: visibleLines.length, text: focus[0].querySelector(".line").textContent };
  });
  await sleep(600);
  const lines = await page.evaluate(() => [...document.querySelectorAll("#stage .feature")].filter((b) => b.offsetParent && +getComputedStyle(b.querySelector(".line")).opacity > 0.5).length);
  record("projects row: the nearest item is in focus and nearly full size", f.one && f.same && f.scale > 0.8, JSON.stringify(f));
  record("projects row: only the focused item shows its line", lines === 1 && f.text.length > 10, lines + " " + f.text);
  // A wheel over the row moves the row, not the page.
  const before = await page.evaluate(() => [document.querySelector("#stage .stage-row").scrollLeft, scrollY]);
  const box = await page.$eval("#stage .stage-row", (e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  await page.mouse.move(box[0], box[1]); await page.mouse.wheel({ deltaY: 300 }); await sleep(300);
  const after = await page.evaluate(() => [document.querySelector("#stage .stage-row").scrollLeft, scrollY]);
  record("projects row: wheel moves the row sideways, not the page", Math.abs(after[0] - before[0]) > 100 && after[1] === before[1], JSON.stringify([before, after]));
  // Clicking a project opens its overlay.
  await page.evaluate(() => document.querySelector('#stage .feature[data-project="rgb"]:not(.copy)').click()); await sleep(300);
  record("projects row: a project opens its overlay", await page.$eval("#detail", (d) => d.open && /Russian Empire/.test(d.textContent)));
  record("projects row: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// The switch: changes mode in place, taps, remembers, and ?view / ?select work in both modes.
{
  const { page, errs } = await open("/v2/projects/");
  await page.mouse.click(5, 5); await clearLog(page);
  await page.click('.view-switch [data-view="list"]'); await sleep(200);
  const r = await page.evaluate(() => ({ view: document.body.dataset.view, pressed: document.querySelector('.view-switch [data-view="list"]').getAttribute("aria-pressed"), url: location.search, rows: getComputedStyle(document.querySelector("#archive")).display !== "none", stage: getComputedStyle(document.querySelector("#stage")).display === "none" }));
  record("switch: List shows the list and hides the row", r.view === "list" && r.pressed === "true" && r.rows && r.stage, JSON.stringify(r));
  record("switch: the URL follows the mode", r.url === "?view=list", r.url);
  record("switch: plays only a tap", (await log(page)).join() === "tap", (await log(page)).join());
  await page.goto(base + "/v2/projects/", { waitUntil: "networkidle0" }); await sleep(300);
  record("switch: the choice is remembered", await page.evaluate(() => document.body.dataset.view === "list"));
  await page.goto(base + "/v2/projects/?view=row", { waitUntil: "networkidle0" }); await sleep(300);
  record("switch: ?view=row overrides the saved choice", await page.evaluate(() => document.body.dataset.view === "row"));
  await page.goto(base + "/v2/projects/?select=nerf&view=row", { waitUntil: "networkidle0" }); await sleep(500);
  record("switch: ?select centres that project in row mode", await page.evaluate(() => document.querySelector("#stage .feature.focus")?.dataset.project === "nerf"));
  await page.goto(base + "/v2/projects/?select=nerf&view=list", { waitUntil: "networkidle0" }); await sleep(300);
  record("switch: ?select highlights that row in list mode", await page.evaluate(() => document.querySelector(".item.active")?.dataset.id === "nerf"));
  await page.evaluate(() => localStorage.removeItem("v2-projects-view"));
  record("switch: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// Row mode on a phone: the row swipes sideways; the page still scrolls.
{
  const { page, errs } = await open("/v2/projects/", { width: 390, height: 844 });
  const r = await page.evaluate(() => { const row = document.querySelector("#stage .stage-row"), s = getComputedStyle(row); return { x: s.overflowX, focus: !!row.querySelector(".feature.focus"), wide: row.scrollWidth > row.clientWidth }; });
  record("projects row@390: scrolls sideways with a focused item", r.x === "auto" && r.focus && r.wide, JSON.stringify(r));
  record("projects row@390: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
// Row mode, sound: Tab ticks, hovering and drifting are silent.
{
  const { page } = await open("/v2/projects/");
  await page.mouse.click(5, 5); await clearLog(page);
  const box = await page.$eval('#stage .feature.focus', (e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  await page.mouse.move(box[0], box[1]); await sleep(200); await page.mouse.move(5, 5); await sleep(1500);
  record("sound: hovering and drifting the row are silent", (await log(page)).length === 0, (await log(page)).join());
  await page.focus('#stage .feature[data-project="ray"]:not(.copy)'); await sleep(150); await clearLog(page);
  await page.keyboard.press("Tab"); await sleep(150);
  record("sound: Tab to the next project ticks", (await log(page)).join() === "tick", (await log(page)).join());
  await page.close();
}
// Reduced motion: the row stands still but still centres and sizes.
{
  const { page, errs } = await open("/v2/projects/", { reduced: true });
  const a = await page.evaluate(() => document.querySelector("#stage .stage-row").scrollLeft); await sleep(800);
  const r = await page.evaluate(() => ({ still: document.querySelector("#stage .stage-row").scrollLeft, focus: document.querySelector("#stage .feature.focus")?.dataset.project }));
  record("projects row, reduced motion: no drift, first project centred", r.still === a && r.focus === "ray", JSON.stringify(r));
  record("projects row, reduced motion: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
```

- [ ] **Step 2: Run the checks and see them fail**

Run: `pnpm build` then `pages-check.mjs`.
Expected: the new `projects row:` and `switch:` checks FAIL (no `#stage`, no `data-view`); the `home → All projects` check FAILs.

- [ ] **Step 3: Add the one-line descriptions to `site.js`**

Add a `line` property after `sub:` on each of the 8 projects (copy exactly):

```
ray:        line:'Mirrored spheres lit by a path tracer I wrote in C++.',
cloth:      line:'A grid of masses and springs that bends, collides and drapes.',
diffusion:  line:'Turning pure noise into pictures, one denoising step at a time.',
nerf:       line:'A 3D scene learned from photos of my computer mouse.',
stitching:  line:'Photos warped and blended into one wider view.',
rgb:        line:'Glass-plate photos aligned into color, channel by channel.',
filters:    line:'Splitting a photograph into its blurs and its edges.',
photo:      line:'A phone assistant that helps photographers fix a shot.',
```

- [ ] **Step 4: Page markup**

`src/pages/v2/projects/index.astro`:

```astro
---
import V2Page from '../../../layouts/V2Page.astro';
---
<V2Page title="Projects · hoang.gg" current="projects" scripts={['surface.js','studies.js','projects.js','row.js','features.js','projects-view.js']} page={['list.js']}>
  <section class="wrap chapter page" id="projects">
    <div class="chapter-head">
      <h1 class="page-title">Projects</h1>
      <div class="view-switch" role="group" aria-label="View">
        <button type="button" data-view="row" aria-pressed="true">Row</button><button type="button" data-view="list" aria-pressed="false">List</button>
      </div>
    </div>
    <div id="stage">
      <div class="features stage-row" role="group" aria-label="Projects"></div>
      <button class="rail-toggle features-toggle" aria-label="Pause project scroller" title="Pause project scroller"><i aria-hidden="true"></i></button>
    </div>
    <div class="archive" id="archive">
      <div class="index" id="rows"></div>
      <button id="art" aria-label="Open project"></button>
    </div>
  </section>
</V2Page>
```

(Task 5 adds the search box inside `#archive`.)

In `src/layouts/V2Page.astro`'s noscript `<style>`, add `#stage,.view-switch` to the hide list (`…,#timeline,#stage,.view-switch{display:none}`).

- [ ] **Step 5: Build the row and the switch in `list.js`**

Append to `public/portfolio-v3/list.js` (after `populate();`), and replace the existing `window.onItemList=…` line:

```js
// Row mode: the centre-stage row of every project, built from items.
const stageRow=$('#stage .stage-row');
for(const id of categories.projects){
  const p=items[id],b=element(stageRow,'button','feature');
  b.dataset.project=id;b.setAttribute('aria-haspopup','dialog');
  b.setAttribute('aria-description',p.line+' Activate to open the project.');
  const c=element(b,'canvas');c.setAttribute('aria-hidden','true');
  if(id==='ray'||id==='cloth')c.id=id+'-icon';
  element(b,'span').textContent=p.title;
  element(b,'small').textContent=p.sub;
  const line=element(b,'p','line');line.textContent=p.line;line.setAttribute('aria-hidden','true')
}
// The centre item turns its drawing on, silently; the Ray Tracer and cloth keep their hover behaviour.
let stageDrawings=new Map();
const stage=bindFeatures(stageRow,$('#stage .features-toggle'),showProject,{stage:true,onFocus:b=>{
  for(const [button,art] of stageDrawings)art.focus?.(button===b)
}});
stageDrawings=stage.drawings;
// Moving to a project with the keyboard ticks; hovering stays silent.
for(const b of stageRow.querySelectorAll('.feature:not(.copy)'))b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))sfx.tick()});

// The Row / List switch: in place, remembered, and kept in the URL so a copied link keeps the mode.
const VIEW_KEY='v2-projects-view';
function setView(v,save){
  document.body.dataset.view=v;
  for(const b of $$('.view-switch [data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v));
  if(!save)return;
  try{localStorage.setItem(VIEW_KEY,v)}catch{}
  const url=new URL(location.href);url.searchParams.set('view',v);history.replaceState(history.state,'',url)
}
let storedView=null;try{storedView=localStorage.getItem(VIEW_KEY)}catch{}
setView(startView(location.search,storedView),false);
for(const b of $$('.view-switch [data-view]'))b.addEventListener('click',()=>{if(document.body.dataset.view!==b.dataset.view)setView(b.dataset.view,true)});

// ?select and "All projects": centre the project in row mode, highlight its row in list mode.
window.onItemList=id=>{
  preview(id);
  if(document.body.dataset.view==='row'){
    const b=stageRow.querySelector('.feature:not(.copy)[data-project="'+id+'"]');
    if(b){stage.scroller.centre(b);b.focus({preventScroll:true})}
  }else $('#rows .item[data-id="'+id+'"]')?.focus({preventScroll:true})
};
```

Note: if `stage` or `setView` clashes with an existing global, rename the new one (check with the grep in Global Constraints); `stage` must not shadow anything in `site.js` that `list.js` relies on.

- [ ] **Step 6: Styles in `style.css`**

Add after the `.feature small{…}` / `.feature:is(:hover,…)` rules (desktop), and keep Home's rules untouched:

```css
/* Projects: the Row / List switch and the centre-stage row. */
.view-switch{display:inline-flex;border:1px solid #3a3a3a;border-radius:99px;padding:3px;align-self:center}
.view-switch button{padding:7px 16px;border-radius:99px;color:var(--quiet);font-size:.9rem;font-weight:500}
.view-switch button[aria-pressed="true"]{background:var(--white);color:#000}
body:not([data-view]) #stage,body[data-view="list"] #stage,body[data-view="row"] #archive{display:none}
body[data-view="row"]{display:flex;flex-direction:column;min-height:100svh}
body[data-view="row"] main{flex:1;display:flex;flex-direction:column}
body[data-view="row"] #projects{flex:1;display:flex;flex-direction:column;padding-bottom:0}
body[data-view="row"] #projects .chapter-head{margin-bottom:0;flex-direction:row;align-items:center}
body[data-view="row"] .site-foot{padding-top:clamp(18px,3svh,40px)}
#stage{flex:1;display:flex;align-items:center;min-height:0}
.stage-row{position:relative;--stage-w:clamp(220px,25vw,430px);gap:0;align-items:center;padding-block:clamp(12px,3svh,40px)}
.stage-row .feature{width:var(--stage-w);min-width:0;transform:scale(var(--stage-scale,1));opacity:var(--stage-opacity,1);transform-origin:50% 40%;will-change:transform,opacity}
.stage-row .feature canvas{height:clamp(140px,min(17vw,30svh),300px)}
.stage-row .feature .line{margin:10px auto 0;max-width:24ch;min-height:2.6em;font-size:clamp(.82rem,.95vw,1rem);font-weight:400;letter-spacing:-.01em;color:var(--secondary);text-align:center;opacity:0;transition:opacity .35s ease}
.stage-row .feature.focus .line{opacity:1}
```

Inside the existing `@media(max-width:700px){…}` block, after the `.feature span::after{display:none}` line, add:

```css
  .stage-row{width:auto;justify-content:flex-start;gap:0;--stage-w:62vw}
  .stage-row .feature{width:var(--stage-w)}
  .stage-row .feature canvas{height:clamp(110px,34vw,170px)}
  body[data-view="row"] #projects .chapter-head{flex-direction:row}
```

Inside the existing `@media(prefers-reduced-motion:reduce){…}` block, after `.feature.copy{display:none}`, add:

```css
  .stage-row{padding-inline:calc(50% - var(--stage-w)/2)}
```

Tune only sizes (not structure) if `projects row@1280x720: no page scroll, footer visible` fails; Home's look must not change.

- [ ] **Step 7: Run everything**

Run the node tests, `pnpm build` and `pages-check.mjs`.
Expected: all node tests ok, build 0, `ALL PASS`.
Also take a 1280×720 screenshot of `/v2/projects/` into the scratchpad (`/private/tmp/claude-501/s/813600116870/scratchpad/projects-row.png`) with puppeteer and look at it: centre item large with its line, neighbours smaller and fainter, switch on the right, footer at the bottom.

- [ ] **Step 8: Commit**

```bash
git add src/pages/v2/projects/index.astro src/layouts/V2Page.astro public/portfolio-v3/site.js public/portfolio-v3/list.js public/portfolio-v3/style.css tests/v2/pages-check.mjs
git commit -m "Open Projects on a centre-stage row with a Row / List switch

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Search in list mode

**Files:**
- Modify: `src/pages/v2/projects/index.astro` (inside `#archive`)
- Modify: `src/layouts/V2Page.astro` (noscript hide list)
- Modify: `public/portfolio-v3/list.js`
- Modify: `public/portfolio-v3/style.css`
- Test: `tests/v2/pages-check.mjs`

**Interfaces:**
- Consumes: `projectMatches(p, query)` (Task 1); `preview(id)`, `selected`, `thumb`, `art` in `list.js`.
- Produces: `#search` (type search), `#empty` (`No projects match`), hidden non-matching `#rows .item`.

- [ ] **Step 1: Write the failing browser checks**

Insert above `// @@MORE@@` in `tests/v2/pages-check.mjs`:

```js
// List mode search: filters as you type, says when nothing matches, Escape clears.
{
  const { page, errs } = await open("/v2/projects/?view=list");
  const shown = () => page.evaluate(() => [...document.querySelectorAll("#rows .item")].filter((b) => !b.hidden).map((b) => b.dataset.id).join());
  record("search: everything shows at first", (await shown()) === "ray,cloth,diffusion,nerf,stitching,rgb,filters,photo", await shown());
  await page.type("#search", "PyTorch"); await sleep(150);
  record("search: matches subtitles, case-insensitively", (await shown()) === "diffusion,nerf", await shown());
  await page.evaluate(() => { const s = document.querySelector("#search"); s.value = ""; s.dispatchEvent(new Event("input")); });
  await page.type("#search", "homography"); await sleep(150);
  record("search: matches the write-up", (await shown()) === "stitching", await shown());
  record("search: the preview follows the first match", await page.evaluate(() => document.querySelector(".item.active")?.dataset.id === "stitching"));
  await page.evaluate(() => { const s = document.querySelector("#search"); s.value = ""; s.dispatchEvent(new Event("input")); });
  await page.type("#search", "zebra"); await sleep(150);
  const e = await page.evaluate(() => ({ text: document.querySelector("#empty").hidden ? "" : document.querySelector("#empty").textContent, art: document.querySelector("#art").children.length }));
  record("search: no match says so and empties the preview", (await shown()) === "" && e.text === "No projects match" && e.art === 0, JSON.stringify(e));
  await page.keyboard.press("Escape"); await sleep(150);
  record("search: Escape clears it", (await shown()).split(",").length === 8 && (await page.$eval("#search", (s) => s.value)) === "" && (await page.$eval("#empty", (x) => x.hidden)), await shown());
  record("search: not put in the URL", await page.evaluate(() => !location.search.includes("zebra")));
  record("search: no errors", errs.length === 0, errs.join(" | "));
  await page.close();
}
```

- [ ] **Step 2: Run and see them fail**

Run: `pnpm build` then `pages-check.mjs`. Expected: the `search:` checks FAIL (no `#search`).

- [ ] **Step 3: Markup**

In `src/pages/v2/projects/index.astro`, replace `<div class="index" id="rows"></div>` with:

```astro
      <div class="list-col">
        <input id="search" type="search" placeholder="Search projects" aria-label="Search projects" autocomplete="off" spellcheck="false">
        <p id="empty" hidden>No projects match</p>
        <div class="index" id="rows"></div>
      </div>
```

In `src/layouts/V2Page.astro`'s noscript hide list, add `#search`.

- [ ] **Step 4: Search in `list.js`**

Append:

```js
// List mode search: rows that don't match hide; the preview follows the first match.
const search=$('#search'),empty=$('#empty');
search.addEventListener('input',()=>{
  const rows=[...$$('#rows .item')];
  for(const r of rows)r.hidden=!projectMatches(items[r.dataset.id],search.value);
  const first=rows.find(r=>!r.hidden);
  empty.hidden=!!first;
  if(!first){thumb?.destroy();thumb=null;selected='';art.replaceChildren();return}
  if(!rows.some(r=>!r.hidden&&r.dataset.id===selected))preview(first.dataset.id)
});
search.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&search.value){e.preventDefault();e.stopPropagation();search.value='';search.dispatchEvent(new Event('input'))}
});
```

Check `art.onclick=()=>showProject(selected);` does nothing harmful when `selected` is `''`: change it to `art.onclick=()=>{if(selected)showProject(selected)};`.

- [ ] **Step 5: Styles**

Add near the `.archive` rules:

```css
.list-col{min-width:0}
#search{width:100%;background:none;border:0;border-bottom:1px solid var(--line);color:var(--white);font:inherit;font-size:1rem;padding:10px 1px;margin-bottom:8px}
#search::placeholder{color:var(--quiet)}
#empty{color:var(--quiet);padding:24px 1px;border-top:1px solid var(--line)}
```

Check the mobile `.archive` (flex column, `#art{order:-1}`) still shows the preview above the list column.

- [ ] **Step 6: Run everything**

Run the node tests, `pnpm build` and `pages-check.mjs`. Expected: all ok, build 0, `ALL PASS`.

- [ ] **Step 7: Commit**

```bash
git add src/pages/v2/projects/index.astro src/layouts/V2Page.astro public/portfolio-v3/list.js public/portfolio-v3/style.css tests/v2/pages-check.mjs
git commit -m "Search the Projects list

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```
