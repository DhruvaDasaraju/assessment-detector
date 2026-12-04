/* Hero buttons and highlighting the current section in the top navigation */
{
const q=s=>document.querySelector(s);
q('#bSample2').addEventListener('click',()=>q('#bSample').click());
document.querySelectorAll('.feat[data-to]').forEach(b=>b.addEventListener('click',()=>{const t=q(b.dataset.to);if(t)t.scrollIntoView({block:'start'})}));
const links=[...document.querySelectorAll('.links a')];
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))},{rootMargin:'-40% 0px -55% 0px'});
['check','pairsec','how'].forEach(id=>{const el=q('#'+id);if(el)io.observe(el)})}
}
