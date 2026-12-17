import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const MODEL_ID = "eleven_v3";
// Use the verified George voice for both supported language outputs. A dedicated
// native Swahili voice can be configured later after one is added to the account.
const VOICES: Record<string, string> = {
  en: "JBFqnCBsd6RMkjVDRZzb",
  sw: "JBFqnCBsd6RMkjVDRZzb",
};

function detectLanguage(text: string): "en" | "sw" {
  const words = (text.toLowerCase().match(/[a-zà-ÿ']+/g) || []);
  const sw = new Set(["na","ya","wa","ni","kwa","katika","hii","hiyo","sana","lakini","kwamba","ndiyo","kama","mtu","watu","maisha","mungu","kitabu","zaidi","yake","wako","mimi","sisi","ambayo","hivyo","kwenye","yetu","nini","jinsi","bila","kuwa","hata","ile","hao","huyu"]);
  const score = words.reduce((n, word) => n + (sw.has(word) ? 1 : 0), 0);
  return score >= 3 && score / Math.max(1, words.length) >= 0.025 ? "sw" : "en";
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const elevenKey = Deno.env.get("ELEVENLABS_API_KEY");
    if (!url || !serviceKey || !anonKey) return json({ success: false, error: "Server configuration is missing." }, 500);
    if (!elevenKey) return json({ success: false, error: "ElevenLabs is not configured. Check the ELEVENLABS_API_KEY Supabase secret." }, 503);

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json({ success: false, error: "Please reconnect before using Control Voice." }, 401);
    const userClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user) return json({ success: false, error: "Your session could not be verified." }, 401);

    const body = await req.json().catch(() => ({}));
    const bookId = String(body.book_id || "");
    const pageNumber = Number(body.page_number);
    const text = String(body.text || "").replace(/\u0000/g, "").trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookId)) return json({ success: false, error: "Invalid book." }, 400);
    if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 10000) return json({ success: false, error: "Invalid book page." }, 400);
    if (text.length < 20) return json({ success: false, error: "There is not enough selectable text on this page to narrate." }, 422);
    if (text.length > 2800) return json({ success: false, error: "This page contains too much text for one narration segment (Eleven v3 limit)." }, 413);

    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: book, error: bookError } = await admin.from("heavens_books")
      .select("id,author_id,pdf_path,active,payment_required")
      .eq("id", bookId).eq("active", true).maybeSingle();
    if (bookError || !book || !book.pdf_path) return json({ success: false, error: "Book not found or its PDF is unavailable." }, 404);

    let allowed = book.payment_required === false;
    if (!allowed) {
      const { data: access, error: accessError } = await admin.from("book_access")
        .select("book_id").eq("book_id", bookId).eq("customer_id", user.id).limit(1).maybeSingle();
      if (accessError) return json({ success: false, error: "Could not verify your book access." }, 500);
      allowed = !!access;
      if (!allowed) {
        const { data: paidOrder, error: orderError } = await admin.from("book_orders")
          .select("id").eq("book_id", bookId).eq("customer_id", user.id)
          .in("status", ["paid", "completed"]).limit(1).maybeSingle();
        if (orderError) return json({ success: false, error: "Could not verify your payment." }, 500);
        allowed = !!paidOrder;
      }
    }
    if (!allowed) return json({ success: false, error: "A confirmed purchase is required to use Control Voice." }, 403);

    const language = detectLanguage(text);
    const voiceId = VOICES[language];
    const contentHash = await sha256(text);
    const { data: cached, error: cacheError } = await admin.from("book_control_voice_segments")
      .select("id,audio_path,status,language_code")
      .eq("book_id", bookId).eq("page_number", pageNumber).eq("content_hash", contentHash)
      .eq("voice_id", voiceId).eq("model_id", MODEL_ID).maybeSingle();
    if (cacheError) return json({ success: false, error: "Could not check saved narration." }, 500);
    if (cached?.status === "ready" && cached.audio_path) {
      const { data: signed, error: signError } = await admin.storage.from("book-control-voice").createSignedUrl(cached.audio_path, 900);
      if (signError || !signed?.signedUrl) return json({ success: false, error: "Saved narration could not be opened." }, 500);
      return json({ success: true, cached: true, url: signed.signedUrl, language: cached.language_code, page_number: pageNumber });
    }
    if (cached?.status === "generating") return json({ success: true, pending: true, page_number: pageNumber }, 202);

    let segmentId = cached?.id;
    if (segmentId) {
      const { error } = await admin.from("book_control_voice_segments").update({ status: "generating", error_code: null, updated_at: new Date().toISOString() }).eq("id", segmentId);
      if (error) return json({ success: false, error: "Could not restart narration generation." }, 500);
    } else {
      const { data: inserted, error } = await admin.from("book_control_voice_segments").insert({
        book_id: bookId, page_number: pageNumber, content_hash: contentHash, language_code: language,
        voice_id: voiceId, model_id: MODEL_ID, status: "generating", character_count: text.length,
      }).select("id").single();
      if (error) {
        if (error.code === "23505") return json({ success: true, pending: true, page_number: pageNumber }, 202);
        return json({ success: false, error: "Could not prepare narration." }, 500);
      }
      segmentId = inserted.id;
    }

    try {
      const response = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voiceId) + "?output_format=mp3_44100_128", {
        method: "POST",
        headers: { "xi-api-key": elevenKey, "Content-Type": "application/json", "Accept": "audio/mpeg" },
        body: JSON.stringify({ text, model_id: MODEL_ID, language_code: language, apply_text_normalization: "auto" }),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        console.error("ElevenLabs TTS failed:", response.status, detail.slice(0, 500));
        await admin.from("book_control_voice_segments").update({ status: "failed", error_code: "ELEVENLABS_" + response.status, updated_at: new Date().toISOString() }).eq("id", segmentId);
        return json({ success: false, error: response.status === 401 || response.status === 403 ? "ElevenLabs rejected the API key or voice access." : response.status === 429 ? "ElevenLabs rate limit or credit limit reached. Please try again later." : "ElevenLabs could not generate this page. Please try again." }, response.status === 429 ? 429 : 502);
      }
      const audio = new Uint8Array(await response.arrayBuffer());
      if (!audio.length || audio.length > 15 * 1024 * 1024) throw new Error("Invalid audio response.");
      const path = bookId + "/" + pageNumber + "-" + contentHash + ".mp3";
      const { error: uploadError } = await admin.storage.from("book-control-voice").upload(path, audio, { contentType: "audio/mpeg", upsert: true, cacheControl: "31536000" });
      if (uploadError) throw uploadError;
      const { error: updateError } = await admin.from("book_control_voice_segments").update({ status: "ready", audio_path: path, error_code: null, updated_at: new Date().toISOString() }).eq("id", segmentId);
      if (updateError) throw updateError;
      const { data: signed, error: signError } = await admin.storage.from("book-control-voice").createSignedUrl(path, 900);
      if (signError || !signed?.signedUrl) throw new Error("Could not sign generated narration.");
      return json({ success: true, cached: false, url: signed.signedUrl, language, page_number: pageNumber });
    } catch (error) {
      console.error("Control Voice generation/storage failed:", error);
      await admin.from("book_control_voice_segments").update({ status: "failed", error_code: "GENERATION_OR_STORAGE_FAILED", updated_at: new Date().toISOString() }).eq("id", segmentId);
      return json({ success: false, error: "Narration could not be saved. Please try again." }, 502);
    }
  } catch (error) {
    console.error("book-control-voice error:", error);
    return json({ success: false, error: "Unexpected Control Voice error." }, 500);
  }
});
