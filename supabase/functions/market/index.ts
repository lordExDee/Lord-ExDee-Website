// Store checkout. Money goes to the seller's own PayPal (payee); files unlock only after capture.
import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const SITE = "https://lordexdee.github.io/Lord-ExDee-Website";
const cors = {
  "Access-Control-Allow-Origin": "https://lordexdee.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
class Stop extends Error { constructor(msg: string, public status = 400) { super(msg); } }

function adminClient() {
  let key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  try { key = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}")["default"] || key; } catch { /* legacy key */ }
  return createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function paypal(sandbox: boolean) {
  // Real buyers must never get files for test money.
  if (!sandbox && (Deno.env.get("PAYPAL_MODE") ?? "").toLowerCase() !== "live") throw new Stop("Checkout is not switched on yet.", 503);
  const p = sandbox ? "PAYPAL_SANDBOX_" : "PAYPAL_";
  const id = Deno.env.get(p + "CLIENT_ID"), secret = Deno.env.get(p + "CLIENT_SECRET");
  if (!id || !secret) throw new Stop("PayPal is not set up yet.", 503);
  const base = sandbox ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";
  const r = await fetch(base + "/v1/oauth2/token", {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(id + ":" + secret), "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const d = await r.json();
  if (!r.ok || !d.access_token) throw new Stop("Could not connect to PayPal.", 502);
  return (path: string, body: unknown, requestId: string) => fetch(base + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + d.access_token, "Content-Type": "application/json", "PayPal-Request-Id": requestId },
    body: JSON.stringify(body),
  });
}

// What a buyer gets for a licence tier. Producer uploads have one price and one full file.
function offer(p: any, tier: string) {
  if (p.seller_id) return tier === "mp3" ? { price: p.price_mp3, path: p.wav_path || p.mp3_path || p.stems_path } : null;
  if (tier === "mp3") return { price: p.price_mp3, path: p.mp3_path };
  if (tier === "wav") return { price: p.price_wav, path: p.wav_path };
  if (tier === "unlimited") return { price: p.price_unlimited, path: p.stems_path || p.wav_path };
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const db = adminClient();
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const { data: auth } = await db.auth.getUser(token);
    const user = auth?.user;
    if (!user?.email) throw new Stop("Please sign in first.", 401);
    const body = await req.json().catch(() => ({}));
    const sandbox = body.sandbox === true;
    if (sandbox) {
      const asUser = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
        global: { headers: { Authorization: "Bearer " + token } }, auth: { persistSession: false },
      });
      const { data: isAdmin } = await asUser.rpc("is_studio_admin");
      if (isAdmin !== true) throw new Stop("Test mode is for the site owner only.", 403);
    }

    if (body.action === "create") {
      const tier = String(body.tier ?? "mp3");
      const { data: p } = await db.from("products").select("*").eq("id", String(body.productId)).eq("status", "published").maybeSingle();
      if (!p) throw new Stop("This product is not available.", 404);
      const o = offer(p, tier);
      if (!o?.path || !(Number(o.price) > 0)) throw new Stop("This licence is not for sale yet.", 409);
      let payee: { email_address: string } | undefined;
      if (p.seller_id) {
        const { data: s } = await db.from("producers").select("status,payout_email").eq("user_id", p.seller_id).maybeSingle();
        if (s?.status !== "approved" || !s.payout_email) throw new Stop("This producer cannot take payments right now.", 409);
        if (!sandbox) payee = { email_address: s.payout_email };
      }
      const call = await paypal(sandbox);
      const value = Number(o.price).toFixed(2);
      const { data: order, error } = await db.from("orders").insert({
        customer_id: user.id, customer_email: user.email, currency: p.currency, subtotal: value, total: value,
        payment_provider: sandbox ? "paypal_sandbox" : "paypal",
      }).select("id").single();
      if (error) throw new Stop("Could not start your order.", 500);
      const item = await db.from("order_items").insert({ order_id: order.id, product_id: p.id, product_title: p.title, license_type: tier, unit_price: value });
      if (item.error) throw new Stop("Could not start your order.", 500);
      const back = SITE + "/checkout.html?" + (sandbox ? "sandbox=1&" : "");
      const r = await call("/v2/checkout/orders", {
        intent: "CAPTURE",
        purchase_units: [{ reference_id: order.id, custom_id: order.id, description: ("Lord ExDee Store: " + p.title).slice(0, 127), amount: { currency_code: p.currency, value }, payee }],
        application_context: { brand_name: "LORD EXDEE", user_action: "PAY_NOW", shipping_preference: "NO_SHIPPING", return_url: back + "paypal=return", cancel_url: back + "paypal=cancel" },
      }, order.id);
      const d = await r.json();
      const link = d.links?.find((l: any) => l.rel === "approve" || l.rel === "payer-action")?.href;
      if (!r.ok || !link) {
        await db.from("orders").update({ status: "failed" }).eq("id", order.id);
        throw new Stop("PayPal could not start this payment. The seller's PayPal may not be able to receive it.", 502);
      }
      await db.from("orders").update({ provider_order_id: d.id }).eq("id", order.id);
      return json({ approvalUrl: link });
    }

    if (body.action === "capture") {
      const ref = String(body.paypalOrderId ?? "");
      const { data: order } = await db.from("orders").select("*").eq("provider_order_id", ref).eq("customer_id", user.id).maybeSingle();
      if (!order) throw new Stop("This payment does not belong to your account.", 404);
      if (order.status === "paid") return json({ paid: true });
      if (order.status !== "pending") throw new Stop("This order is not awaiting payment.", 409);
      const call = await paypal(order.payment_provider === "paypal_sandbox");
      const r = await call("/v2/checkout/orders/" + encodeURIComponent(ref) + "/capture", {}, order.id + "-capture");
      const d = await r.json();
      const unit = d.purchase_units?.[0], cap = unit?.payments?.captures?.[0];
      if (!r.ok || d.status !== "COMPLETED" || cap?.status !== "COMPLETED" || unit?.reference_id !== order.id ||
          cap.amount?.currency_code !== order.currency || cap.amount?.value !== Number(order.total).toFixed(2)) {
        throw new Stop("PayPal has not confirmed this payment yet. If you were charged, contact us before trying again.", 402);
      }
      const { error } = await db.from("orders").update({ status: "paid", provider_capture_id: cap.id, paid_at: new Date().toISOString() }).eq("id", order.id);
      if (error) throw new Stop("Payment went through but your order needs attention. Please contact us.", 500);
      return json({ paid: true });
    }

    if (body.action === "purchases" || body.action === "download") {
      let q = db.from("order_items").select("id,product_id,product_title,license_type,unit_price,orders!inner(customer_id,status,currency,paid_at,payment_provider)")
        .eq("orders.customer_id", user.id).eq("orders.status", "paid");
      if (body.action === "download") q = q.eq("id", String(body.itemId));
      const { data: items, error } = await q.order("created_at", { ascending: false });
      if (error) throw new Stop("Could not load your purchases.", 500);
      if (body.action === "purchases") return json({ items });
      const it = items?.[0];
      if (!it) throw new Stop("Purchase not found.", 404);
      const { data: p } = await db.from("products").select("*").eq("id", it.product_id).maybeSingle();
      const path = p && offer(p, it.license_type)?.path;
      if (!path) throw new Stop("This file is missing. Please contact us.", 404);
      const { data: file, error: e } = await db.storage.from("product-downloads").createSignedUrl(path, 300, { download: true });
      if (e) throw new Stop("Could not prepare the download.", 500);
      return json({ url: file.signedUrl });
    }
    throw new Stop("Unknown request.");
  } catch (e) {
    return json({ error: e instanceof Stop ? e.message : "Something went wrong. Please try again." }, e instanceof Stop ? e.status : 500);
  }
});
