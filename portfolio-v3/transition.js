'use strict';
// Page change from the bar: the page's pieces fall away, black while the next page loads, and its pieces rise in.
// The bar itself stays still. The head script in V2Page marks <html class="rise"> when we came here from the bar.
(()=>{
  const FLAG='v2-rise';
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The parts that move: each block of the page's section, then the footer, in reading order, only those on screen.
  // A block taller than a third of the screen moves as its children instead, so the page goes in a cascade.
  const onScreen=el=>{const r=el.getBoundingClientRect();return r.height>0&&r.bottom>0&&r.top<innerHeight};
  const split=(el,depth)=>{
    const kids=[...el.children].filter(onScreen);
    if(depth<3&&kids.length>1&&el.getBoundingClientRect().height>innerHeight/3&&!el.matches('canvas,svg,img,picture,ul,ol'))return kids.flatMap(k=>split(k,depth+1));
    return [el];
  };
  const pieces=()=>[...document.querySelectorAll('main>section>*,.site-foot')].filter(onScreen).flatMap(el=>split(el,0))
    .map(el=>[el,el.getBoundingClientRect()]).sort((a,b)=>a[1].top-b[1].top||a[1].left-b[1].left).map(p=>p[0]);
  const root=document.documentElement;
  // On a page that fits the screen, pieces pushed below the edge would make it scroll for a moment: a scrollbar
  // would pop in and shift the whole layout sideways. So it may not scroll while they move.
  // Measure with fits() before anything moves.
  const fits=()=>root.scrollHeight<=root.clientHeight;
  const hold=(ok,anims)=>{
    if(!ok)return;
    root.classList.add('hold');
    Promise.all(anims.map(x=>x.finished)).finally(()=>{if(!root.classList.contains('leaving'))root.classList.remove('hold')});
  };
  // The offset is added to whatever translate the element already has (some are centred with one), and the fade runs on its own.
  const move=(el,o1,y1,o2,y2,timing)=>[
    el.animate([{opacity:o1},{opacity:o2}],timing),
    el.animate([{translate:'0 '+y1},{translate:'0 '+y2}],{...timing,composite:'add'})];

  // Rise in, once the new page draws smoothly: a page busy setting itself up (the Projects row) would skip the start.
  if(root.classList.contains('rise')){
    const begin=performance.now();let last=0,smooth=0;
    const rise=()=>{
      const list=pieces(),rising=[],ok=fits();
      list.forEach((el,i)=>rising.push(...move(el,0,'36px',1,'0px',
        {duration:460,delay:Math.min(i*35,180),easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'})));
      hold(ok,rising);
      root.classList.remove('rise');
    };
    const wait=now=>{
      smooth=last&&now-last<24?smooth+1:0;last=now;
      if(smooth>=2||now-begin>300)rise();else requestAnimationFrame(wait);
    };
    requestAnimationFrame(wait);
  }

  // Fall away.
  // The v2 pages: links between them fall away and rise in; anything else is an ordinary link.
  const PAGES=new Set(['/','/work/','/school/','/projects/','/about/','/cities/']);
  const target=(a,e)=>{
    if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target&&a.target!=='_self'||a.hasAttribute('download'))return null;
    const url=new URL(a.href,location.href);
    if(url.origin!==location.origin||!PAGES.has(url.pathname))return null;
    if(url.pathname===location.pathname&&url.search===location.search)return null;
    return url.href;
  };
  const fetched=new Set();
  const prefetch=href=>{
    if(fetched.has(href))return;fetched.add(href);
    const l=document.createElement('link');l.rel='prefetch';l.href=href;document.head.append(l);
  };
  const bar=document.getElementById('bar');
  const early=e=>{const a=e.target.closest?.('a[href]');if(a&&bar.contains(a))try{const u=new URL(a.href,location.href);if(u.origin===location.origin&&PAGES.has(u.pathname)&&u.pathname!==location.pathname)prefetch(u.href)}catch{}};
  bar.addEventListener('pointerover',early);
  bar.addEventListener('focusin',early);
  let leaving=false,mine=[];
  bar.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');if(!a)return;
    const href=target(a,e);if(!href)return;
    e.preventDefault();
    if(leaving)return;
    leaving=true;
    // site.js skips a click we have handled, so the tap is played here.
    try{sfx.tap()}catch{}
    prefetch(href);
    const go=()=>{try{sessionStorage.setItem(FLAG,'1')}catch{}location.href=href};
    if(still()){go();return}
    hold(fits(),[]);
    root.classList.add('leaving');
    const moving=pieces();
    const anims=moving.flatMap((el,i)=>move(el,1,'0px',0,'min(16vh,140px)',
      {duration:240,delay:Math.min(i*18,90),easing:'cubic-bezier(.55,0,.85,.35)',fill:'forwards'}));
    // Anything left behind (a rule line, a split block's own text) fades as the last pieces land.
    const end=240+Math.min((moving.length-1)*18,90);
    anims.push(...[...document.querySelectorAll('main,.site-foot')].map(el=>el.animate([{opacity:1},{opacity:0}],{duration:120,delay:Math.max(0,end-120),fill:'forwards'})));
    mine=anims;
    Promise.all(anims.map(x=>x.finished)).then(go,go);
  });
  // Coming back with Back or Forward from the page cache: the page shows as it was, nothing left fallen.
  addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    leaving=false;root.classList.remove('leaving','rise','hold');
    mine.forEach(x=>x.cancel());mine=[];
    try{sessionStorage.removeItem(FLAG)}catch{}
  });
})();
