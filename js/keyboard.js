/* Keyboard shortcuts */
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
