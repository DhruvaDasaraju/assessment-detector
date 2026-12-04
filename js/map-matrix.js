/* Similarity map: matrix view */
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
