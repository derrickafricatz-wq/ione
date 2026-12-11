import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-ione-authority-session",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" }
});
const clean = (v: unknown, max = 500) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, max);
async function authorityOk(admin: any, raw: unknown) {
  const token = String(raw || "").trim();
  if (!/^[0-9a-f]{64}$/i.test(token)) return false;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  const { data, error } = await admin.from("ione_authority_sessions").select("token_hash")
    .eq("token_hash", hash).gt("expires_at", new Date().toISOString()).is("revoked_at", null).maybeSingle();
  return !error && !!data;
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return json({ success: false, error: "Server configuration is missing." }, 500);
    const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return json({ success: false, error: "Invalid request." }, 400);
    const action = clean(body.action, 40);
    if (action === "public_campaign") {
      const source = clean(body.source, 30);
      if (!["sokoni", "ride_hailing"].includes(source)) return json({ success: false, error: "Invalid campaign placement." }, 400);
      const { data, error } = await admin.from("ione_gift_campaigns")
        .select("id,title,message,image_urls,show_sokoni,show_ride_hailing,is_active,starts_at,ends_at")
        .eq("is_active", true).order("updated_at", { ascending: false }).limit(10);
      if (error) return json({ success: false, error: "Campaign is temporarily unavailable." }, 500);
      const now = Date.now();
      const campaign = (data || []).find((c: any) =>
        (source === "ride_hailing" ? c.show_ride_hailing : c.show_sokoni) &&
        (!c.starts_at || Date.parse(c.starts_at) <= now) &&
        (!c.ends_at || Date.parse(c.ends_at) >= now)
      ) || null;
      return json({ success: true, campaign });
    }
    const token = body.authority_session || req.headers.get("x-ione-authority-session");
    if (!(await authorityOk(admin, token))) return json({ success: false, error: "Authority Press session expired. Unlock Authority Press again." }, 401);

    if (action === "authority_get") {
      const [{ data: campaigns, error: ce }, { data: entries, error: ee }] = await Promise.all([
        admin.from("ione_gift_campaigns").select("*").order("updated_at", { ascending: false }).limit(1),
        admin.from("ione_gift_entries").select("id,source_type,customer_name,customer_phone,location,destination,entry_status,sms_status,created_at").order("created_at", { ascending: false }).limit(100)
      ]);
      if (ce || ee) return json({ success: false, error: "Could not load Gift Campaign records." }, 500);
      return json({ success: true, campaign: campaigns?.[0] || null, entries: entries || [] });
    }
    if (action === "authority_upload") {
      const mime = clean(body.mime, 50).toLowerCase();
      if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) return json({ success: false, error: "Use a JPG, PNG or WebP image." }, 400);
      const encoded = String(body.base64 || "");
      if (!encoded || encoded.length > 7_100_000 || !/^[a-z0-9+/]*={0,2}$/i.test(encoded)) return json({ success: false, error: "Image must be 5 MB or smaller." }, 400);
      const binary = atob(encoded);
      if (!binary.length || binary.length > 5 * 1024 * 1024) return json({ success: false, error: "Image must be 5 MB or smaller." }, 400);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const ext = mime === "image/jpeg" ? "jpg" : mime.split("/")[1];
      const path = "campaign/" + crypto.randomUUID() + "." + ext;
      const { error } = await admin.storage.from("ione-gift-campaigns").upload(path, bytes, {
        contentType: mime, upsert: false, cacheControl: "3600"
      });
      if (error) return json({ success: false, error: "Image upload failed. Please retry." }, 500);
      const { data } = admin.storage.from("ione-gift-campaigns").getPublicUrl(path);
      return json({ success: true, image_url: data.publicUrl });
    }
    if (action === "authority_save") {
      const title = clean(body.title, 120), message = clean(body.message, 500);
      const images = Array.isArray(body.image_urls) ? body.image_urls.map((x: unknown) => clean(x, 1000)).filter((x: string) => /^https:\/\//i.test(x)).slice(0, 8) : [];
      const showSokoni = body.show_sokoni !== false, showRide = body.show_ride_hailing !== false;
      const active = body.is_active === true;
      const starts = body.starts_at ? new Date(body.starts_at).toISOString() : null;
      const ends = body.ends_at ? new Date(body.ends_at).toISOString() : null;
      if (!title || !message) return json({ success: false, error: "Enter a campaign title and promotional message." }, 400);
      if (!showSokoni && !showRide) return json({ success: false, error: "Choose at least one campaign placement." }, 400);
      if (starts && ends && Date.parse(starts) >= Date.parse(ends)) return json({ success: false, error: "The end date must be after the start date." }, 400);
      const payload = { title, message, image_urls: images, show_sokoni: showSokoni, show_ride_hailing: showRide,
        is_active: active, starts_at: starts, ends_at: ends, updated_at: new Date().toISOString(), updated_by: "Authority Press" };
      let saved;
      if (body.id) {
        const existing = await admin.from("ione_gift_campaigns").select("id").eq("id", String(body.id)).maybeSingle();
        if (existing.error || !existing.data) return json({ success: false, error: "Campaign not found. Refresh Authority Press and retry." }, 404);
        saved = await admin.from("ione_gift_campaigns").update(payload).eq("id", String(body.id)).select("*").single();
      } else {
        saved = await admin.from("ione_gift_campaigns").insert(payload).select("*").single();
      }
      if (saved.error || !saved.data) return json({ success: false, error: "Campaign could not be saved." }, 500);
      const { error: deactivateError } = await admin.from("ione_gift_campaigns")
        .update({ is_active: false, updated_at: new Date().toISOString() }).neq("id", saved.data.id);
      if (deactivateError) console.warn("Older Gift Campaigns could not be deactivated:", deactivateError.message);
      return json({ success: true, campaign: saved.data, message: active ? "Gift Campaign published." : "Gift Campaign saved as unpublished." });
    }
    return json({ success: false, error: "Unknown Gift Campaign action." }, 400);
  } catch (error) {
    console.error("ione-gift-campaign:", error);
    return json({ success: false, error: "Gift Campaign is temporarily unavailable." }, 500);
  }
});