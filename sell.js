/* Producer sign-up and uploads. The database rules (supabase/producers.sql) enforce approval. */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
const sb = createClient('https://yisczmlkgxbetigmasne.supabase.co', 'sb_publishable_eqXbVW4GPFLt2SgEEjEiGA_B1baOaY_');
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const say = t => { $('msg').textContent = t || ''; $('msg').hidden = !t; if (t) $('msg').scrollIntoView({ block: 'nearest' }); };
let user = null;

async function render() {
  const { data: { session } } = await sb.auth.getSession();
  user = session?.user || null;
  $('auth').hidden = !!user; $('out').hidden = !user; $('apply').hidden = $('studio').hidden = true;
  if (!user) return;
  const { data: me, error } = await sb.from('producers').select('display_name,status,bio,payout_email').eq('user_id', user.id).maybeSingle();
  if (error) return say(error.message);
  if (!me) { $('apply').hidden = false; return; }
  if (me.status === 'pending') return say('Thanks, ' + me.display_name + '. Your application is waiting for Lord ExDee to approve it. Come back later and sign in.');
  if (me.status === 'suspended') return say('This producer account is suspended.');
  $('studio').hidden = false;
  $('storeLink').href = 'store.html?p=' + user.id;
  $('sname').value = me.display_name; $('bio').value = me.bio || ''; $('spay').value = me.payout_email || '';
  await mine();
}

async function mine() {
  const { data, error } = await sb.from('products').select('id,title,status').eq('seller_id', user.id).order('created_at', { ascending: false });
  if (error) return say(error.message);
  const label = { pending: 'Waiting for approval', published: 'Live in the store', draft: 'Not approved', archived: 'Removed from store' };
  $('mine').innerHTML = data.map(p => '<p class="row"><strong>' + esc(p.title) + '</strong><span>' + label[p.status] + '</span><button class="mp-cta mp-ghost" data-del="' + p.id + '">Delete</button></p>').join('') || '<p>Nothing uploaded yet.</p>';
  $('mine').querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!confirm('Delete this product?')) return;
    const { error } = await sb.from('products').delete().eq('id', b.dataset.del);
    if (error) return say(error.message);
    mine();
  });
}

$('authForm').onsubmit = async e => {
  e.preventDefault();
  const creds = { email: $('email').value.trim(), password: $('password').value };
  say('');
  if (e.submitter?.value === 'up') {
    const { data, error } = await sb.auth.signUp({ ...creds, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) return say(error.message);
    if (!data.session) return say('Check your email and confirm your address, then sign in here.');
  } else {
    const { error } = await sb.auth.signInWithPassword(creds);
    if (error) return say(error.message);
  }
  render();
};

$('applyForm').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.from('producers').insert({ display_name: $('pname').value.trim(), payout_email: $('payout').value.trim() });
  if (error) return say(error.message);
  say(''); render();
};

$('profile').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.from('producers').update({ display_name: $('sname').value.trim(), bio: $('bio').value.trim() || null, payout_email: $('spay').value.trim() }).eq('user_id', user.id);
  say(error ? error.message : 'Store saved.');
};

async function put(bucket, file, maxMB) {
  if (!file) return null;
  if (file.size > maxMB * 1024 * 1024) throw new Error(file.name + ' is larger than ' + maxMB + ' MB.');
  const path = 'producers/' + user.id + '/' + crypto.randomUUID() + '-' + (file.name.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-90) || 'file');
  const { error } = await sb.storage.from(bucket).upload(path, file, { contentType: file.type || undefined });
  if (error) throw error;
  return path;
}

$('upForm').onsubmit = async e => {
  e.preventDefault();
  $('upBtn').disabled = true; say('Uploading… keep this page open.');
  try {
    const title = $('title').value.trim();
    const full = $('master').files[0];
    const ext = full.name.split('.').pop().toLowerCase();
    if (!['mp3', 'wav', 'zip'].includes(ext)) throw new Error('The full file must be MP3, WAV or ZIP.');
    const cover = await put('product-media', $('cover').files[0], 30);
    const preview = await put('product-media', $('preview').files[0], 30);
    const master = await put('product-downloads', full, 50);
    const { error } = await sb.from('products').insert({
      seller_id: user.id, status: 'pending', title,
      slug: (title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 65) || 'product') + '-' + crypto.randomUUID().slice(0, 8),
      category: $('category').value, beat_type: $('style').value.trim() || null, bpm: Number($('bpm').value) || null,
      musical_key: $('mkey').value.trim() || null, description: $('desc').value.trim() || null,
      cover_image_path: cover, preview_path: preview,
      mp3_path: ext === 'mp3' ? master : null, wav_path: ext === 'wav' ? master : null, stems_path: ext === 'zip' ? master : null,
      price_mp3: Number($('price').value)
    });
    if (error) throw error;
    e.target.reset(); say('Sent. It will appear in the store once Lord ExDee approves it.'); await mine();
  } catch (err) { say(err.message || 'Upload failed.'); }
  $('upBtn').disabled = false;
};

$('out').onclick = async () => { await sb.auth.signOut(); say(''); render(); };
render();
