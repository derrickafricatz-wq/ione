const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
const json = (body: unknown, status = 410) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, "Content-Type": "application/json" }
});
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  return json({
    success: false,
    provider_retired: true,
    error: "BLMPay is no longer used for Heaven's Books. Please start a new book payment with FastLipa. Existing BLMPay payments can still be checked through the legacy status endpoint."
  }, 410);
});
