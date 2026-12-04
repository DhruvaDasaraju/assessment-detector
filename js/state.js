/* App state: settings, decisions and notes (saved in the browser), loaded files and filters */
const opt=load('simchk',{...DEF}),ui=load('simui',{dim:false,sync:false,view:'net'}),dec=load('simdec',{});
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
// older versions kept one note as a plain string in .n; move it into the notes list
for(const k of Object.keys(dec)){const o=dec[k];if(!o||typeof o!=='object'){delete dec[k];continue}
  if(!Array.isArray(o.notes))o.notes=[];if(typeof o.n==='string'&&o.n.trim())o.notes.push({id:nid(),t:o.n.trim(),at:Date.now()});delete o.n;
  if(!['open','follow','clear'].includes(o.s))o.s='open';if(o.s==='open'&&!o.notes.length)delete dec[k]}
const notesOf=p=>(p&&(dec[keyOf(p)]||{}).notes)||[];
const tidy=k=>{const o=dec[k];if(o&&o.s==='open'&&!(o.notes&&o.notes.length))delete dec[k]};
const when=t=>{try{return new Date(t).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}catch(e){return ''}};
let editId=null;
let docs=[],res=null,selKey=null,cur=null,ms=[],mi=-1,shown=60,isSample=false,timer=0;
const filt={tab:'all',file:null,group:null,bin:null,sort:'sim'};
