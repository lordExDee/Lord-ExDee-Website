/* Motion layer: scroll reveals, 3D card tilt, hero spotlight, scroll progress and the 3D crown.
   Everything is skipped for visitors who prefer reduced motion, and content stays visible if this fails. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Scroll progress bar
  if (!reduced) {
    const bar = document.createElement('div');
    bar.className = 'lxProgress';
    document.body.appendChild(bar);
    const upd = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(scrollY / h, 1) : 0) + ')'; };
    addEventListener('scroll', upd, { passive: true }); upd();
  }

  // Scroll reveals
  const SEL = '.sectionHeading,.featureCard,.beatRow,.kitCard,.mixCard,.shopItem,.producerSection>*,.innerHero>*,.introStrip,.innerContent>.sectionHeading';
  if (!reduced && 'IntersectionObserver' in window) {
    root.classList.add('fx-ready');
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('fx-in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    const seen = new WeakSet();
    const scan = scope => scope.querySelectorAll(SEL).forEach((el, i) => {
      if (seen.has(el)) return; seen.add(el);
      el.setAttribute('data-reveal', ''); el.style.setProperty('--d', Math.min(i % 6, 5) * 70 + 'ms'); io.observe(el);
    });
    scan(document);
    document.querySelectorAll('[data-catalog]').forEach(box => new MutationObserver(() => scan(box)).observe(box, { childList: true }));
    setTimeout(() => document.querySelectorAll('[data-reveal]:not(.fx-in)').forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.add('fx-in'); }), 1200);
  }

  // 3D tilt on cards (mouse or pen only, so touch scrolling is never fought)
  if (!reduced && fine) {
    document.addEventListener('pointermove', e => {
      const el = e.target.closest && e.target.closest('.featureCard,.beatRow,.kitCard,.mixCard,.shopItem');
      document.querySelectorAll('.fx-tilting').forEach(o => { if (o !== el) { o.classList.remove('fx-tilting'); o.style.transform = ''; } });
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      el.classList.add('fx-tilting');
      el.style.transform = 'perspective(900px) rotateX(' + (-py * 7).toFixed(2) + 'deg) rotateY(' + (px * 9).toFixed(2) + 'deg) translateZ(6px)';
      el.style.setProperty('--gx', (px + 0.5) * 100 + '%'); el.style.setProperty('--gy', (py + 0.5) * 100 + '%');
    }, { passive: true });
    document.addEventListener('pointerleave', () => document.querySelectorAll('.fx-tilting').forEach(o => { o.classList.remove('fx-tilting'); o.style.transform = ''; }), true);
  }

  // Hero: cursor spotlight and the 3D crown
  const hero = document.querySelector('.heroHome');
  if (hero) {
    if (!reduced && fine) {
      const spot = document.createElement('div'); spot.className = 'lxSpot'; hero.prepend(spot);
      hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); spot.style.setProperty('--mx', e.clientX - r.left + 'px'); spot.style.setProperty('--my', e.clientY - r.top + 'px'); }, { passive: true });
    }
    const visual = hero.querySelector('.heroVisual');
    const canGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
    if (visual && canGL) {
      const go = () => import('./hero3d.js').then(m => m.startHero3D(visual, reduced)).catch(() => {});
      if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 400);
    }
  }
})();
