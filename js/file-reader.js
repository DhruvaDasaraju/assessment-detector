/* Reading .txt, .docx, .odt, .rtf and PDF files in the browser */
/* ---------- reading files ---------- */
const CDN='https://cdnjs.cloudflare.com/ajax/libs/',libs={};
function lib(path,get){return libs[path]||(libs[path]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=CDN+path;s.onload=()=>{const v=get();v?ok(v):no(new Error('lib'))};s.onerror=()=>{delete libs[path];no(new Error('lib'))};document.head.appendChild(s)}))}
const loadZip=()=>lib('jszip/3.10.1/jszip.min.js',()=>window.JSZip);
async function loadPdf(){
  // the worker runs on the page itself: the viewer only allows workers from the page's own files
  await lib('pdf.js/3.11.174/pdf.worker.min.js',()=>window.pdfjsWorker);
  const P=await lib('pdf.js/3.11.174/pdf.min.js',()=>window.pdfjsLib);
  P.GlobalWorkerOptions.workerSrc=CDN+'pdf.js/3.11.174/pdf.worker.min.js';return P;
}
const unxml=t=>t.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&amp;/g,'&');
async function readDocx(f){
  const Z=await loadZip(),z=await Z.loadAsync(await f.arrayBuffer()),x=z.file('word/document.xml');if(!x)throw new Error('docx');
  return unxml((await x.async('string')).replace(/<\/w:p>/g,'\n').replace(/<w:tab\/>/g,'\t').replace(/<w:br\/>/g,'\n'));
}
async function readOdt(f){
  const Z=await loadZip(),z=await Z.loadAsync(await f.arrayBuffer()),x=z.file('content.xml');if(!x)throw new Error('odt');
  return unxml((await x.async('string')).replace(/<\/text:(p|h)>/g,'\n').replace(/<text:tab\/>/g,'\t').replace(/<text:line-break\/>/g,'\n').replace(/<text:s\/>/g,' '));
}
async function readPdf(f){
  const P=await loadPdf(),doc=await P.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;let out='';
  for(let i=1;i<=doc.numPages;i++){const c=await (await doc.getPage(i)).getTextContent();for(const it of c.items)if('str' in it)out+=it.str+(it.hasEOL?'\n':' ');out+='\n\n'}
  doc.destroy();return out;
}
const readRtf=t=>t.replace(/\\par[d]?/g,'\n').replace(/\{\\\*[^{}]*\}/g,'').replace(/\\'([0-9a-f]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\[a-z]+-?\d* ?/gi,'').replace(/[{}]/g,'');
const setSrc=t=>{$('#src').textContent=t};
async function ingest(list){
  list=list.filter(x=>{const b=x.path.split('/').pop();return !(b.startsWith('.')||b==='Thumbs.db'||b==='desktop.ini'||x.path.includes('__MACOSX/'))});
  if(!list.length){setSrc('No files found there. Try choosing the folder again.');return}
  const segs=list.map(x=>x.path.split('/')),top=segs.every(s=>s.length>1&&s[0]===segs[0][0]);
  const out=[];let n=0;
  for(const {f,path} of list){
    n++;if(n%5===0||n===list.length)setSrc(`Reading ${n} of ${list.length} files…`);
    const name=top?path.split('/').slice(1).join('/'):path,base=name.split('/').pop();
    const ext=base.includes('.')?base.split('.').pop().toLowerCase():'';
    if(BLOCK.has(ext)){out.push({name,skip:ext==='doc'?'Old Word .doc files can\'t be read here. Save as .docx or PDF.':`.${ext} files can't be read here. Save as .txt, .docx or PDF.`});continue}
    try{
      let text;
      if(ext==='docx')text=await readDocx(f);
      else if(ext==='odt')text=await readOdt(f);
      else if(ext==='pdf'){text=await readPdf(f);if(!tokenize(text).length){out.push({name,skip:'No text found in this PDF. It may be a scan or a photo.'});continue}}
      else{
        if(f.size>5e6){out.push({name,skip:'Larger than 5 MB, so probably not a text submission.'});continue}
        text=await f.text();
        if(text.slice(0,4000).includes('\u0000')){out.push({name,skip:'Not a text file.'});continue}
      }
      if(ext==='rtf')text=readRtf(text);
      out.push(makeDoc(name,text));
    }catch(e){out.push({name,skip:e&&e.message==='lib'?'The reader for this file type could not load. Check your internet connection and try again.':ext==='docx'?'This Word file could not be opened.':ext==='pdf'?'This PDF could not be opened. It may be password-protected.':'Could not be read.'})}
  }
  // two files with the same name (e.g. dropped from different places) would share one key and overwrite each other's results
  const used=new Set();
  for(const d of out){if(!used.has(d.name)){used.add(d.name);continue}
    const m=d.name.match(/^(.*?)(\.[^./]*)?$/);let i=2,n;do n=`${m[1]} (${i++})${m[2]||''}`;while(used.has(n));used.add(n);d.name=n}
  out.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
  docs=out;isSample=false;fresh();toast(`${out.length} file${out.length===1?'':'s'} loaded`);toResults();
}
function toResults(){const t=$('#pairsec');if(t)t.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}
function loadSample(){
  docs=SAMPLE.map(([n,t])=>makeDoc(n,t)).concat([{name:'jamie.jpg',skip:".jpg files can't be read here. Save as .txt, .docx or PDF."}]);
  isSample=true;fresh();
}
function fresh(){selKey=null;shown=60;Object.assign(filt,{tab:'all',file:null,group:null,bin:null});$('#q').value='';net.pos.clear();run()}
