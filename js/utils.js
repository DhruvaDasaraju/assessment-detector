/* Small helpers: DOM lookups, escaping, storage, text tokenising and pair labels */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=x=>Math.round(x*100);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const CODE=new Set('py java c cpp cc h hpp cs js mjs ts jsx tsx go rb rs kt swift php m r sql html css scss scala sh'.split(' '));
const BLOCK=new Set('doc pages png jpg jpeg gif webp heic bmp zip rar 7z gz xlsx xls pptx ppt key mp3 mp4 mov wav exe dll class jar o pyc'.split(' '));
const DEF={k:5,min:30,thr:30,common:true,tpl:'',link:20};
const load=(k,d)=>{try{return Object.assign(d,JSON.parse(localStorage.getItem(k)||'{}'))}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const tokenize=text=>{const t=[],re=/[\p{L}\p{M}\p{N}_]+/gu;let m;while((m=re.exec(text)))t.push({w:m[0].toLowerCase(),s:m.index,e:m.index+m[0].length});return t};
const makeDoc=(name,text)=>({name,text,toks:tokenize(text),code:CODE.has((name.split('.').pop()||'').toLowerCase())});
const keyOf=p=>p.A.name+'\u0001'+p.B.name;
const isHot=p=>!p.weak&&pct(p.sim)>=opt.thr;
const short=n=>n.split('/').pop();
const label=n=>short(n).replace(/\.[^.]+$/,'');
const clip=(s,n)=>s.length>n?s.slice(0,Math.max(1,n-1))+'…':s;
const status=p=>(dec[keyOf(p)]||{}).s||'open';
const binOf=p=>Math.min(19,Math.floor(pct(p.sim)/5));
