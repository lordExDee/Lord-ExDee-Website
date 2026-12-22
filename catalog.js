/* Lord ExDee catalogue: displays only products published from the Creator Dashboard. */
(() => {
  'use strict';
  const BASE = 'https://yisczmlkgxbetigmasne.supabase.co';
  const KEY = 'sb_publishable_eqXbVW4GPFLt2SgEEjEiGA_B1baOaY_';
  const box = document.querySelector('[data-catalog]');
  if (!box) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const media = p => BASE + '/storage/v1/object/public/product-media/' + String(p).split('/').map(encodeURIComponent).join('/');
  const money = (n, cur) => (cur === 'USD' || !cur ? '$' : esc(cur) + ' ') + Number(n).toFixed(Number(n) % 1 ? 2 : 0);
  const cols = 'id,producer_name,title,description,beat_type,bpm,musical_key,cover_image_path,preview_path,price_mp3,price_wav,price_unlimited,currency';
  const url = BASE + '/rest/v1/products?select=' + cols + '&status=eq.published&category=eq.' + encodeURIComponent(box.dataset.catalog) + '&order=created_at.desc&limit=60';

  function beatCard(p) {
    const meta = [p.producer_name ? 'by ' + p.producer_name : '', p.beat_type, p.bpm ? p.bpm + ' BPM' : '', p.musical_key].filter(Boolean).map(esc).join(' — ');
    const tiers = [['BASIC LICENCE', p.price_mp3, 'MP3 lease for independent releases.'], ['WAV LICENCE', p.price_wav, 'High-quality WAV lease.'], ['UNLIMITED LICENCE', p.price_unlimited, 'Expanded usage licence.']]
      .filter(t => t[1] != null).map(t => '<div class="licenseOption"><strong>' + t[0] + '</strong><b>' + money(t[1], p.currency) + '</b><p>' + t[2] + '</p></div>').join('');
    const first = [p.price_mp3, p.price_wav, p.price_unlimited].find(v => v != null);
    return '<div class="beatCard">' +
      (p.cover_image_path ? '<img src="' + media(p.cover_image_path) + '" alt="" loading="lazy" style="width:100%;border-radius:4px;margin-bottom:14px">' : '') +
      '<h3>' + esc(p.title) + '</h3>' + (meta ? '<p>' + meta + '</p>' : '') + (p.description ? '<p>' + esc(p.description) + '</p>' : '') +
      (p.preview_path ? '<audio controls preload="none" src="' + media(p.preview_path) + '"></audio>' : '<p style="font-size:13px;color:#c5b5d0">Audio preview coming soon.</p>') +
      (first != null ? '<span class="price">' + money(first, p.currency) + '</span>' : '') +
      (tiers ? '<div class="licenseOptions">' + tiers + '</div>' : '') +
      '<p style="font-size:11px;color:#c5b5d0">Checkout will be enabled when payment details are connected.</p></div>';
  }

  function kitCard(p, i) {
    const first = [p.price_mp3, p.price_wav, p.price_unlimited].find(v => v != null);
    const price = first == null || Number(first) === 0 ? 'FREE' : money(first, p.currency);
    return '<article class="kitCard"><span class="cardIndex">' + String(i + 1).padStart(2, '0') + ' / PACK</span>' +
      (p.cover_image_path ? '<img src="' + media(p.cover_image_path) + '" alt="" loading="lazy" style="width:100%;border-radius:4px;margin:10px 0">' : '') +
      '<h3>' + esc(p.title) + '</h3>' + (p.producer_name ? '<p>by ' + esc(p.producer_name) + '</p>' : '') + '<p>' + esc(p.description || '') + '</p>' +
      (p.preview_path ? '<audio controls preload="none" src="' + media(p.preview_path) + '" style="width:100%"></audio>' : '') +
      '<div class="cardBottom"><span class="price">' + price + '</span><a class="buyBtn" href="shop.html">Get it ↗</a></div></article>';
  }

  fetch(url, { headers: { apikey: KEY } })
    .then(r => (r.ok ? r.json() : []))
    .then(rows => {
      if (!Array.isArray(rows) || !rows.length) {
        box.innerHTML = '<div class="beatCard" style="grid-column:1/-1;text-align:center;padding:34px"><h3>THE VAULT IS LOADING.</h3><p>No products have been published in this category yet. Check back soon.</p></div>';
        return;
      }
      box.innerHTML = rows.map((p, i) => (box.dataset.catalog === 'beat' ? beatCard(p) : kitCard(p, i))).join('');
    })
    .catch(() => {});
})();
