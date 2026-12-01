import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://intoione.space",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
function clean(value: unknown, max: number) {
  return String(value ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}
function normalizePhone(value: unknown) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("255")) return digits;
  if (digits.startsWith("0")) return "255" + digits.slice(1);
  if (digits.startsWith("6") || digits.startsWith("7")) return "255" + digits;
  return digits;
}
function validPhone(phone: string) { return /^255[67]\d{8}$/.test(phone); }
function validUuid(value: unknown) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || "")); }
async function verifiedUser(admin: any, req: Request) {
  const token = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1] || "";
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error || !data?.user ? null : data.user;
}
async function sendBookshopSms(admin: any, requestId: string, eventType: string, rawPhone: unknown, rawMessage: string) {
  // Paid transactional SMS stays disabled until Derrick explicitly approves DARSMS credit use.
  const smsSetting = await admin.from("ione_bookshop_sms_settings").select("enabled").eq("id", true).maybeSingle();
  if (smsSetting.error || smsSetting.data?.enabled !== true) return { status: "awaiting_approval" };
  const apiKey = Deno.env.get("DARSMS_API_KEY");
  const phone = normalizePhone(rawPhone);
  if (!apiKey || !validPhone(phone)) return { status: "skipped" };
  const message = String(rawMessage || "").replace(/\s+/g, " ").trim().slice(0, 1500);
  if (!message) return { status: "skipped" };
  const idempotencyKey = "bookshop:" + requestId + ":" + eventType;
  const claim = await admin.from("ione_sokoni_sms_log").insert({
    idempotency_key: idempotencyKey, event_type: eventType, recipient_phone: phone, status: "pending"
  }).select("id").maybeSingle();
  if (claim.error) return { status: claim.error.code === "23505" ? "duplicate" : "failed" };
  if (!claim.data?.id) return { status: "duplicate" };
  try {
    const response = await fetch("https://dev.darsms.co.tz/api/v1/integrations/sms/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
      body: JSON.stringify({ senderId: Deno.env.get("DARSMS_SENDER_ID") || "DARSMS", to: [phone], message }),
      signal: AbortSignal.timeout(12000)
    });
    let result: any = {};
    try { result = await response.json(); } catch (_) {}
    const ok = response.ok && result?.success === true;
    const ids = result?.data?.messageIds;
    const providerId = Array.isArray(ids) ? String(ids[0] || "") : String(ids || "");
    await admin.from("ione_sokoni_sms_log").update({
      status: ok ? "queued" : "failed", provider_message_id: providerId || null,
      error_message: ok ? null : String(result?.message || ("DARSMS HTTP " + response.status)).slice(0, 240),
      provider_response: { http_status: response.status, success: ok },
      updated_at: new Date().toISOString()
    }).eq("idempotency_key", idempotencyKey);
    return { status: ok ? "queued" : "failed" };
  } catch (error: any) {
    await admin.from("ione_sokoni_sms_log").update({
      status: "failed", error_message: String(error?.message || error).slice(0, 240),
      updated_at: new Date().toISOString()
    }).eq("idempotency_key", idempotencyKey);
    return { status: "failed" };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return json({ success: false, error: "Server configuration is missing." }, 500);
    const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    let body: any;
    try { body = await req.json(); } catch { return json({ success: false, error: "Invalid request." }, 400); }
    if (String(body?.action || "").trim().toLowerCase() !== "submit") {
      return json({ success: false, error: "Unsupported action." }, 400);
    }
    const user = await verifiedUser(admin, req);
    if (!user) return json({ success: false, error: "Please reconnect to I|ONE and try again." }, 401);

    const bookId = String(body?.book_id || "");
    const shopId = String(body?.bookshop_id || "");
    const requestToken = String(body?.request_token || "");
    const name = clean(body?.customer_name, 120);
    const phone = normalizePhone(body?.customer_phone);
    const region = clean(body?.region, 100);
    const city = clean(body?.city, 100);
    const area = clean(body?.area, 160);
    const houseNumber = clean(body?.house_number, 80);
    const deliveryNote = clean(body?.delivery_note, 300);
    if (!validUuid(bookId) || !validUuid(shopId) || !validUuid(requestToken) ||
        name.length < 2 || !validPhone(phone) || region.length < 2 || city.length < 2 ||
        area.length < 2 || houseNumber.length < 1) {
      return json({ success: false, error: "Please complete your name, valid phone number and full location details." }, 400);
    }

    const [bookResult, shopResult] = await Promise.all([
      admin.from("heavens_books").select("id,title,author_id,active").eq("id", bookId).eq("active", true).maybeSingle(),
      admin.from("ione_bookshops").select("id,book_id,author_id,shop_name,phone_number,region,city,address,directions,is_active")
        .eq("id", shopId).eq("book_id", bookId).eq("is_active", true).maybeSingle()
    ]);
    if (bookResult.error || !bookResult.data) return json({ success: false, error: "This book is not currently available." }, 404);
    if (shopResult.error || !shopResult.data) return json({ success: false, error: "This bookshop is no longer available for this title." }, 404);
    const book = bookResult.data;
    const shop = shopResult.data;
    if (String(book.author_id || "") !== String(shop.author_id || "")) {
      return json({ success: false, error: "The selected bookshop does not belong to this book listing." }, 409);
    }

    const saved = await admin.from("ione_bookshop_requests").insert({
      request_token: requestToken, book_id: book.id, bookshop_id: shop.id, author_id: book.author_id,
      customer_user_id: user.id, customer_name: name, customer_phone: phone,
      region, city, area, house_number: houseNumber, delivery_note: deliveryNote
    }).select("id,created_at").single();

    if (saved.error?.code === "23505") {
      const prior = await admin.from("ione_bookshop_requests").select("id,created_at")
        .eq("customer_user_id", user.id).eq("request_token", requestToken).maybeSingle();
      if (prior.data) return json({ success: true, already_submitted: true, request_id: prior.data.id,
        message: "Your request was already received by I|ONE." });
    }
    if (saved.error || !saved.data) {
      console.error("Bookshop request could not be saved:", saved.error?.message);
      return json({ success: false, error: "Your request could not be saved. Please try again." }, 500);
    }

    const authorContact = await admin.from("ione_author_access").select("phone")
      .eq("user_id", book.author_id).eq("verification_status", "verified").maybeSingle();
    const customerLocation = [region, city, area, "House " + houseNumber].join(", ");
    const shopLocation = [shop.address, shop.city, shop.region, shop.directions].filter(Boolean).join(", ");
    const shopSms = "I|ONE HARD COPY REQUEST: " + book.title + ". Customer: " + name + ". Phone: " + phone +
      ". Location: " + customerLocation + ". Note: " + (deliveryNote || "None") + ". Please contact the customer.";
    const customerSms = "I|ONE: Your hard-copy request for " + book.title + " was sent to " + shop.shop_name +
      ". Shop phone: " + shop.phone_number + ". Address: " + shopLocation + ". The shop will contact you.";
    const authorSms = "I|ONE BOOK REQUEST: " + book.title + ". " + name + " (" + phone + ") requested a hard copy from " +
      shop.shop_name + ". Customer location: " + customerLocation + ".";
    const notifications = await Promise.all([
      sendBookshopSms(admin, saved.data.id, "bookshop_new_request", shop.phone_number, shopSms),
      sendBookshopSms(admin, saved.data.id, "customer_request_confirmation", phone, customerSms),
      authorContact.data?.phone
        ? sendBookshopSms(admin, saved.data.id, "author_request_notice", authorContact.data.phone, authorSms)
        : Promise.resolve({ status: "skipped" })
    ]);
    const sms = { shop: notifications[0].status, customer: notifications[1].status, author: notifications[2].status };
    return json({
      success: true, request_id: saved.data.id, already_submitted: false, sms,
      message: sms.shop === "queued"
        ? "Your request has been submitted to the selected bookshop. Its SMS notification has been queued."
        : sms.shop === "awaiting_approval"
          ? "Your request has been saved in I|ONE. SMS notifications will activate after paid SMS use is approved."
          : "Your request has been saved in I|ONE, but the shop SMS could not be queued. Please contact the shop directly."
    });
  } catch (error: any) {
    console.error("Bookshop request failed:", error?.message || error);
    return json({ success: false, error: "I|ONE could not complete this request. Please try again." }, 500);
  }
});
