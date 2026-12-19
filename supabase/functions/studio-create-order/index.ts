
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
  let orderId: string | null = null;
  try {
    const admin = getAdmin();
    const user = await requireUser(req, admin);
    const { data: order, error: insertError } = await admin
      .from("studio_orders")
      .insert({
        customer_id: user.id,
        customer_email: user.email,
        service_name: "Mixing + Mastering",
        amount: 50.00,
        currency: "USD",
        status: "pending",
        is_sandbox: false,
      })
      .select("id, amount, currency")
      .single();
    if (insertError || !order) throw new Error("Could not create your Studio order.");
    orderId = order.id;

    const { token, base } = await paypalToken();
    const paypalResponse = await fetch(`${base}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
        "PayPal-Request-Id": order.id,
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{
          reference_id: order.id,
          custom_id: order.id,
          description: "Lord ExDee — Mixing + Mastering Package",
          amount: { currency_code: "USD", value: "50.00" },
        }],
        application_context: {
          brand_name: "LORD EXDEE",
          landing_page: "LOGIN",
          user_action: "PAY_NOW",
          return_url: `${SITE}/studio-preview.html?paypal=return`,
          cancel_url: `${SITE}/studio-preview.html?paypal=cancel`,
        },
      }),
    });
    const paypalData = await paypalResponse.json();
    if (!paypalResponse.ok || !paypalData.id) {
      await admin.from("studio_orders").update({ status: "failed" }).eq("id", order.id);
      throw new Error("PayPal could not start checkout. Please try again.");
    }
    const { error: saveError } = await admin
      .from("studio_orders")
      .update({ paypal_order_id: paypalData.id })
      .eq("id", order.id);
    if (saveError) throw new Error("PayPal checkout was created but the order could not be saved. Contact support before paying again.");
    const approval = (paypalData.links || []).find((link: { rel: string; href: string }) => link.rel === "approve" || link.rel === "payer-action");
    if (!approval?.href) throw new Error("PayPal did not return a checkout link.");
    return json({ approvalUrl: approval.href, orderId: order.id }, 200, origin);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not start checkout." }, 400, origin);
  }
});
