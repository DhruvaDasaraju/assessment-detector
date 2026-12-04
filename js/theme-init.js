/* Apply the saved or system theme before the page paints, so it never flashes the wrong colours. */
{const r=document.documentElement;let t;try{t=localStorage.getItem('simtheme')}catch(e){}
if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';r.dataset.theme=t;r.style.setProperty('color-scheme',t,'important');}
