/* Comparing every pair of files and finding shared passages */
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
