/* Shared lightweight motion and navigation effects for Lord ExDee pages. */
(()=>{'use strict';
if(window.__lordExDeeMotionLoaded)return;window.__lordExDeeMotionLoaded=true;
document.documentElement.classList.add('lx-shared-ui-ready','lx-motion-ready');
const css=document.createElement('link');css.rel='stylesheet';css.href='animations.css';document.head.appendChild(css);
const revealSelector='main>section,main section,.homeSection,.producerSection,.featureCard,.beatCard,.kitCard,.mixCard,.shopItem,.mp-card,.academyCard,.innerHero,.pageHeader';
const nodes=[...document.querySelectorAll(revealSelector)].filter((el,i,a)=>a.indexOf(el)===i);
nodes.forEach((el,i)=>{if(!el.classList.contains('fadeUp'))el.classList.add('lx-reveal');if(i%4)el.dataset.lxDelay=String(i%4)});
if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('lx-visible');observer.unobserve(entry.target)}}),{threshold:.08,rootMargin:'0px 0px -35px 0px'});
 nodes.forEach(el=>{if(el.classList.contains('lx-reveal'))observer.observe(el);else el.classList.add('lx-visible')});
}else nodes.forEach(el=>el.classList.add('lx-visible'));
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href]');if(!link)return;
 if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target||link.hasAttribute('download'))return;
 const url=new URL(link.href,location.href);
 if(url.origin!==location.origin||!url.pathname.endsWith('.html')||url.pathname===location.pathname)return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 event.preventDefault();document.body.classList.add('lx-page-exit');setTimeout(()=>location.assign(url.href),170);
});
})();