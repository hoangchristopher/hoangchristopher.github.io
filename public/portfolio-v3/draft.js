'use strict';
// Draft options: a small panel for trying each alternative of the School and Home first draft.
// Choices are kept in localStorage (v2-draft) and mirrored on <body> as data-opt-<name>; the page reloads
// on a change. Delete this file, its <script> and the #draft styles once the choices are final.
const DRAFT_OPTIONS={
  home:[
    ['trio','Featured layout',[['lift','Middle bigger'],['stage','Sides dimmed'],['even','Same size']]],
    ['visa','Visa drawing',[['card','Card'],['catalog','Storefront']]],
    ['click','Clicking an item',[['page','Goes to its page'],['overlay','Opens its overlay']]],
    ['strip','Previously strip',[['on','Shown'],['off','Hidden']]]
  ],
  school:[
    ['school','Page layout',[['page','All on the page'],['stop','Timeline + overlay']]],
    ['classes','Classes',[['area','By subject'],['semester','By semester']]],
    ['gpa','Standing',[['show','GPA and honors'],['hide','Honors only']]],
    ['links','Class → project links',[['on','Shown'],['off','Hidden']]]
  ]
};
let draftChoices={};
try{draftChoices=JSON.parse(localStorage.getItem('v2-draft')||'{}')||{}}catch{}
// opt(name): the chosen value, else the first (the draft's pick).
function opt(name){
  for(const list of Object.values(DRAFT_OPTIONS))for(const [key,,values] of list)
    if(key===name)return values.some(([v])=>v===draftChoices[name])?draftChoices[name]:values[0][0];
  return undefined
}
(function draftPanel(){
  const list=DRAFT_OPTIONS[document.body.dataset.page];
  for(const all of Object.values(DRAFT_OPTIONS))for(const [key] of all)document.body.dataset['opt'+key[0].toUpperCase()+key.slice(1)]=opt(key);
  if(!list)return;
  const box=document.createElement('aside');box.id='draft';box.setAttribute('aria-label','Draft options');
  const head=document.createElement('button');head.className='draft-head';head.textContent='Draft options';head.setAttribute('aria-expanded','false');
  const body=document.createElement('div');body.className='draft-body';body.hidden=true;
  head.onclick=()=>{body.hidden=!body.hidden;head.setAttribute('aria-expanded',String(!body.hidden))};
  for(const [key,label,values] of list){
    const row=document.createElement('div');row.className='draft-row';row.setAttribute('role','group');row.setAttribute('aria-label',label);
    const name=document.createElement('span');name.textContent=label;row.append(name);
    values.forEach(([v,text],i)=>{
      const b=document.createElement('button');b.textContent=text+(i?'':' ★');b.setAttribute('aria-pressed',String(opt(key)===v));
      b.onclick=()=>{draftChoices[key]=v;try{localStorage.setItem('v2-draft',JSON.stringify(draftChoices))}catch{}location.reload()};
      row.append(b)
    });
    body.append(row)
  }
  const reset=document.createElement('button');reset.className='draft-reset';reset.textContent='Reset to my picks (★)';
  reset.onclick=()=>{try{localStorage.removeItem('v2-draft')}catch{}location.reload()};
  body.append(reset);box.append(head,body);document.body.append(box)
})();
