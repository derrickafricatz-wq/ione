import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json" },
});
const normPhone = (v: unknown) => {
  let s = String(v || "").replace(/[\s()+-]/g, "");
  if (s.startsWith("0")) s = "255" + s.slice(1);
  if (s.startsWith("7") || s.startsWith("6")) s = "255" + s;
  return /^255[67]\d{8}$/.test(s) ? s : "";
};
const parseApi = (v: any) => v?.data?.payout || v?.data || v?.payout || v || {};
const safeText = (v: unknown, max = 300) => String(v || "").trim().slice(0, max);


async function validAuthoritySession(admin: any, rawToken: unknown): Promise<boolean> {
  const token = String(rawToken || "").trim();
  if (!/^[0-9a-f]{64}$/i.test(token)) return false;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const tokenHash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  const { data, error } = await admin.from("ione_authority_sessions").select("token_hash")
    .eq("token_hash", tokenHash).gt("expires_at", new Date().toISOString())
    .is("revoked_at", null).maybeSingle();
  return !error && !!data;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ success: false, error: "POST required." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")?.trim();
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
    if (!url || !serviceKey) {
      return json({ success: false, error: "Server configuration is missing." }, 500);
    }
    const body = await req.json().catch(() => ({}));
    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    if (!(await validAuthoritySession(admin, body?.authority_session))) {
      return json({ success: false, error: "Authority Press session expired. Unlock again." }, 401);
    }
    const action = safeText(body?.action || "list", 40).toLowerCase();
    // Author earnings and payout history remain readable during the provider migration.
    // BLMPay is intentionally not called: author payouts are paused until FastLipa's
    // payout request, fee and webhook contract is verified against the merchant account.
    const getEarnedRows = async (authorId: string, urgent: boolean) => {
      let q = admin.from("ione_author_earnings")
        .select("id,order_id,book_id,author_id,sale_amount_tzs,author_share_tzs,status,available_at")
        .eq("author_id", authorId).in("status", ["pending", "available"]).order("earned_at", { ascending: true });
      if (!urgent) q = q.lte("available_at", new Date().toISOString());
      const { data, error } = await q;
      if (error) throw new Error("Could not read author earnings.");
      return data || [];
    };
    const resolveAuthorName = async (authorId: string, rows: any[]) => {
      const { data } = await admin.from("authors").select("full_name,user_id").eq("user_id", authorId).maybeSingle();
      if (data?.full_name) return String(data.full_name);
      const bookIds = [...new Set(rows.map((x) => x.book_id))];
      if (bookIds.length) {
        const { data: books } = await admin.from("heavens_books").select("author_name").in("id", bookIds).limit(1);
        if (books?.[0]?.author_name) return String(books[0].author_name);
      }
      return "Author " + authorId.slice(0, 8);
    };


    if (action === "list") {
      // No provider reconciliation runs while payouts are paused; preserve read-only ledger access.
      const { data: earnings, error } = await admin.from("ione_author_earnings")
        .select("id,order_id,book_id,author_id,sale_amount_tzs,author_share_tzs,provider_fee_share_tzs,platform_share_tzs,status,earned_at,available_at")
        .order("earned_at", { ascending: false }).limit(1000);
      if (error) return json({ success: false, error: "Could not load the author earnings ledger." }, 500);
      const { data: payouts, error: payoutError } = await admin.from("ione_author_payouts")
        .select("id,author_id,author_name,recipient_phone,recipient_network,amount_tzs,provider_fee_tzs,total_debit_tzs,payout_reference,status,payout_reason,requested_at,completed_at")
        .order("requested_at", { ascending: false }).limit(100);
      if (payoutError) return json({ success: false, error: "Could not load payout history." }, 500);
      const groups = new Map<string, any>();
      for (const e of earnings || []) {
        const key = String(e.author_id);
        if (!groups.has(key)) groups.set(key, { author_id: key, sale_count: 0, sales_tzs: 0, author_earnings_tzs: 0, provider_fee_share_tzs: 0, platform_share_tzs: 0, eligible_tzs: 0, pending_tzs: 0, processing_tzs: 0, paid_tzs: 0 });
        const g = groups.get(key); g.sale_count++; g.sales_tzs += Number(e.sale_amount_tzs || 0); g.author_earnings_tzs += Number(e.author_share_tzs || 0);
        g.provider_fee_share_tzs += Number(e.provider_fee_share_tzs || 0); g.platform_share_tzs += Number(e.platform_share_tzs || 0);
        if (e.status === "available" || (e.status === "pending" && new Date(e.available_at) <= new Date())) g.eligible_tzs += Number(e.author_share_tzs || 0);
        else if (e.status === "pending") g.pending_tzs += Number(e.author_share_tzs || 0);
        if (e.status === "processing") g.processing_tzs += Number(e.author_share_tzs || 0);
        if (e.status === "paid") g.paid_tzs += Number(e.author_share_tzs || 0);
      }
      const list = await Promise.all([...groups.values()].map(async (g) => ({ ...g, author_name: await resolveAuthorName(g.author_id, (earnings || []).filter((e: any) => String(e.author_id) === g.author_id)) })));
      return json({ success: true, merchant: { name: "DERRICK KIPAJI OF AFRIKA & CO", number: "23544652", network: "HaloPesa" }, policy: { author_percent: 92.5, provider_percent: 2.5, platform_percent: 5, collection_provider: "FastLipa", payout_provider: "FastLipa", payout_status: "temporarily_paused_pending_provider_contract_verification", standard: "monthly", urgent_requires_reason: true }, authors: list, recent_payouts: payouts || [] });
    }

    if (action === "quote" || action === "send") {
      return json({
        success: false,
        payout_paused: true,
        error: "Author payouts are temporarily paused while I|ONE completes the FastLipa payout integration. No BLMPay request was sent and your earnings remain safely in your author balance."
      }, 503);
    }

    return json({ success: false, error: "Unknown action." }, 400);
  } catch (error) {
    console.error("ione-author-payouts error:", error);
    return json({ success: false, error: error instanceof Error ? error.message : "Unexpected payout error." }, 500);
  }
});