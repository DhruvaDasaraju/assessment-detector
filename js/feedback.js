/* Tooltips, toast messages and animated counters */
const tip=$('#tip');
function showTip(html,x,y){tip.innerHTML=html;tip.hidden=false;const r=tip.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-r.width-8,x+14))+'px';tip.style.top=Math.max(8,y-r.height-12)+'px'}
const hideTip=()=>{tip.hidden=true};
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1700)}
function count(el,to){const from=+el.dataset.v||0,tok=el._tok=(el._tok||0)+1;el.dataset.v=to;if(RM||from===to){el.textContent=to.toLocaleString();return}const t0=performance.now();const f=t=>{if(el._tok!==tok)return;const k=Math.min(1,(t-t0)/600),v=Math.round(from+(to-from)*(1-(1-k)**3));el.textContent=v.toLocaleString();if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
