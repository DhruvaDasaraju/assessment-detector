/* Adding, editing and deleting notes on a pair */
/* ---------- notes ---------- */
function renderNotes(){
  const ul=$('#noteList');if(!ul||!cur)return;const list=notesOf(cur);
  $('#nCount').textContent=list.length?`(${list.length})`:'';
  ul.innerHTML=list.length?list.slice().reverse().map(n=>`<li${n.id===editId?' class="editing"':''}><p>${esc(n.t)}</p><div class="nmeta"><span>${esc(when(n.at))}${n.ed?' · edited':''}</span><button type="button" class="kb" data-ne="${esc(n.id)}">Edit</button><button type="button" class="kb" data-nd="${esc(n.id)}">Delete</button></div></li>`).join('')
    :'<li class="nnone mut">No notes yet. Write one above and press Add note.</li>';
}
function resetNoteForm(){
  editId=null;const ta=$('#note');if(!ta)return;ta.value='';
  const b=$('#bAddNote');b.textContent='Add note';b.disabled=true;$('#bNoteX').hidden=true;
}
function submitNote(){
  if(!cur)return;const ta=$('#note');if(!ta)return;const t=ta.value.trim();if(!t){ta.focus();return}
  const k=keyOf(cur),o=dec[k]||(dec[k]={s:'open',notes:[]});if(!Array.isArray(o.notes))o.notes=[];
  const old=editId&&o.notes.find(n=>n.id===editId);
  if(old){old.t=t;old.ed=Date.now();toast('Note saved')}else{o.notes.push({id:nid(),t,at:Date.now()});toast('Note added')}
  store('simdec',dec);resetNoteForm();renderNotes();renderTabs();renderList();ta.focus();
}
function editNote(id){
  const n=notesOf(cur).find(x=>x.id===id),ta=$('#note');if(!n||!ta)return;
  editId=id;ta.value=n.t;const b=$('#bAddNote');b.textContent='Save note';b.disabled=false;$('#bNoteX').hidden=false;
  renderNotes();ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);
}
function deleteNote(id,btn){
  if(!cur)return;
  // two clicks to delete, so a stray click can't lose a note
  if(btn.dataset.armed!=='1'){btn.dataset.armed='1';btn.textContent='Click again to delete';btn.classList.add('danger');
    clearTimeout(btn._t);btn._t=setTimeout(()=>{btn.dataset.armed='';btn.textContent='Delete';btn.classList.remove('danger')},3000);return}
  const k=keyOf(cur),o=dec[k];if(!o||!o.notes)return;
  o.notes=o.notes.filter(n=>n.id!==id);if(editId===id)resetNoteForm();
  tidy(k);store('simdec',dec);renderNotes();renderTabs();renderList();toast('Note deleted');
}
function setDecision(s){
  if(!cur)return;const k=keyOf(cur),o=dec[k]||{notes:[]};
  dec[k]={...o,s};tidy(k);
  store('simdec',dec);
  $$('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===s));
  renderTabs();renderList();netStyle();
  toast(s==='follow'?'Marked for follow up':s==='clear'?'Marked cleared':'Back to not reviewed');
}
function movePair(d){
  const list=filtered();if(!list.length)return;
  let i=list.findIndex(p=>keyOf(p)===selKey);i=i<0?0:Math.max(0,Math.min(list.length-1,i+d));
  if(i>=shown){shown=i+1;renderList()}
  showPair(list[i],false);
  const row=$(`.row[data-r="${list[i].rank-1}"]`);if(row){row.scrollIntoView({block:'nearest'});row.focus({preventScroll:true})}
}
