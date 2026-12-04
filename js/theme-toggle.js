/* Light/dark theme button */
{const r=document.documentElement,b=document.getElementById('bTheme');
const set=t=>{r.dataset.theme=t;r.style.setProperty('color-scheme',t,'important');b.setAttribute('aria-label',t==='dark'?'Switch to light mode':'Switch to dark mode');b.title=b.getAttribute('aria-label');try{localStorage.setItem('simtheme',t)}catch(e){}};
set(r.dataset.theme);b.addEventListener('click',()=>set(r.dataset.theme==='dark'?'light':'dark'));}
