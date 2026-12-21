/* Shared UI: loads the store styles, adds the phone menu button and the beat preview players. */
(() => {
  'use strict';
  document.documentElement.classList.add('lx-shared-ui-ready');

  if (!document.querySelector('link[href="store.css"]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'store.css';
    document.head.appendChild(css);
  }

  // Motion layer (scroll reveals, card tilt, 3D crown on the home page)
  if (!document.querySelector('script[src="fx.js"]')) {
    const fx = document.createElement('script');
    fx.src = 'fx.js';
    fx.defer = true;
    document.head.appendChild(fx);
  }

  // Phone menu button
  const bar = document.querySelector('.navBar');
  const nav = bar && bar.querySelector('nav');
  if (bar && nav && !bar.querySelector('.navToggle')) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'navToggle';
    btn.setAttribute('aria-label', 'Menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span></span>';
    btn.addEventListener('click', () => {
      const open = bar.classList.toggle('navOpen');
      btn.setAttribute('aria-expanded', String(open));
    });
    bar.insertBefore(btn, nav);
  }

  // One preview plays at a time. Audio only starts when the visitor taps play.
  let audio = null;
  let current = null;
  const reset = () => { if (current) current.classList.remove('playing'); current = null; };
  document.addEventListener('click', e => {
    const play = e.target.closest('.playBtn');
    if (play) {
      const src = play.dataset.src;
      if (!src || play.disabled) return;
      if (current === play && audio && !audio.paused) { audio.pause(); reset(); return; }
      if (audio) audio.pause();
      reset();
      audio = new Audio(src);
      audio.addEventListener('ended', reset);
      audio.addEventListener('error', reset);
      current = play;
      play.classList.add('playing');
      audio.play().catch(reset);
      return;
    }
    const lic = e.target.closest('.licBtn');
    if (lic) {
      const row = lic.closest('.beatRow');
      const panel = row && row.querySelector('.beatLic');
      if (!panel) return;
      panel.hidden = !panel.hidden;
      lic.setAttribute('aria-expanded', String(!panel.hidden));
    }
  });
})();
