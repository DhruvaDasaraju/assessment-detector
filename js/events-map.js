/* Mouse and touch on the map views, and resizing */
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
