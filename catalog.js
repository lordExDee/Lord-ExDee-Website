/* Lord ExDee catalogue: shows whatever is published in the products table.
   Upload and publish from the Queen ExDee app and it appears here, no code changes.
   If nothing is published yet (or the request fails) the page keeps its built-in listings. */
(() => {
  'use strict';
  const BASE = 'https://yisczmlkgxbetigmasne.supabase.co';
  const KEY = 'sb_publishable_eqXbVW4GPFLt2SgEEjEiGA_B1baOaY_';
  const box = document.querySelector('[data-catalog]');
  if (!box) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const media = p => BASE + '/storage/v1/object/public/product-media/' + String(p).split('/').map(encodeURIComponent).join('/');
  const money = (n, cur) => (cur === 'USD' || !cur ? '$' : esc(cur) + ' ') + Number(n).toFixed(Number(n) % 1 ? 2 : 0);
  const cols = 'id,title,description,beat_type,bpm,musical_key,cover_image_path,preview_path,price_mp3,price_wav,price_unlimited,currency';
  const url = BASE + '/rest/v1/products?select=' + cols + '&status=eq.published&category=eq.' + encodeURIComponent(box.dataset.catalog) + '&order=created_at.desc&limit=60';

  const tierNames = [['BASIC LICENCE', 'price_mp3', 'MP3 lease for independent releases.'], ['WAV LICENCE', 'price_wav', 'High-quality WAV lease.'], ['UNLIMITED LICENCE', 'price_unlimited', 'Expanded usage licence.']];

  function beatCard(p) {
    const meta = [p.beat_type, p.bpm ? p.bpm + ' BPM' : '', p.musical_key].filter(Boolean).map(v => '<span>' + esc(v) + '</span>').join('');
    const tiers = tierNames.filter(t => p[t[1]] != null)
      .map(t => '<div class="licenseOption"><strong>' + t[0] + '</strong><b>' + money(p[t[1]], p.currency) + '</b><p>' + t[2] + '</p></div>').join('');
    const prices = tierNames.map(t => p[t[1]]).filter(v => v != null).map(Number);
    const from = prices.length ? Math.min.apply(null, prices) : null;
    const cover = p.cover_image_path ? ' hasImg" style="background-image:url(\'' + media(p.cover_image_path) + '\')' : '';
    return '<article class="beatRow"><div class="beatCover' + cover + '">' +
      '<button class="playBtn" type="button" aria-label="Play preview of ' + esc(p.title) + '"' + (p.preview_path ? ' data-src="' + media(p.preview_path) + '"' : ' disabled') + '><span></span></button></div>' +
      '<div class="beatInfo"><h3>' + esc(p.title) + '</h3><div class="beatMeta">' + meta + '</div>' +
      (p.preview_path ? '' : '<p class="beatNote">Audio preview coming soon</p>') + '</div>' +
      (tiers ? '<div class="beatBuy"><div><small>FROM</small><span class="price">' + (from === 0 ? 'FREE' : money(from, p.currency)) + '</span></div><button class="buyBtn licBtn" type="button" aria-expanded="false">Licences</button></div>' +
        '<div class="beatLic" hidden>' + tiers + '<p class="licNote">Checkout will be enabled when payment details are connected.</p></div>' : '') +
      '</article>';
  }

  function kitCard(p, i) {
    const first = [p.price_mp3, p.price_wav, p.price_unlimited].find(v => v != null);
    const price = first == null || Number(first) === 0 ? 'FREE' : money(first, p.currency);
    const cover = '<div class="kitCover' + (p.cover_image_path ? ' hasImg" style="background-image:url(\'' + media(p.cover_image_path) + '\')' : '') + '">' + (p.cover_image_path ? '' : '♛') + '</div>';
    return '<article class="kitCard"><span class="cardIndex">' + String(i + 1).padStart(2, '0') + ' / PACK</span>' + cover +
      '<h3>' + esc(p.title) + '</h3><p>' + esc(p.description || '') + '</p>' +
      (p.preview_path ? '<audio controls preload="none" src="' + media(p.preview_path) + '" style="width:100%"></audio>' : '') +
      '<div class="cardBottom"><span class="price">' + price + '</span><a class="buyBtn" href="shop.html">Get it ↗</a></div></article>';
  }

  fetch(url, { headers: { apikey: KEY } })
    .then(r => (r.ok ? r.json() : []))
    .then(rows => {
      if (!Array.isArray(rows) || !rows.length) return;
      box.innerHTML = rows.map((p, i) => (box.dataset.catalog === 'beat' ? beatCard(p) : kitCard(p, i))).join('');
    })
    .catch(() => {});
})();
