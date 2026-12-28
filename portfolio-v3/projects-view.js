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
