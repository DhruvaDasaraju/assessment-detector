/* Clicks and typing in the pairs list */
$('#pairs').addEventListener('click',e=>{const b=e.target.closest('.row');if(b)showPair(res.pairs[+b.dataset.r],true)});
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b){filt.tab=b.dataset.t;applyFilter()}});
$('#pills').addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;filt[b.dataset.x]=null;applyFilter()});
$('#q').addEventListener('input',()=>{shown=60;renderList()});
$('#sort').addEventListener('change',e=>{filt.sort=e.target.value;renderList()});
$('#bMore').addEventListener('click',()=>{shown+=60;renderList()});
