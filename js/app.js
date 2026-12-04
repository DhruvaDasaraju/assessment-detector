{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=x=>Math.round(x*100);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const CODE=new Set('py java c cpp cc h hpp cs js mjs ts jsx tsx go rb rs kt swift php m r sql html css scss scala sh'.split(' '));
const BLOCK=new Set('doc pages png jpg jpeg gif webp heic bmp zip rar 7z gz xlsx xls pptx ppt key mp3 mp4 mov wav exe dll class jar o pyc'.split(' '));
const DEF={k:5,min:30,thr:30,common:true,tpl:'',link:20};
const load=(k,d)=>{try{return Object.assign(d,JSON.parse(localStorage.getItem(k)||'{}'))}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const opt=load('simchk',{...DEF}),ui=load('simui',{dim:false,sync:false,view:'net'}),dec=load('simdec',{});
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
// older versions kept one note as a plain string in .n; move it into the notes list
for(const k of Object.keys(dec)){const o=dec[k];if(!o||typeof o!=='object'){delete dec[k];continue}
  if(!Array.isArray(o.notes))o.notes=[];if(typeof o.n==='string'&&o.n.trim())o.notes.push({id:nid(),t:o.n.trim(),at:Date.now()});delete o.n;
  if(!['open','follow','clear'].includes(o.s))o.s='open';if(o.s==='open'&&!o.notes.length)delete dec[k]}
const notesOf=p=>(p&&(dec[keyOf(p)]||{}).notes)||[];
const tidy=k=>{const o=dec[k];if(o&&o.s==='open'&&!(o.notes&&o.notes.length))delete dec[k]};
const when=t=>{try{return new Date(t).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}catch(e){return ''}};
let editId=null;
let docs=[],res=null,selKey=null,cur=null,ms=[],mi=-1,shown=60,isSample=false,timer=0;
const filt={tab:'all',file:null,group:null,bin:null,sort:'sim'};

const SAMPLE=[
['aarav.txt',`Question: Explain why leaves change colour in autumn.

Leaves are green in summer because they are full of chlorophyll, the pigment that captures sunlight for photosynthesis. As the days get shorter and the nights get colder, the tree stops making new chlorophyll and starts pulling nutrients back into its branches. Once the green fades, the yellow and orange pigments called carotenoids, which were there all along, finally become visible. Some trees, like maples, also make new red pigments called anthocyanins from sugars trapped in the leaf. A dry, sunny autumn with cool nights usually gives the brightest reds. Eventually a layer of cells at the base of the stem seals the leaf off and it falls.`],
['bella.txt',`Question: Explain why leaves change colour in autumn.

In summer leaves look green because they are full of chlorophyll, the pigment that captures sunlight for photosynthesis. When the days get shorter and the nights get colder, the tree stops making new chlorophyll and starts pulling nutrients back into its branches. After the green fades, the yellow and orange pigments called carotenoids, which were there all along, finally become visible. I think this is the most interesting part. Maples also make red pigments called anthocyanins from sugars trapped in the leaf. In the end the leaf is sealed off and drops to the ground.`],
['chen.txt',`Question: Explain why leaves change colour in autumn.

The colour change is really a story about a tree saving energy for winter. Deciduous trees cannot keep their leaves through freezing weather, so they shut them down. Chlorophyll breaks down quickly in the cold, and the tree does not replace it. That uncovers other pigments. Birch and ash leaves turn gold because of carotenoids. Sumac and red maple turn scarlet because the leaf produces anthocyanin, which may act like a sunscreen while the tree reclaims nitrogen. Weather matters a lot: an early frost or a very wet season can make the colours dull and brown.`],
['dev.txt',`Question: Explain why leaves change colour in autumn.

My answer is that the colour change is really a story about a tree saving energy for winter. Deciduous trees cannot keep their leaves through freezing weather, so they shut them down. Chlorophyll breaks down quickly in the cold, and the tree does not replace it. That uncovers other pigments. In my garden the apple tree goes yellow first and the cherry goes red a couple of weeks later. My grandmother says a cold snap in October makes the hills look like they are on fire.`],
['emma.txt',`Autumn colour starts with light. Trees measure the length of the night, and when darkness passes a certain length they begin to prepare for dormancy. A corky layer called the abscission zone grows where the leaf stalk meets the twig. It slowly blocks water coming in and sugar going out. Without fresh water the chlorophyll is not renewed, so the leaf loses its green. Sugar left stuck inside can turn into anthocyanin, which is why leaves in full sun are often redder on the side facing south. Brown colours come from tannins, which are what is left when everything else has broken down.`],
['farah.txt',`

   `],
['gopal.txt',`Explain why leaves change colour in autumn. I will finish this later, sorry.`],
['hana.txt',`Question: Explain why leaves change colour in autumn.

I looked at three trees outside school every Monday for a month. The horse chestnut went yellow and then brown at the edges first. The cherry turned orange and red and dropped its leaves fastest. The holly did not change at all, because it is evergreen and its thick waxy leaves survive the winter. From my reading, the colours appear because green chlorophyll is broken down when days shorten, revealing yellow carotenoids, and some species make red anthocyanin. My observations matched this, except the chestnut leaves also had brown spots from a leaf miner moth.`],
['ishaan.txt',`Leaves look green in summer because they are full of chlorophyll, the pigment that captures sunlight for photosynthesis. When the days get shorter and the nights get colder, the tree stops making new chlorophyll. After the green fades, the yellow and orange pigments called carotenoids, which were there all along, finally become visible. I think this is the most interesting part. Some leaves just turn brown, and that is because of tannins. Trees do this every year to get ready for winter, and new leaves grow back in spring.`]
];

const tokenize=text=>{const t=[],re=/[\p{L}\p{M}\p{N}_]+/gu;let m;while((m=re.exec(text)))t.push({w:m[0].toLowerCase(),s:m.index,e:m.index+m[0].length});return t};
const makeDoc=(name,text)=>({name,text,toks:tokenize(text),code:CODE.has((name.split('.').pop()||'').toLowerCase())});
const keyOf=p=>p.A.name+'\u0001'+p.B.name;
const isHot=p=>!p.weak&&pct(p.sim)>=opt.thr;
const short=n=>n.split('/').pop();
const label=n=>short(n).replace(/\.[^.]+$/,'');
const clip=(s,n)=>s.length>n?s.slice(0,Math.max(1,n-1))+'…':s;
const status=p=>(dec[keyOf(p)]||{}).s||'open';
const binOf=p=>Math.min(19,Math.floor(pct(p.sim)/5));
const tip=$('#tip');
function showTip(html,x,y){tip.innerHTML=html;tip.hidden=false;const r=tip.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-r.width-8,x+14))+'px';tip.style.top=Math.max(8,y-r.height-12)+'px'}
const hideTip=()=>{tip.hidden=true};
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1700)}
function count(el,to){const from=+el.dataset.v||0,tok=el._tok=(el._tok||0)+1;el.dataset.v=to;if(RM||from===to){el.textContent=to.toLocaleString();return}const t0=performance.now();const f=t=>{if(el._tok!==tok)return;const k=Math.min(1,(t-t0)/600),v=Math.round(from+(to-from)*(1-(1-k)**3));el.textContent=v.toLocaleString();if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}

/* ---------- reading files ---------- */
const CDN='https://cdnjs.cloudflare.com/ajax/libs/',libs={};
function lib(path,get){return libs[path]||(libs[path]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=CDN+path;s.onload=()=>{const v=get();v?ok(v):no(new Error('lib'))};s.onerror=()=>{delete libs[path];no(new Error('lib'))};document.head.appendChild(s)}))}
const loadZip=()=>lib('jszip/3.10.1/jszip.min.js',()=>window.JSZip);
async function loadPdf(){
  // the worker runs on the page itself: the viewer only allows workers from the page's own files
  await lib('pdf.js/3.11.174/pdf.worker.min.js',()=>window.pdfjsWorker);
  const P=await lib('pdf.js/3.11.174/pdf.min.js',()=>window.pdfjsLib);
  P.GlobalWorkerOptions.workerSrc=CDN+'pdf.js/3.11.174/pdf.worker.min.js';return P;
}
const unxml=t=>t.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&amp;/g,'&');
async function readDocx(f){
  const Z=await loadZip(),z=await Z.loadAsync(await f.arrayBuffer()),x=z.file('word/document.xml');if(!x)throw new Error('docx');
  return unxml((await x.async('string')).replace(/<\/w:p>/g,'\n').replace(/<w:tab\/>/g,'\t').replace(/<w:br\/>/g,'\n'));
}
async function readOdt(f){
  const Z=await loadZip(),z=await Z.loadAsync(await f.arrayBuffer()),x=z.file('content.xml');if(!x)throw new Error('odt');
  return unxml((await x.async('string')).replace(/<\/text:(p|h)>/g,'\n').replace(/<text:tab\/>/g,'\t').replace(/<text:line-break\/>/g,'\n').replace(/<text:s\/>/g,' '));
}
async function readPdf(f){
  const P=await loadPdf(),doc=await P.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;let out='';
  for(let i=1;i<=doc.numPages;i++){const c=await (await doc.getPage(i)).getTextContent();for(const it of c.items)if('str' in it)out+=it.str+(it.hasEOL?'\n':' ');out+='\n\n'}
  doc.destroy();return out;
}
const readRtf=t=>t.replace(/\\par[d]?/g,'\n').replace(/\{\\\*[^{}]*\}/g,'').replace(/\\'([0-9a-f]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\[a-z]+-?\d* ?/gi,'').replace(/[{}]/g,'');
const setSrc=t=>{$('#src').textContent=t};
async function ingest(list){
  list=list.filter(x=>{const b=x.path.split('/').pop();return !(b.startsWith('.')||b==='Thumbs.db'||b==='desktop.ini'||x.path.includes('__MACOSX/'))});
  if(!list.length){setSrc('No files found there. Try choosing the folder again.');return}
  const segs=list.map(x=>x.path.split('/')),top=segs.every(s=>s.length>1&&s[0]===segs[0][0]);
  const out=[];let n=0;
  for(const {f,path} of list){
    n++;if(n%5===0||n===list.length)setSrc(`Reading ${n} of ${list.length} files…`);
    const name=top?path.split('/').slice(1).join('/'):path,base=name.split('/').pop();
    const ext=base.includes('.')?base.split('.').pop().toLowerCase():'';
    if(BLOCK.has(ext)){out.push({name,skip:ext==='doc'?'Old Word .doc files can\'t be read here. Save as .docx or PDF.':`.${ext} files can't be read here. Save as .txt, .docx or PDF.`});continue}
    try{
      let text;
      if(ext==='docx')text=await readDocx(f);
      else if(ext==='odt')text=await readOdt(f);
      else if(ext==='pdf'){text=await readPdf(f);if(!tokenize(text).length){out.push({name,skip:'No text found in this PDF. It may be a scan or a photo.'});continue}}
      else{
        if(f.size>5e6){out.push({name,skip:'Larger than 5 MB, so probably not a text submission.'});continue}
        text=await f.text();
        if(text.slice(0,4000).includes('\u0000')){out.push({name,skip:'Not a text file.'});continue}
      }
      if(ext==='rtf')text=readRtf(text);
      out.push(makeDoc(name,text));
    }catch(e){out.push({name,skip:e&&e.message==='lib'?'The reader for this file type could not load. Check your internet connection and try again.':ext==='docx'?'This Word file could not be opened.':ext==='pdf'?'This PDF could not be opened. It may be password-protected.':'Could not be read.'})}
  }
  // two files with the same name (e.g. dropped from different places) would share one key and overwrite each other's results
  const used=new Set();
  for(const d of out){if(!used.has(d.name)){used.add(d.name);continue}
    const m=d.name.match(/^(.*?)(\.[^./]*)?$/);let i=2,n;do n=`${m[1]} (${i++})${m[2]||''}`;while(used.has(n));used.add(n);d.name=n}
  out.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
  docs=out;isSample=false;fresh();toast(`${out.length} file${out.length===1?'':'s'} loaded`);toResults();
}
function toResults(){const t=$('#pairsec');if(t)t.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}
function loadSample(){
  docs=SAMPLE.map(([n,t])=>makeDoc(n,t)).concat([{name:'jamie.jpg',skip:".jpg files can't be read here. Save as .txt, .docx or PDF."}]);
  isSample=true;fresh();
}
function fresh(){selKey=null;shown=60;Object.assign(filt,{tab:'all',file:null,group:null,bin:null});$('#q').value='';net.pos.clear();run()}

/* ---------- comparing ---------- */
function run(){
  const k=opt.k,tw=tokenize(opt.tpl).map(t=>t.w),tpl=new Set();
  for(let i=0;i+k<=tw.length;i++)tpl.add(tw.slice(i,i+k).join(' '));
  const read=docs.filter(d=>d.toks);
  for(const d of read){
    d.status=d.toks.length===0?'empty':d.toks.length<opt.min?'short':'ok';d.sh=[];
    if(d.status==='ok')for(let i=0;i+k<=d.toks.length;i++){let s=d.toks[i].w;for(let j=1;j<k;j++)s+=' '+d.toks[i+j].w;d.sh.push(s)}
  }
  let ok=read.filter(d=>d.status==='ok');
  const df=new Map();
  for(const d of ok){d.set=new Set(d.sh);for(const x of d.set)df.set(x,(df.get(x)||0)+1)}
  // only wording in MORE than half the class counts as common, so a group of copiers is never mistaken for the question
  const cut=opt.common&&ok.length>=6?Math.max(4,Math.floor(ok.length/2)+1):Infinity;
  const ign=x=>tpl.has(x)||(df.get(x)||0)>=cut;
  for(const d of ok){d.use=new Set();for(const x of d.set)if(!ign(x))d.use.add(x);if(d.set.size<3)d.status='short';else if(d.use.size<3)d.status='boiler'}
  ok=ok.filter(d=>d.status==='ok');
  const N=ok.length,inv=new Map();
  ok.forEach((d,i)=>{for(const x of d.use){let l=inv.get(x);if(!l)inv.set(x,l=[]);l.push(i)}});
  const cnt=new Map();
  for(const l of inv.values())if(l.length>1)for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){const key=l[a]*N+l[b];cnt.set(key,(cnt.get(key)||0)+1)}
  const pairs=[],map=new Map();
  for(const [key,c] of cnt){const A=ok[Math.floor(key/N)],B=ok[key%N],p={A,B,c,sim:2*c/(A.use.size+B.use.size),ab:c/A.use.size,ba:c/B.use.size,weak:c<3};pairs.push(p);map.set(A.name+'\u0001'+B.name,p);map.set(B.name+'\u0001'+A.name,p)}
  pairs.sort((x,y)=>y.sim-x.sim||y.c-x.c);
  pairs.forEach((p,i)=>p.rank=i+1);
  res={pairs,map,ok,N,total:N*(N-1)/2,ign,usedCommon:cut!==Infinity,usedTpl:tpl.size>0,aside:docs.filter(d=>d.skip||d.status!=='ok')};
  graph();render();
}
function passages(A,B,ign){
  const k=opt.k,posB=new Map(),out=[];
  B.sh.forEach((x,j)=>{if(!ign(x)){let l=posB.get(x);if(!l)posB.set(x,l=[]);l.push(j)}});
  let i=0;
  while(i<A.sh.length){
    const js=ign(A.sh[i])?null:posB.get(A.sh[i]);
    if(!js){i++;continue}
    let best=0,bj=0;
    for(const j of js){let L=k;while(i+L<A.toks.length&&j+L<B.toks.length&&A.toks[i+L].w===B.toks[j+L].w)L++;if(L>best){best=L;bj=j}}
    out.push({a:i,b:bj,len:best});i+=best;
  }
  return out;
}
function paint(d,ranges){
  ranges=ranges.slice().sort((x,y)=>x.s-y.s);
  let html='',pos=0,last=-1;
  for(const r of ranges){
    const s=Math.max(r.s,last+1),e=r.s+r.len-1;if(s>e)continue;
    const cs=d.toks[s].s,ce=d.toks[e].e;
    html+=esc(d.text.slice(pos,cs))+`<mark class="h${r.id%5}" data-m="${r.id}">${esc(d.text.slice(cs,ce))}</mark>`;pos=ce;last=e;
  }
  return html+esc(d.text.slice(pos));
}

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
/* ---------- notes ---------- */
function renderNotes(){
  const ul=$('#noteList');if(!ul||!cur)return;const list=notesOf(cur);
  $('#nCount').textContent=list.length?`(${list.length})`:'';
  ul.innerHTML=list.length?list.slice().reverse().map(n=>`<li${n.id===editId?' class="editing"':''}><p>${esc(n.t)}</p><div class="nmeta"><span>${esc(when(n.at))}${n.ed?' · edited':''}</span><button type="button" class="kb" data-ne="${esc(n.id)}">Edit</button><button type="button" class="kb" data-nd="${esc(n.id)}">Delete</button></div></li>`).join('')
    :'<li class="nnone mut">No notes yet. Write one above and press Add note.</li>';
}
function resetNoteForm(){
  editId=null;const ta=$('#note');if(!ta)return;ta.value='';
  const b=$('#bAddNote');b.textContent='Add note';b.disabled=true;$('#bNoteX').hidden=true;
}
function submitNote(){
  if(!cur)return;const ta=$('#note');if(!ta)return;const t=ta.value.trim();if(!t){ta.focus();return}
  const k=keyOf(cur),o=dec[k]||(dec[k]={s:'open',notes:[]});if(!Array.isArray(o.notes))o.notes=[];
  const old=editId&&o.notes.find(n=>n.id===editId);
  if(old){old.t=t;old.ed=Date.now();toast('Note saved')}else{o.notes.push({id:nid(),t,at:Date.now()});toast('Note added')}
  store('simdec',dec);resetNoteForm();renderNotes();renderTabs();renderList();ta.focus();
}
function editNote(id){
  const n=notesOf(cur).find(x=>x.id===id),ta=$('#note');if(!n||!ta)return;
  editId=id;ta.value=n.t;const b=$('#bAddNote');b.textContent='Save note';b.disabled=false;$('#bNoteX').hidden=false;
  renderNotes();ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);
}
function deleteNote(id,btn){
  if(!cur)return;
  // two clicks to delete, so a stray click can't lose a note
  if(btn.dataset.armed!=='1'){btn.dataset.armed='1';btn.textContent='Click again to delete';btn.classList.add('danger');
    clearTimeout(btn._t);btn._t=setTimeout(()=>{btn.dataset.armed='';btn.textContent='Delete';btn.classList.remove('danger')},3000);return}
  const k=keyOf(cur),o=dec[k];if(!o||!o.notes)return;
  o.notes=o.notes.filter(n=>n.id!==id);if(editId===id)resetNoteForm();
  tidy(k);store('simdec',dec);renderNotes();renderTabs();renderList();toast('Note deleted');
}
function setDecision(s){
  if(!cur)return;const k=keyOf(cur),o=dec[k]||{notes:[]};
  dec[k]={...o,s};tidy(k);
  store('simdec',dec);
  $$('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===s));
  renderTabs();renderList();netStyle();
  toast(s==='follow'?'Marked for follow up':s==='clear'?'Marked cleared':'Back to not reviewed');
}
function movePair(d){
  const list=filtered();if(!list.length)return;
  let i=list.findIndex(p=>keyOf(p)===selKey);i=i<0?0:Math.max(0,Math.min(list.length-1,i+d));
  if(i>=shown){shown=i+1;renderList()}
  showPair(list[i],false);
  const row=$(`.row[data-r="${list[i].rank-1}"]`);if(row){row.scrollIntoView({block:'nearest'});row.focus({preventScroll:true})}
}

/* ---------- class map: network ---------- */
const net={nodes:[],edges:[],groups:[],compOf:new Map(),pos:new Map(),alpha:0,raf:0,W:0,H:0,drag:null,moved:false,stale:true};
function graph(){
  net.nodes=res.ok.map(d=>({d,deg:0,vx:0,vy:0,p:null}));
  const idx=new Map(net.nodes.map((n,i)=>[n.d.name,i]));
  net.edges=res.pairs.filter(p=>!p.weak&&pct(p.sim)>=opt.link).map(p=>({p,a:idx.get(p.A.name),b:idx.get(p.B.name)}));
  net.edges.forEach(e=>{net.nodes[e.a].deg++;net.nodes[e.b].deg++});
  const par=net.nodes.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
  net.edges.forEach(e=>{par[f(e.a)]=f(e.b)});
  const g=new Map();net.nodes.forEach((n,i)=>{const r=f(i);if(!g.has(r))g.set(r,[]);g.get(r).push(n.d.name)});
  net.groups=[...g.values()].filter(x=>x.length>1).sort((a,b)=>b.length-a.length||a[0].localeCompare(b[0]));
  net.compOf=new Map();net.groups.forEach((gr,gi)=>gr.forEach(n=>net.compOf.set(n,gi)));
  net.stale=true;renderGroups();
}
function buildNet(){
  const s=$('#net');net.W=s.clientWidth;net.H=s.clientHeight;if(!net.W)return;
  net.stale=false;
  net.nodes.forEach(n=>{let p=net.pos.get(n.d.name);if(!p){p={x:net.W*(.2+.6*Math.random()),y:net.H*(.2+.6*Math.random())};net.pos.set(n.d.name,p)}n.p=p});
  const rad=n=>8+Math.min(10,n.deg*2.5);
  s.innerHTML=`<g>${net.edges.map((e,i)=>`<line class="e" data-e="${i}" stroke-width="${(1.5+e.p.sim*7).toFixed(1)}"/><line class="hit" data-e="${i}"/>`).join('')}</g><g>${net.nodes.map((n,i)=>`<g class="n${n.deg?'':' lone'}" data-n="${i}"><circle r="${rad(n)}"/><text y="${-(rad(n)+7)}" text-anchor="middle">${esc(clip(label(n.d.name),18))}</text></g>`).join('')}</g>`;
  net.eEls=[...s.querySelectorAll('line.e')];net.hEls=[...s.querySelectorAll('line.hit')];net.nEls=[...s.querySelectorAll('g.n')];
  $('#netEmpty').hidden=net.nodes.length>1;
  netStyle();
  if(RM){net.alpha=1;while(net.alpha>.02)step();place()}else{place();kick(1)}
}
function place(){
  if(!net.eEls)return;
  net.edges.forEach((e,i)=>{const A=net.nodes[e.a].p,B=net.nodes[e.b].p;for(const el of [net.eEls[i],net.hEls[i]]){el.setAttribute('x1',A.x.toFixed(1));el.setAttribute('y1',A.y.toFixed(1));el.setAttribute('x2',B.x.toFixed(1));el.setAttribute('y2',B.y.toFixed(1))}});
  net.nodes.forEach((n,i)=>net.nEls[i].setAttribute('transform',`translate(${n.p.x.toFixed(1)},${n.p.y.toFixed(1)})`));
}
function step(){
  const ns=net.nodes,n=ns.length,W=net.W,H=net.H;if(!n||!W){net.alpha=0;return}
  const k=Math.sqrt(W*H/n)*.5,t=Math.max(1.5,net.alpha*W/14);
  for(const a of ns){a.vx=0;a.vy=0}
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=ns[i].p,b=ns[j].p;let dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy)||.1;const f=k*k/d;dx/=d;dy/=d;ns[i].vx+=dx*f;ns[i].vy+=dy*f;ns[j].vx-=dx*f;ns[j].vy-=dy*f}
  for(const e of net.edges){const A=ns[e.a],B=ns[e.b];let dx=A.p.x-B.p.x,dy=A.p.y-B.p.y,d=Math.hypot(dx,dy)||.1;const f=d*d/k*(.6+e.p.sim*2.5);dx/=d;dy/=d;A.vx-=dx*f;A.vy-=dy*f;B.vx+=dx*f;B.vy+=dy*f}
  for(const a of ns){if(a===net.drag)continue;const g=a.deg?.32:.4;a.vx+=(W/2-a.p.x)*g;a.vy+=(H/2-a.p.y)*g*2.2;
    const d=Math.hypot(a.vx,a.vy)||1,m=Math.min(d,t);a.p.x=Math.min(W-48,Math.max(48,a.p.x+a.vx/d*m));a.p.y=Math.min(H-26,Math.max(40,a.p.y+a.vy/d*m))}
  net.alpha*=.965;
}
function kick(a){net.alpha=Math.max(net.alpha,a);if(!net.raf)net.raf=requestAnimationFrame(loop)}
function loop(){net.raf=0;if(!net.W||ui.view!=='net')return;step();place();if(net.alpha>.02||net.drag)net.raf=requestAnimationFrame(loop)}
function netStyle(){
  if(!net.eEls||!res)return;
  net.edges.forEach((e,i)=>{const c=net.eEls[i].classList;c.toggle('hot',isHot(e.p));c.toggle('sel',keyOf(e.p)===selKey)});
  const hot=new Set(),fol=new Set();
  res.pairs.forEach(p=>{if(isHot(p)){hot.add(p.A.name);hot.add(p.B.name)}if(status(p)==='follow'){fol.add(p.A.name);fol.add(p.B.name)}});
  net.nodes.forEach((n,i)=>{const c=net.nEls[i]&&net.nEls[i].classList;if(!c)return;c.toggle('hotn',hot.has(n.d.name));c.toggle('follow',fol.has(n.d.name));c.toggle('filt',filt.file===n.d.name)});
}
function focusNode(i){
  $('#net').classList.add('focus');const lit=new Set([i]);
  net.edges.forEach((e,j)=>{const on=e.a===i||e.b===i;net.eEls[j].classList.toggle('lit',on);if(on){lit.add(e.a);lit.add(e.b)}});
  net.nEls.forEach((el,j)=>el.classList.toggle('lit',lit.has(j)));
}
const unfocus=()=>$('#net').classList.remove('focus');
function renderGroups(){
  const key=filt.group&&filt.group.join('|');
  $('#groups').innerHTML=net.groups.length?net.groups.map((g,i)=>`<button class="grp${key===g.join('|')?' on':''}" data-g="${i}" type="button"><b>${g.length} files</b><span>${g.map(n=>esc(label(n))).join(', ')}</span></button>`).join('')
    :`<p class="mut">No files are linked at ${opt.link}% or more.</p>`;
}

/* ---------- class map: matrix ---------- */
function drawMatrix(){
  const box=$('#mat'),W=box.clientWidth;if(!W||!res)return;
  const order=[...net.groups.flat(),...res.ok.map(d=>d.name).filter(n=>!net.compOf.has(n))].slice(0,80),n=order.length;
  if(n<2){box.innerHTML='<p class="mut">Need at least two files with enough text to compare.</p>';return}
  const lab=Math.min(170,Math.max(90,W*.24)),cs=Math.max(12,Math.min(36,Math.floor((W-lab-8)/n)));
  let h=`<svg class="mx" width="${lab+n*cs+4}" height="${n*cs+30}">`;
  order.forEach((a,i)=>{
    h+=`<text class="ml" data-row="${i}" x="${lab-8}" y="${30+i*cs+cs/2+4}" text-anchor="end">${i+1}. ${esc(clip(label(a),Math.floor(lab/8)-3))}</text>`;
    if(cs>=18)h+=`<text class="ml" data-col="${i}" x="${lab+i*cs+cs/2}" y="20" text-anchor="middle">${i+1}</text>`;
    order.forEach((b,j)=>{const p=i===j?null:res.map.get(a+'\u0001'+b);
      h+=`<rect class="c${i===j?' dg':''}${p&&isHot(p)?' hc':''}${p&&keyOf(p)===selKey?' sc':''}" x="${lab+j*cs+1}" y="${30+i*cs+1}" width="${cs-2}" height="${cs-2}" rx="3"${p?` data-i="${i}" data-j="${j}" style="fill-opacity:${(.15+p.sim*.85).toFixed(2)}"`:''}/>`})});
  box.innerHTML=h+'</svg>'+(res.ok.length>80?`<p class="mut">Showing 80 of ${res.ok.length} files, linked groups first.</p>`:'');
  box._order=order;
}

/* ---------- class map: spread ---------- */
const HL=44,HR=18,HT=56,HB=34;
function drawHist(){
  const s=$('#hist'),W=s.clientWidth,H=s.clientHeight;if(!W||!res)return;
  if(!res.pairs.length){s.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" class="ax">No pairs share any wording yet.</text>`;return}
  const bins=Array(20).fill(0);res.pairs.forEach(p=>bins[binOf(p)]++);
  const max=Math.max(1,...bins),iw=W-HL-HR,ih=H-HT-HB,bw=iw/20,x=v=>HL+v/100*iw;
  let h='';
  [0,.5,1].forEach(f=>{const y=HT+ih-f*ih;h+=`<line class="gl" x1="${HL}" x2="${W-HR}" y1="${y}" y2="${y}"/><text class="ax" x="${HL-8}" y="${y+4}" text-anchor="end">${Math.round(max*f)}</text>`});
  bins.forEach((c,i)=>{if(!c)return;const bh=Math.max(3,c/max*ih);
    h+=`<rect class="hb${i*5>=opt.thr?' over':''}${filt.bin===i?' on':''}" data-b="${i}" x="${(HL+i*bw+2).toFixed(1)}" y="${(HT+ih-bh).toFixed(1)}" width="${Math.max(2,bw-4).toFixed(1)}" height="${bh.toFixed(1)}" rx="3"/>`;
    if(bw>22)h+=`<text class="ax" x="${HL+i*bw+bw/2}" y="${HT+ih-bh-6}" text-anchor="middle">${c}</text>`});
  (W<520?[0,50,100]:[0,25,50,75,100]).forEach(v=>h+=`<text class="ax" x="${x(v)}" y="${H-12}" text-anchor="middle">${v}%</text>`);
  const tx=x(opt.thr),flip=tx>W-190;
  h+=`<line class="th" x1="${tx}" x2="${tx}" y1="${HT-34}" y2="${HT+ih}"/><circle class="thh" cx="${tx}" cy="${HT-34}" r="10"/><text class="thl" x="${tx+(flip?-16:16)}" y="${HT-29}" text-anchor="${flip?'end':'start'}">Worth a look from ${opt.thr}%</text>`;
  s.innerHTML=h;
}

/* ---------- map switching ---------- */
const HINTS={net:'Each dot is a student. Lines join files that share wording; thicker means more alike. Drag dots to untangle, hover to see links, click a dot to list its pairs, click a line to compare.',
  mat:'Each square is one pair. Darker means more alike; red is worth a look. Hover for the score and click to compare.',
  hist:'How alike every pair is. Drag the red line to set what counts as worth a look. Click a bar to list just those pairs.'};
function drawMap(rebuild){
  if(document.getElementById('map').hidden)return;
  $$('.mtabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===ui.view));
  $('#pNet').hidden=ui.view!=='net';$('#pMat').hidden=ui.view!=='mat';$('#pHist').hidden=ui.view!=='hist';
  $('#hint').textContent=HINTS[ui.view];$('#legend').hidden=ui.view==='hist';
  if(!res)return;
  if(ui.view==='net'){if(rebuild||net.stale)buildNet();else{place();kick(.05)}}
  else if(ui.view==='mat')drawMatrix();else drawHist();
}

/* ---------- events ---------- */
async function walk(en,path,out){
  if(en.isFile){const f=await new Promise((r,j)=>en.file(r,j));out.push({f,path:path+f.name})}
  else if(en.isDirectory){const rd=en.createReader();let batch;do{batch=await new Promise((r,j)=>rd.readEntries(r,j));for(const c of batch)await walk(c,path+en.name+'/',out)}while(batch.length)}
}
const ov=$('#ov');let depth=0;
const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
window.addEventListener('dragenter',e=>{if(hasFiles(e)){depth++;ov.hidden=false}});
window.addEventListener('dragleave',()=>{depth=Math.max(0,depth-1);if(!depth)ov.hidden=true});
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',async e=>{
  e.preventDefault();depth=0;ov.hidden=true;if(!hasFiles(e))return;
  const ens=[...e.dataTransfer.items].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean),files=[...e.dataTransfer.files];
  let list=[];
  try{if(ens.length)for(const en of ens)await walk(en,'',list);else list=files.map(f=>({f,path:f.name}))}catch(err){list=files.map(f=>({f,path:f.name}))}
  ingest(list);
});
for(const id of ['#fDir','#fFiles'])$(id).addEventListener('change',e=>{ingest([...e.target.files].map(f=>({f,path:f.webkitRelativePath||f.name})));e.target.value=''});
$('#bSample').addEventListener('click',()=>{loadSample();toast('Sample class loaded');toResults()});
$('#sum').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const g=b.dataset.go;
  if(g==='aside'){const a=$('#aside');a.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'});a.classList.remove('flash');void a.offsetWidth;a.classList.add('flash');return}
  filt.tab=g;applyFilter();$('.list').scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})});

$('#pairs').addEventListener('click',e=>{const b=e.target.closest('.row');if(b)showPair(res.pairs[+b.dataset.r],true)});
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b){filt.tab=b.dataset.t;applyFilter()}});
$('#pills').addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;filt[b.dataset.x]=null;applyFilter()});
$('#q').addEventListener('input',()=>{shown=60;renderList()});
$('#sort').addEventListener('change',e=>{filt.sort=e.target.value;renderList()});
$('#bMore').addEventListener('click',()=>{shown+=60;renderList()});
const view=$('#view');
view.addEventListener('click',e=>{
  const t=e.target;
  const ne=t.closest('[data-ne]');if(ne){editNote(ne.dataset.ne);return}
  const nd=t.closest('[data-nd]');if(nd){deleteNote(nd.dataset.nd,nd);return}
  if(t.closest('#bNoteX')){resetNoteForm();renderNotes();return}
  const m=t.closest('[data-m]');if(m){jump(m.dataset.m);return}
  const s=t.closest('[data-s]');if(s){setDecision(s.dataset.s);return}
  if(t.closest('#pPrev'))stepPassage(-1);else if(t.closest('#pNext'))stepPassage(1);
  else if(t.closest('#bKeys'))toggleKeys();
  else{const r=t.closest('.rail');if(r){const pane=$('#'+r.dataset.for),b=r.getBoundingClientRect();pane.scrollTo({top:(e.clientY-b.top)/b.height*pane.scrollHeight-pane.clientHeight/2,behavior:RM?'auto':'smooth'})}}
});
view.addEventListener('change',e=>{
  if(e.target.id==='tDim'){ui.dim=e.target.checked;$('#papers').classList.toggle('dim',ui.dim);store('simui',ui)}
  if(e.target.id==='tSync'){ui.sync=e.target.checked;store('simui',ui);toast(ui.sync?'Papers scroll together':'Papers scroll on their own')}
});
view.addEventListener('input',e=>{if(e.target.id==='note'){const b=$('#bAddNote');if(b)b.disabled=!e.target.value.trim()}});
view.addEventListener('submit',e=>{if(e.target.id==='noteForm'){e.preventDefault();submitNote()}});
view.addEventListener('keydown',e=>{if(e.target.id!=='note')return;
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submitNote()}
  else if(e.key==='Escape'&&editId){e.stopPropagation();resetNoteForm();renderNotes()}});
view.addEventListener('mouseover',e=>{const m=e.target.closest('mark');if(!m)return;$$(`#view mark[data-m="${m.dataset.m}"]`).forEach(x=>x.classList.add('hl'))});
view.addEventListener('mouseout',e=>{const m=e.target.closest('mark');if(!m)return;$$('#view mark.hl').forEach(x=>x.classList.remove('hl'))});

$('.mtabs').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;ui.view=b.dataset.v;store('simui',ui);hideTip();drawMap(false)});
$('#groups').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;const g=net.groups[+b.dataset.g];filt.group=filt.group&&filt.group.join('|')===g.join('|')?null:g;applyFilter()});

const ns=$('#net');
ns.addEventListener('pointerdown',e=>{const g=e.target.closest('g.n');if(!g)return;net.drag=net.nodes[+g.dataset.n];net.moved=false;net.sx=e.clientX;net.sy=e.clientY;ns.setPointerCapture(e.pointerId);hideTip();kick(.25)});
ns.addEventListener('pointermove',e=>{
  if(net.drag){const r=ns.getBoundingClientRect();if(Math.hypot(e.clientX-net.sx,e.clientY-net.sy)>4)net.moved=true;net.drag.p.x=Math.min(r.width-20,Math.max(20,e.clientX-r.left));net.drag.p.y=Math.min(r.height-14,Math.max(24,e.clientY-r.top));kick(.25);return}
  const g=e.target.closest('g.n'),h=e.target.closest('line.hit');
  if(g){const i=+g.dataset.n,n=net.nodes[i];focusNode(i);const top=net.edges.filter(x=>x.a===i||x.b===i).sort((a,b)=>b.p.sim-a.p.sim)[0];
    showTip(`<b>${esc(short(n.d.name))}</b><br>${n.deg?`Linked to ${n.deg} file${n.deg===1?'':'s'}. Closest: ${esc(short(top.a===i?top.p.B.name:top.p.A.name))}, ${pct(top.p.sim)}%`:'No strong links'}<br>Click to list its pairs`,e.clientX,e.clientY)}
  else if(h){const p=net.edges[+h.dataset.e].p;unfocus();showTip(`<b>${esc(short(p.A.name))} and ${esc(short(p.B.name))}</b><br>${pct(p.sim)}% alike. Click to compare`,e.clientX,e.clientY)}
  else{unfocus();hideTip()}
});
ns.addEventListener('pointerup',e=>{
  const d=net.drag;net.drag=null;
  if(d&&!net.moved){filt.file=filt.file===d.d.name?null:d.d.name;applyFilter();toast(filt.file?`Showing pairs with ${short(d.d.name)}`:'Showing all pairs');return}
  if(!d){const h=e.target.closest('line.hit');if(h)showPair(net.edges[+h.dataset.e].p,true)}
});
ns.addEventListener('pointerleave',()=>{if(!net.drag){unfocus();hideTip()}});

const mat=$('#mat');
mat.addEventListener('mousemove',e=>{
  const r=e.target.closest('rect[data-i]');$$('#mat .ml.on').forEach(x=>x.classList.remove('on'));
  if(!r){hideTip();return}
  const o=mat._order,i=+r.dataset.i,j=+r.dataset.j,p=res.map.get(o[i]+'\u0001'+o[j]);
  $$(`#mat [data-row="${i}"],#mat [data-col="${j}"],#mat [data-row="${j}"]`).forEach(x=>x.classList.add('on'));
  showTip(`<b>${esc(short(o[i]))} and ${esc(short(o[j]))}</b><br>${pct(p.sim)}% alike${isHot(p)?', worth a look':''}. Click to compare`,e.clientX,e.clientY);
});
mat.addEventListener('mouseleave',hideTip);
mat.addEventListener('click',e=>{const r=e.target.closest('rect[data-i]');if(!r)return;const o=mat._order;showPair(res.map.get(o[+r.dataset.i]+'\u0001'+o[+r.dataset.j]),true)});

const hs=$('#hist');let hDrag=false;
const hval=e=>{const r=hs.getBoundingClientRect();return{px:e.clientX-r.left,iw:r.width-HL-HR}};
hs.addEventListener('pointerdown',e=>{if(!res||!res.pairs.length)return;const{px,iw}=hval(e),tx=HL+opt.thr/100*iw;
  if(Math.abs(px-tx)<18||e.target.closest('.thh')){hDrag=true;hs.setPointerCapture(e.pointerId);hideTip();return}
  const b=Math.floor((px-HL)/iw*20);if(b>=0&&b<20){filt.bin=filt.bin===b?null:b;applyFilter()}});
hs.addEventListener('pointermove',e=>{
  if(!res||!res.pairs.length)return;const{px,iw}=hval(e);
  if(hDrag){const v=Math.min(95,Math.max(5,Math.round((px-HL)/iw*20)*5));if(v!==opt.thr){opt.thr=v;$('#sThr').value=v;$('#oThr').textContent=v+'%';refreshHot()}return}
  const tx=HL+opt.thr/100*iw;hs.style.cursor=Math.abs(px-tx)<18?'ew-resize':'pointer';
  const b=Math.floor((px-HL)/iw*20);$$('#hist .hb').forEach(x=>x.classList.toggle('hv',+x.dataset.b===b));
  if(b>=0&&b<20&&Math.abs(px-tx)>=18){const c=res.pairs.filter(p=>binOf(p)===b).length;showTip(`<b>${b*5}–${b*5+5}% alike</b><br>${c} pair${c===1?'':'s'}${c?'. Click to list them':''}`,e.clientX,e.clientY)}else hideTip();
});
hs.addEventListener('pointerup',()=>{if(hDrag){hDrag=false;store('simchk',opt);toast(`Worth a look from ${opt.thr}%`)}});
hs.addEventListener('pointerleave',()=>{if(!hDrag){hideTip();$$('#hist .hb.hv').forEach(x=>x.classList.remove('hv'))}});

if('ResizeObserver' in window){
  const ro=new ResizeObserver(()=>{
    if($('#map').hidden){rails();return}
    if(ui.view==='net'){const W=ns.clientWidth,H=ns.clientHeight;if(!W)return;
      if(net.W&&net.H&&!net.stale){const fx=W/net.W,fy=H/net.H;for(const p of net.pos.values()){p.x*=fx;p.y*=fy}net.W=W;net.H=H;place()}else if(res)buildNet()}
    else if(ui.view==='mat')drawMatrix();else drawHist();
    rails();
  });
  [$('#pNet'),$('#pMat'),$('#pHist'),view].forEach(el=>ro.observe(el));
}

function toggleKeys(force){const k=$('#keys');k.hidden=force!=null?!force:!k.hidden}
$('#bKeysX').addEventListener('click',()=>toggleKeys(false));
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Escape'){toggleKeys(false);if(filt.file||filt.group||filt.bin!=null){filt.file=filt.group=filt.bin=null;applyFilter()}if(e.target.id==='q')e.target.blur();return}
  if(e.target.closest('input,textarea,select'))return;
  const k=e.key.toLowerCase();
  if(k==='j'||(k==='arrowdown'&&e.target.closest('#pairs'))){movePair(1);e.preventDefault()}
  else if(k==='k'||(k==='arrowup'&&e.target.closest('#pairs'))){movePair(-1);e.preventDefault()}
  else if(k==='n')stepPassage(1);else if(k==='p')stepPassage(-1);
  else if(k==='f')setDecision('follow');else if(k==='c')setDecision('clear');else if(k==='u')setDecision('open');
  else if(k==='/'){$('#q').focus();e.preventDefault()}else if(e.key==='?')toggleKeys();
});

const sK=$('#sK'),sMin=$('#sMin'),sThr=$('#sThr'),sCommon=$('#sCommon'),sTpl=$('#sTpl'),sLink=$('#sLink');
function fill(){sK.value=opt.k;sMin.value=opt.min;sThr.value=opt.thr;sCommon.checked=opt.common;sTpl.value=opt.tpl;sLink.value=opt.link;$('#oK').textContent=opt.k+' words';$('#oThr').textContent=opt.thr+'%';$('#oLink').textContent=opt.link+'%'}
function upd(e){
  opt.k=+sK.value;opt.min=Math.max(1,Math.round(+sMin.value)||1);opt.thr=+sThr.value;opt.common=sCommon.checked;opt.tpl=sTpl.value;
  $('#oK').textContent=opt.k+' words';$('#oThr').textContent=opt.thr+'%';store('simchk',opt);
  clearTimeout(timer);timer=setTimeout(e.target===sThr?refreshHot:run,e.target===sThr?0:180);
}
[sK,sMin,sThr,sCommon,sTpl].forEach(el=>el.addEventListener('input',upd));
sLink.addEventListener('input',()=>{opt.link=+sLink.value;$('#oLink').textContent=opt.link+'%';store('simchk',opt);if(!res)return;graph();drawMap(true)});
$('#bReset').addEventListener('click',()=>{Object.assign(opt,DEF);fill();store('simchk',opt);run();toast('Settings reset')});

fill();loadSample();
}

{
const q=s=>document.querySelector(s);
q('#bSample2').addEventListener('click',()=>q('#bSample').click());
document.querySelectorAll('.feat[data-to]').forEach(b=>b.addEventListener('click',()=>{const t=q(b.dataset.to);if(t)t.scrollIntoView({block:'start'})}));
const links=[...document.querySelectorAll('.links a')];
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))},{rootMargin:'-40% 0px -55% 0px'});
['check','pairsec','how'].forEach(id=>{const el=q('#'+id);if(el)io.observe(el)})}
}

{const r=document.documentElement,b=document.getElementById('bTheme');
const set=t=>{r.dataset.theme=t;r.style.setProperty('color-scheme',t,'important');b.setAttribute('aria-label',t==='dark'?'Switch to light mode':'Switch to dark mode');b.title=b.getAttribute('aria-label');try{localStorage.setItem('simtheme',t)}catch(e){}};
set(r.dataset.theme);b.addEventListener('click',()=>set(r.dataset.theme==='dark'?'light':'dark'));}
