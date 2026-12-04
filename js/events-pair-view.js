/* Clicks, typing and hovering in the pair view and notes */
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
