/* Similarity map: spread (histogram) view */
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
