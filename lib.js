import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
export const URL_ = 'https://yisczmlkgxbetigmasne.supabase.co';
export const sb = createClient(URL_, 'sb_publishable_eqXbVW4GPFLt2SgEEjEiGA_B1baOaY_');
export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const media = p => URL_ + '/storage/v1/object/public/product-media/' + String(p).split('/').map(encodeURIComponent).join('/');
export const money = (n, cur) => (!cur || cur === 'USD' ? '$' : cur + ' ') + Number(n).toFixed(2);
