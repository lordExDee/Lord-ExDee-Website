/* Full-screen looping video behind every page. No overlays or controls. */
(() => {
'use strict';
const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

/* Page -> footage. The first URL that loads wins; later ones are fallbacks.
   To use your own clip: 'page.html': ['assets/video/x.mp4', ...V(id)]. */
const V = (id, ext = 'mp4') => [
  `https://assets.mixkit.co/videos/${id}/${id}-720.${ext}`,
  `https://assets.mixkit.co/videos/${id}/${id}-360.${ext}`
];
const VIDEO_MAP = {
  'index.html':            V(42802), /* producer at the console, wide room shot */
  'beats.html':            ['assets/video/beats.mp4', ...V(45566)], /* generated 3D synth + fallback */
  'drumkits.html':         V(41315), /* purple drum kit close-up */
  'mixing.html':           V(42801), /* engineer at large mixer + DAW screen */
  'tutorials.html':        V(42827), /* keys player jamming on synth */
  'marketplace.html':      V(32389), /* purple LED mixer matrix close-up */
  'presets.html':          V(25242), /* fingers twisting hardware knobs */
  'producers.html':        V(42805), /* drummer in warm studio light */
  'creator-dashboard.html':V(34076), /* subtle neon abstract loop */
  'studio-preview.html':   V(42801),
  'shop.html':             V(32389),
  'artist-dashboard.html':  V(34076),
  'seller-dashboard.html': V(34076),
  'signup.html':           V(32389),
  'pricing.html':          V(32389),
  'settings.html':          V(45566),
  'login.html':            V(42802),
  'sell.html':             V(32389),
  'store.html':            V(42802),
  'checkout.html':         V(32389)
};
const urls = VIDEO_MAP[page] || V(42802);

const video = document.createElement('video');
video.id = 'bgVideo';
video.muted = true;
video.loop = true;
video.autoplay = !reduced;      /* reduced motion: show a still frame */
video.playsInline = true;
video.setAttribute('playsinline', '');
video.setAttribute('aria-hidden', 'true');
video.preload = 'auto';
/* The still image behind (see video-bg.css) shows at once; fade the clip in over it. */
video.addEventListener(reduced ? 'loadeddata' : 'playing', () => video.classList.add('ready'), { once: true });
let i = 0;
video.addEventListener('error', () => { if (i < urls.length - 1) video.src = urls[++i]; });
video.src = urls[0];
document.documentElement.insertBefore(video, document.body);  /* outside body, so it stays screen-sized */
if (!reduced) video.play().catch(() => {});
})();
