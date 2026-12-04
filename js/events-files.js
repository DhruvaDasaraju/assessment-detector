/* Drag and drop, file pickers, sample class and the live counts */
/* ---------- events ---------- */
async function walk(en,path,out){
  if(en.isFile){const f=await new Promise((r,j)=>en.file(r,j));out.push({f,path:path+f.name})}
  else if(en.isDirectory){const rd=en.createReader();let batch;do{batch=await new Promise((r,j)=>rd.readEntries(r,j));for(const c of batch)await walk(c,path+en.name+'/',out)}while(batch.length)}
}
const ov=$('#ov');let depth=0;
const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
window.addEventListener('dragenter',e=>{if(hasFiles(e)){depth++;ov.hidden=false}});
window.addEventListener('dragleave',()=>{depth=Math.max(0,depth-1);if(!depth)ov.hidden=true});
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',async e=>{
  e.preventDefault();depth=0;ov.hidden=true;if(!hasFiles(e))return;
  const ens=[...e.dataTransfer.items].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean),files=[...e.dataTransfer.files];
  let list=[];
  try{if(ens.length)for(const en of ens)await walk(en,'',list);else list=files.map(f=>({f,path:f.name}))}catch(err){list=files.map(f=>({f,path:f.name}))}
  ingest(list);
});
for(const id of ['#fDir','#fFiles'])$(id).addEventListener('change',e=>{ingest([...e.target.files].map(f=>({f,path:f.webkitRelativePath||f.name})));e.target.value=''});
$('#bSample').addEventListener('click',()=>{loadSample();toast('Sample class loaded');toResults()});
$('#sum').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const g=b.dataset.go;
  if(g==='aside'){const a=$('#aside');a.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'});a.classList.remove('flash');void a.offsetWidth;a.classList.add('flash');return}
  filt.tab=g;applyFilter();$('.list').scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})});
