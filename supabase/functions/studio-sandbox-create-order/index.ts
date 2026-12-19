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
  if (secretMap) { try { key = JSON.parse(secretMap)["default"] || key; } catch { /* legacy fallback */ } }
  if (!key) throw new Error("Supabase server secret is missing.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function paypalToken() {
  const id = Deno.env.get("PAYPAL_SANDBOX_CLIENT_ID");
  const secret = Deno.env.get("PAYPAL_SANDBOX_CLIENT_SECRET");
  if (!id && !secret) throw new Error("Supabase cannot read either PAYPAL_SANDBOX_CLIENT_ID or PAYPAL_SANDBOX_CLIENT_SECRET.");
  if (!id) throw new Error("Supabase cannot read PAYPAL_SANDBOX_CLIENT_ID. Check that exact secret name.");
  if (!secret) throw new Error("Supabase cannot read PAYPAL_SANDBOX_CLIENT_SECRET. Check that exact secret name.");
  const response = await fetch("https://api-m.sandbox.paypal.com/v1/oauth2/token", {
    method: "POST",
    headers: { "Authorization": `Basic ${btoa(`${id}:${secret}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error("PayPal Sandbox could not authenticate. Check the Sandbox app credentials.");
  return data.access_token as string;
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  try {
    const admin = getAdmin();
    const auth = req.headers.get("Authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!token) return json({ error: "Please sign in before continuing." }, 401, origin);
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user?.email) return json({ error: "Your session is invalid. Please sign in again." }, 401, origin);
    const user = data.user;
    const { data: order, error: insertError } = await admin.from("studio_orders").insert({
      customer_id: user.id,
      customer_email: user.email,
      service_name: "SANDBOX TEST — Mixing + Mastering",
      amount: 50.00,
      currency: "USD",
      status: "pending",
      is_sandbox: true,
    }).select("id, amount, currency").single();
    if (insertError || !order) throw new Error("Could not create the Sandbox test order.");
    const accessToken = await paypalToken();
    const response = await fetch("https://api-m.sandbox.paypal.com/v2/checkout/orders", {
      method: "POST",
      headers: { "Authorization": `Bearer ${accessToken}`, "Content-Type": "application/json", "PayPal-Request-Id": order.id },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{
          reference_id: order.id,
          custom_id: order.id,
          description: "LORD EXDEE — SANDBOX TEST — Mixing + Mastering",
          amount: { currency_code: "USD", value: "50.00" },
        }],
        application_context: {
          brand_name: "LORD EXDEE — TEST",
          landing_page: "LOGIN",
          user_action: "PAY_NOW",
          return_url: `${SITE}/studio-preview.html?sandbox=1&paypal=return`,
          cancel_url: `${SITE}/studio-preview.html?sandbox=1&paypal=cancel`,
        },
      }),
    });
    const paypal = await response.json();
    if (!response.ok || !paypal.id) {
      await admin.from("studio_orders").update({ status: "failed" }).eq("id", order.id);
      throw new Error("PayPal Sandbox could not start checkout. Check the Sandbox app credentials.");
    }
    const { error: saveError } = await admin.from("studio_orders").update({ paypal_order_id: paypal.id }).eq("id", order.id);
    if (saveError) throw new Error("Sandbox checkout was created but the order reference could not be saved.");
    const approval = (paypal.links || []).find((link: { rel: string; href: string }) => link.rel === "approve" || link.rel === "payer-action");
    if (!approval?.href) throw new Error("PayPal Sandbox did not return a checkout link.");
    return json({ approvalUrl: approval.href, orderId: order.id, sandbox: true }, 200, origin);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not start Sandbox checkout." }, 400, origin);
  }
});