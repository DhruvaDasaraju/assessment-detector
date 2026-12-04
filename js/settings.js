/* Settings panel */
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
