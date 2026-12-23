import { sb, $, esc, media, money } from './lib.js';
const id = new URLSearchParams(location.search).get('p');
const { data: stores } = await sb.rpc('store_list');
const store = (stores || []).find(s => s.id === id);
if (!store) {
  $('lead').textContent = 'This store is not open. Browse the Creators page to find producers.';
} else {
  document.title = store.name + ' — Lord ExDee Studio';
  $('heading').textContent = store.name;
  $('lead').textContent = store.bio || '';
  const { data } = await sb.from('products').select('id,title,category,beat_type,bpm,musical_key,description,price_mp3,currency,cover_image_path,preview_path')
    .eq('seller_id', id).eq('status', 'published').order('created_at', { ascending: false });
  $('items').innerHTML = (data || []).map(p => '<article class="mp-panel">' +
    (p.cover_image_path ? '<img src="' + media(p.cover_image_path) + '" alt="" style="width:100%;border-radius:8px">' : '') +
    '<h3>' + esc(p.title) + '</h3><p>' + esc([p.beat_type, p.bpm && p.bpm + ' BPM', p.musical_key].filter(Boolean).join(' — ')) + '</p><p>' + esc(p.description) + '</p>' +
    (p.preview_path ? '<audio controls preload="none" src="' + media(p.preview_path) + '" style="width:100%"></audio>' : '') +
    (Number(p.price_mp3) > 0 ? '<p><a class="mp-cta" href="checkout.html?product=' + p.id + '&tier=mp3">Buy ' + money(p.price_mp3, p.currency) + ' ↗</a></p>' : '') +
    '</article>').join('') || '<p>Nothing for sale here yet.</p>';
}
