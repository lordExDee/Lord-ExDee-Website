import { sb, $, esc, money } from './lib.js';
const q = new URLSearchParams(location.search);
const sandbox = q.get('sandbox') === '1';   // owner-only test mode, checked by the server
const say = t => { $('msg').textContent = t || ''; $('msg').hidden = !t; };

async function market(action, extra = {}) {
  const { data, error } = await sb.functions.invoke('market', { body: { action, sandbox, ...extra } });
  if (!error) return data;
  const body = await error.context?.json?.().catch(() => null);
  throw new Error(body?.error || 'Something went wrong. Please try again.');
}

async function library() {
  const { items } = await market('purchases');
  $('library').hidden = false;
  $('mine').innerHTML = items.map(i => '<p class="row"><strong>' + esc(i.product_title) + '</strong><button class="mp-cta" data-item="' + i.id + '">Download</button></p>').join('') || '<p>No purchases yet.</p>';
  $('mine').querySelectorAll('[data-item]').forEach(b => b.onclick = async () => {
    try { location.href = (await market('download', { itemId: b.dataset.item })).url; } catch (e) { say(e.message); }
  });
}

async function product() {
  const id = q.get('product'), tier = q.get('tier') || 'mp3';
  if (!id) return;
  const { data: p } = await sb.from('products').select('id,title,producer_name,currency,price_mp3,price_wav,price_unlimited').eq('id', id).eq('status', 'published').maybeSingle();
  const price = p && ({ mp3: p.price_mp3, wav: p.price_wav, unlimited: p.price_unlimited })[tier];
  if (!(Number(price) > 0)) return say('This product is not available.');
  $('buy').hidden = false;
  $('buy').innerHTML = '<h3>' + esc(p.title) + '</h3><p>' + (p.producer_name ? 'by ' + esc(p.producer_name) + ' — ' : '') + money(price, p.currency) + '</p><button class="mp-cta" id="pay">Pay with PayPal</button>';
  $('pay').onclick = async () => {
    $('pay').disabled = true; say('Opening PayPal…');
    try { location.href = (await market('create', { productId: p.id, tier })).approvalUrl; }
    catch (e) { say(e.message); $('pay').disabled = false; }
  };
}

async function render() {
  const { data: { session } } = await sb.auth.getSession();
  $('auth').hidden = !!session; $('out').hidden = !session; $('buy').hidden = $('library').hidden = true;
  if (!session) return;
  try {
    if (q.get('paypal') === 'return' && q.get('token')) {
      const token = q.get('token');
      say('Confirming your payment…');
      await market('capture', { paypalOrderId: token });
      history.replaceState({}, '', location.pathname + (sandbox ? '?sandbox=1' : ''));
      q.delete('paypal');
      say('Payment received. Your file is under My purchases.');
    } else if (q.get('paypal') === 'cancel') say('Checkout cancelled. You were not charged.');
    else await product();
    await library();
  } catch (e) { say(e.message); }
}

$('authForm').onsubmit = async e => {
  e.preventDefault(); say('');
  const creds = { email: $('email').value.trim(), password: $('password').value };
  if (e.submitter?.value === 'up') {
    const { data, error } = await sb.auth.signUp({ ...creds, options: { emailRedirectTo: location.href } });
    if (error) return say(error.message);
    if (!data.session) return say('Check your email and confirm your address, then sign in here.');
  } else {
    const { error } = await sb.auth.signInWithPassword(creds);
    if (error) return say(error.message);
  }
  render();
};
$('out').onclick = async () => { await sb.auth.signOut(); say(''); render(); };
render();
