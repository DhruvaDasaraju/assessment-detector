/* Side-by-side view of one pair, passage navigation and decisions */
/* ---------- pair view ---------- */
const R=36,C=2*Math.PI*R;
function showPair(p,scroll){
  const v=$('#view');cur=p;ms=[];mi=-1;
  if(!p){selKey=null;v.innerHTML=`<div class="none"><h2>No pair to show yet</h2><p>${docs.length?'Once two files share wording, the closest pair opens here with the shared passages highlighted.':'Choose a folder of submissions, or try the sample class.'}</p></div>`;netStyle();return}
  selKey=keyOf(p);
  $$('.row').forEach(r=>r.classList.toggle('on',+r.dataset.r===p.rank-1));
  ms=passages(p.A,p.B,res.ign);
  const longest=ms.reduce((s,m)=>Math.max(s,m.len),0),st=status(p);
  const ign=[res.usedTpl&&'the starter text',res.usedCommon&&'phrases shared by more than half the class'].filter(Boolean);
  const pane=(d,id,side)=>`<article><header>${esc(d.name)}<span>${d.toks.length.toLocaleString()} words</span></header><div class="pw"><div class="txt${d.code?' code':''}" id="${id}" tabindex="0">${paint(d,ms.map((m,i)=>({s:m[side],len:m.len,id:i})))}</div><div class="rail" data-for="${id}"></div></div></article>`;
  v.innerHTML=`<div class="vt"><div><h2>${esc(short(p.A.name))} <i>and</i> ${esc(short(p.B.name))}</h2>
    <p>${pct(p.ab)}% of ${esc(short(p.A.name))} appears in ${esc(short(p.B.name))}, and ${pct(p.ba)}% the other way. ${ms.length} shared passage${ms.length===1?'':'s'}, the longest ${longest} words.</p></div>
    <svg class="ring${isHot(p)?' red':''}" id="ring" viewBox="0 0 92 92" role="img" aria-label="${pct(p.sim)} percent alike"><circle class="rt" cx="46" cy="46" r="${R}"/><circle class="rv" cx="46" cy="46" r="${R}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" transform="rotate(-90 46 46)"/><text x="46" y="50" text-anchor="middle">${pct(p.sim)}%</text><text class="s" x="46" y="64" text-anchor="middle">rank ${p.rank}</text></svg></div>
    <div class="decide"><div class="seg" role="group" aria-label="Your decision">${[['open','Not reviewed','U'],['clear','Cleared','C'],['follow','Follow up','F']].map(([k,l,kb])=>`<button type="button" data-s="${k}" aria-pressed="${st===k}">${l}<kbd>${kb}</kbd></button>`).join('')}</div></div>
    <div class="notes"><h3 class="nh">Notes for this pair <span id="nCount"></span></h3>
      <form class="nform" id="noteForm"><textarea id="note" rows="2" maxlength="4000" placeholder="Write a note about this pair…" aria-label="New note about this pair"></textarea>
      <button class="btn pri" id="bAddNote" type="submit" disabled>Add note</button><button class="btn" id="bNoteX" type="button" hidden>Cancel</button></form>
      <p class="nhint mut">Press <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to add. Notes are saved in this browser.</p>
      <ul class="nlist" id="noteList"></ul></div>
    ${p.weak?'<p class="warn">Only one or two short phrases in common. That is normal between answers written independently.</p>':''}
    <div class="tools"><div class="pnav"><button type="button" id="pPrev" aria-label="Previous passage">‹</button><span id="pLbl">${ms.length} passage${ms.length===1?'':'s'}</span><button type="button" id="pNext" aria-label="Next passage">›</button></div>
    <label class="tg"><input type="checkbox" id="tDim"${ui.dim?' checked':''}> Fade other text</label>
    <label class="tg"><input type="checkbox" id="tSync"${ui.sync?' checked':''}> Scroll together</label>
    <button class="kb" type="button" id="bKeys">Keyboard shortcuts</button></div>
    <div class="chips">${ms.slice(0,40).map((m,i)=>`<button class="chip h${i%5}" data-m="${i}" type="button">${i+1}<span>${m.len} words</span></button>`).join('')}${ms.length>40?`<span class="mut">and ${ms.length-40} more</span>`:''}</div>
    <div class="papers${ui.dim?' dim':''}" id="papers">${pane(p.A,'pa','a')}${pane(p.B,'pb','b')}</div>
    <p class="note2">Highlights mark the same wording in both files, at least ${opt.k} words long${ign.length?`, leaving out ${ign.join(' and ')}`:''}. Hover a highlight to find its twin, or click it to line both papers up. A match is a reason to look closer, not proof of copying: students may quote the same source, work in a group or reuse text they were given.</p>`;
  v.classList.remove('in');void v.offsetWidth;v.classList.add('in');
  requestAnimationFrame(()=>{const rv=v.querySelector('.rv');if(rv)rv.style.strokeDashoffset=(C*(1-p.sim)).toFixed(1);rails()});
  for(const id of ['pa','pb'])$('#'+id).addEventListener('scroll',onPaneScroll,{passive:true});
  editId=null;renderNotes();
  netStyle();if(ui.view==='mat')drawMatrix();
  if(scroll&&innerWidth<1000)v.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});
}
function rails(){
  for(const r of $$('.rail')){
    const pane=$('#'+r.dataset.for);if(!pane)continue;
    const H=pane.scrollHeight||1,seen=new Set();let h='';
    for(const m of pane.querySelectorAll('mark')){const id=m.dataset.m;if(seen.has(id))continue;seen.add(id);
      h+=`<button class="tick h${id%5}" data-m="${id}" type="button" aria-label="Passage ${+id+1}" style="top:${(m.offsetTop/H*100).toFixed(2)}%;height:${Math.max(.8,m.offsetHeight/H*100).toFixed(2)}%"></button>`}
    r.innerHTML=h+'<span class="vp"></span>';vp(pane);
  }
}
function vp(pane){const r=$(`.rail[data-for="${pane.id}"] .vp`);if(!r)return;const H=pane.scrollHeight||1;r.style.top=(pane.scrollTop/H*100)+'%';r.style.height=Math.min(100,pane.clientHeight/H*100)+'%'}
let syncLock=false,jumping=0;
function onPaneScroll(e){
  const a=e.target;vp(a);
  if(!ui.sync||syncLock||Date.now()-jumping<800)return;
  const b=$(a.id==='pa'?'#pb':'#pa');if(!b)return;
  syncLock=true;b.scrollTop=(a.scrollTop/Math.max(1,a.scrollHeight-a.clientHeight))*(b.scrollHeight-b.clientHeight);vp(b);
  requestAnimationFrame(()=>{syncLock=false});
}
function jump(id){
  id=+id;if(!ms.length)return;mi=id;jumping=Date.now();
  $('#pLbl').textContent=`Passage ${id+1} of ${ms.length}`;
  $$('.chip').forEach(c=>c.classList.toggle('on',+c.dataset.m===id));
  for(const sel of ['#pa','#pb']){
    const pane=$(sel),m=pane&&pane.querySelector(`mark[data-m="${id}"]`);if(!m)continue;
    pane.scrollTo({top:Math.max(0,m.offsetTop-pane.clientHeight/3),behavior:RM?'auto':'smooth'});
    m.classList.remove('flash');void m.offsetWidth;m.classList.add('flash');
  }
}
const stepPassage=d=>{if(ms.length)jump(((mi<0&&d<0?0:mi)+d+ms.length)%ms.length)};
