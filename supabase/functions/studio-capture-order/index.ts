
import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const SITE = "https://lordexdee.github.io/Lord-ExDee-Website";
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin === "https://lordexdee.github.io" || (origin?.startsWith("http://localhost") ?? false) ? origin! : "https://lordexdee.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });
}
function getAdmin() {
  const url = Deno.env.get("SUPABASE_URL");
  if (!url) throw new Error("Supabase URL is not configured.");
  let key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const secretMap = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (secretMap) {
    try { key = JSON.parse(secretMap)["default"] || key; } catch { /* legacy fallback */ }
  }
  if (!key) throw new Error("Supabase server secret is missing. Add the project's default secret key.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function requireUser(req: Request, admin: ReturnType<typeof getAdmin>) {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) throw new Error("Please sign in before continuing.");
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user || !data.user.email) throw new Error("Your session is invalid. Please sign in again.");
  return data.user;
}
async function paypalToken() {
  const id = Deno.env.get("PAYPAL_CLIENT_ID");
  const secret = Deno.env.get("PAYPAL_CLIENT_SECRET");
  const mode = (Deno.env.get("PAYPAL_MODE") || "sandbox").toLowerCase();
  if (!id || !secret) throw new Error("PayPal Sandbox credentials are missing from Supabase Function Secrets.");
  const base = mode === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
  const response = await fetch(`${base}/v1/oauth2/token`, {
    method: "POST",
    headers: { "Authorization": `Basic ${btoa(`${id}:${secret}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error("PayPal could not authenticate. Check the Sandbox Client ID and Secret.");
  return { token: data.access_token as string, base };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  try {
    const admin = getAdmin();
    const user = await requireUser(req, admin);
    const body = await req.json().catch(() => ({}));
    const paypalOrderId = typeof body.paypalOrderId === "string" ? body.paypalOrderId : "";
    if (!paypalOrderId || paypalOrderId.length > 100) return json({ error: "Missing PayPal order reference." }, 400, origin);

    const { data: order, error: lookupError } = await admin
      .from("studio_orders")
      .select("id, customer_id, amount, currency, status, paypal_order_id, paypal_capture_id, is_sandbox, service_name")
      .eq("paypal_order_id", paypalOrderId)
      .eq("customer_id", user.id)
      .maybeSingle();
    if (lookupError || !order) return json({ error: "This payment does not belong to your account." }, 404, origin);
    if (order.is_sandbox || order.service_name.startsWith("SANDBOX TEST")) return json({ error: "Sandbox orders cannot be captured as production payments." }, 409, origin);
    if (order.status === "paid" || order.status === "in_progress" || order.status === "completed") {
      return json({ paid: true, orderId: order.id, status: order.status }, 200, origin);
    }
    if (order.status !== "pending") return json({ error: "This order is not awaiting payment." }, 409, origin);

    const { token, base } = await paypalToken();
    const response = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json", "PayPal-Request-Id": `${order.id}-capture` },
      body: "{}",
    });
    const captureData = await response.json();
    if (!response.ok) {
      return json({ error: "PayPal has not confirmed this payment. If you were charged, contact us before trying again." }, 402, origin);
    }
    const purchase = captureData.purchase_units?.[0];
    const capture = purchase?.payments?.captures?.[0];
    const paidAmount = capture?.amount?.value;
    const paidCurrency = capture?.amount?.currency_code;
    if (
      captureData.status !== "COMPLETED" ||
      purchase?.reference_id !== order.id ||
      paidCurrency !== order.currency ||
      paidAmount !== Number(order.amount).toFixed(2) ||
      capture?.status !== "COMPLETED" ||
      !capture?.id
    ) {
      return json({ error: "PayPal payment details did not match this Studio order. The upload remains locked." }, 409, origin);
    }
    const { data: updated, error: updateError } = await admin
      .from("studio_orders")
      .update({ status: "paid", paypal_capture_id: capture.id, paid_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", order.id)
      .eq("status", "pending")
      .select("id, status")
      .maybeSingle();
    if (updateError || !updated) {
      const { data: current } = await admin.from("studio_orders").select("id,status").eq("id", order.id).maybeSingle();
      if (current?.status !== "paid") return json({ error: "Payment was captured but the order update needs attention. Please contact support." }, 500, origin);
    }
    return json({ paid: true, orderId: order.id, status: "paid" }, 200, origin);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not verify payment." }, 400, origin);
  }
});
