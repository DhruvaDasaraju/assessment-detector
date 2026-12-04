/* Similarity map: network view */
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
