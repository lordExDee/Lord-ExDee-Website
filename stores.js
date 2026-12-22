import { sb, $, esc } from './lib.js';
const { data, error } = await sb.rpc('store_list');
$('stores').innerHTML = error ? 'Stores could not be loaded.' : data.map(s => '<p><a href="store.html?p=' + s.id + '"><strong>' + esc(s.name) + '</strong> ↗</a><br>' + esc(s.bio) + '</p>').join('') || '<p>No producer stores yet. Be the first.</p>';
