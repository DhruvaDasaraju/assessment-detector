/* Ranked pairs list, tabs, filters and set-aside files */
/* ---------- list ---------- */
function filtered(){
  const q=$('#q').value.trim().toLowerCase(),g=filt.group&&new Set(filt.group);
  let a=res.pairs.filter(p=>{
    if(filt.tab==='hot'&&!isHot(p))return false;
    if(['open','follow','clear'].includes(filt.tab)&&status(p)!==filt.tab)return false;
    if(filt.tab==='notes'&&!notesOf(p).length)return false;
    if(filt.file&&p.A.name!==filt.file&&p.B.name!==filt.file)return false;
    if(g&&!(g.has(p.A.name)&&g.has(p.B.name)))return false;
    if(filt.bin!=null&&binOf(p)!==filt.bin)return false;
    if(q&&!p.A.name.toLowerCase().includes(q)&&!p.B.name.toLowerCase().includes(q))return false;
    return true});
  if(filt.sort==='one')a=a.slice().sort((x,y)=>Math.max(y.ab,y.ba)-Math.max(x.ab,x.ba));
  else if(filt.sort==='name')a=a.slice().sort((x,y)=>x.A.name.localeCompare(y.A.name)||x.B.name.localeCompare(y.B.name));
  return a;
}
function renderStats(){
  count($('#nFiles'),docs.length);count($('#nPairs'),res.total);count($('#nHot'),res.pairs.filter(isHot).length);count($('#nAside'),res.aside.length);
}
function renderTabs(){
  const c={all:res.pairs.length,hot:0,open:0,follow:0,clear:0,notes:0};res.pairs.forEach(p=>{if(isHot(p))c.hot++;c[status(p)]++;if(notesOf(p).length)c.notes++});
  $('#tabs').innerHTML=[['all','All'],['hot','Worth a look'],['open','Not reviewed'],['follow','Follow up'],['clear','Cleared'],['notes','Has notes']]
    .map(([k,l])=>`<button class="tab${filt.tab===k?' on':''}" data-t="${k}" type="button" aria-pressed="${filt.tab===k}">${l}<span>${c[k]}</span></button>`).join('');
}
function renderPills(){
  const pl=[];
  if(filt.file)pl.push(['file',`File: ${label(filt.file)}`]);
  if(filt.group)pl.push(['group',`Group of ${filt.group.length}`]);
  if(filt.bin!=null)pl.push(['bin',`Scores ${filt.bin*5}–${filt.bin*5+5}%`]);
  $('#pills').innerHTML=pl.map(([k,t])=>`<button class="pill" data-x="${k}" type="button">${esc(t)} ✕<span class="vh"> remove filter</span></button>`).join('');
}
function renderList(){
  const all=filtered(),list=all.slice(0,shown);
  $('#pairs').innerHTML=list.length?list.map(p=>{const h=isHot(p),v=pct(p.sim),st=status(p),nc=notesOf(p).length;
    return `<li><button class="row${h?' hot':''}${keyOf(p)===selKey?' on':''}" data-r="${p.rank-1}" type="button"><span class="rk">${p.rank}<i class="dot ${st}" title="${st==='open'?'Not reviewed':st==='follow'?'Follow up':'Cleared'}"></i></span><span class="nm">${esc(short(p.A.name))} <i>and</i> ${esc(short(p.B.name))}</span><span class="pc">${v}%</span><span class="bar"><span style="width:${Math.max(v,1)}%"></span></span><span class="sub">${h?'<b>Worth a look</b> · ':''}${p.weak?'Only a phrase or two in common':`${pct(p.ab)}% of first found in second · ${pct(p.ba)}% the other way`}${nc?` · ${nc} note${nc===1?'':'s'}`:''}</span></button></li>`}).join('')
    :`<li class="empty">${res.N<2?'Need at least two files with enough text to compare. Check the files set aside below.':res.pairs.length?'No pairs match these filters.':'No two files share any phrases. Nothing looks copied.'}</li>`;
  $('#bMore').hidden=all.length<=shown;
  const none=res.total-res.pairs.length,plain=filt.tab==='all'&&!filt.file&&!filt.group&&filt.bin==null&&!$('#q').value;
  $('#rest').textContent=plain&&none>0&&all.length<=shown?`${none.toLocaleString()} other pair${none===1?'':'s'} share no phrases at all.`:'';
}
function renderAside(){
  const why=d=>d.skip||(d.status==='empty'?'Empty file. Nothing to compare.':d.status==='short'?(d.toks.length<opt.min?`Only ${d.toks.length} word${d.toks.length===1?'':'s'}, below the ${opt.min}-word minimum. Too short to judge fairly.`:`Only ${d.toks.length} words, too few to compare fairly.`):'Contains little beyond the starter text or the question.');
  $('#aside').innerHTML=res.aside.length?`<h3>Set aside, not ranked</h3><ul>${res.aside.map(d=>`<li><b>${esc(d.name)}</b><span>${esc(why(d))}</span></li>`).join('')}</ul>`:'';
}
function render(){
  renderStats();renderTabs();renderPills();renderList();renderAside();
  setSrc(isSample?'Showing a made-up sample class of ten files. Choose a folder to check your own.':`${docs.length} file${docs.length===1?'':'s'} loaded. Nothing has left this browser.`);
  const p=res.pairs.find(p=>keyOf(p)===selKey)||res.pairs[0]||null;
  showPair(p,false);drawMap(true);
}
function applyFilter(){shown=60;renderTabs();renderPills();renderList();renderGroups();netStyle();if(ui.view==='hist')drawHist()}
function refreshHot(){renderStats();renderTabs();renderList();netStyle();if(ui.view==='hist')drawHist();if(ui.view==='mat')drawMatrix();const r=$('#ring');if(r&&cur)r.classList.toggle('red',isHot(cur))}
