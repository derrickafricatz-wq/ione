import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-ione-authority-session",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status,headers:{...corsHeaders,"Content-Type":"application/json"}});
const clean = (v: unknown, max: number) => String(v ?? "").trim().replace(/\s+/g," ").slice(0,max);

async function validAuthoritySession(admin: any, rawToken: unknown): Promise<boolean> {
  const token = String(rawToken || "").trim();
  if (!/^[0-9a-f]{64}$/i.test(token)) return false;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const tokenHash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("");
  const {data,error} = await admin.from("ione_authority_sessions").select("token_hash")
    .eq("token_hash",tokenHash).gt("expires_at",new Date().toISOString()).is("revoked_at",null).maybeSingle();
  return !error && !!data;
}
async function getUser(req: Request, url: string, anonKey: string) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i,"").trim();
  if (!token) return null;
  const client = createClient(url,anonKey,{global:{headers:{Authorization:"Bearer "+token}},auth:{autoRefreshToken:false,persistSession:false}});
  const {data,error} = await client.auth.getUser(token);
  return error ? null : data.user;
}

Deno.serve(async (req: Request) => {
  if(req.method==="OPTIONS") return new Response("ok",{headers:corsHeaders});
  try {
    const url=Deno.env.get("SUPABASE_URL"), serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), anonKey=Deno.env.get("SUPABASE_ANON_KEY");
    if(!url||!serviceKey||!anonKey) return json({success:false,error:"Server configuration is missing."},500);
    const admin=createClient(url,serviceKey,{auth:{autoRefreshToken:false,persistSession:false}});
    const body=await req.json().catch(()=>({}));
    const action=String(body?.action||"").trim().toLowerCase();

    if(action==="submit"){
      const user=await getUser(req,url,anonKey);
      if(!user) return json({success:false,error:"Please sign in or refresh the app before submitting a bookshop registration."},401);
      const shop_name=clean(body?.shop_name,140), owner_name=clean(body?.owner_name,160);
      const phone_number=clean(body?.phone_number,24), email=clean(body?.email,254);
      const region=clean(body?.region,100), city=clean(body?.city,100);
      const address=clean(body?.address,220), directions=clean(body?.directions,300);
      if(shop_name.length<2||owner_name.length<2||region.length<2||city.length<2||address.length<3||phone_number.replace(/\D/g,"").length<9)
        return json({success:false,error:"Complete the shop name, owner name, valid phone, region, city and physical address."},400);
      if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({success:false,error:"Enter a valid email address or leave it blank."},400);
      const {data,error}=await admin.from("ione_bookshop_registry").insert({
        owner_user_id:user.id,shop_name,owner_name,phone_number,email,region,city,address,directions,status:"pending"
      }).select("id,shop_name,status,created_at").single();
      if(error){console.error("Bookshop registration insert:",error);return json({success:false,error:"Your registration could not be submitted. Please try again."},500);}
      return json({success:true,application:data,message:"Registration submitted. Authority Press will verify your bookshop before it appears to authors."});
    }

    if(action==="verified_list"){
      const user=await getUser(req,url,anonKey);
      if(!user) return json({success:false,error:"Please refresh the app and try again."},401);
      const {data,error}=await admin.from("ione_bookshop_registry")
        .select("id,shop_name,phone_number,email,region,city,address,directions")
        .eq("status","approved").order("shop_name",{ascending:true});
      if(error) return json({success:false,error:"Could not load verified bookshops."},500);
      return json({success:true,bookshops:data||[]});
    }

    if(action==="authority_list"||action==="authority_update"){
      if(!(await validAuthoritySession(admin,body?.authority_session||req.headers.get("x-ione-authority-session"))))
        return json({success:false,error:"Authority Press session expired. Unlock Authority Press again."},401);
      if(action==="authority_list"){
        const {data,error}=await admin.from("ione_bookshop_registry")
          .select("id,shop_name,owner_name,phone_number,email,region,city,address,directions,status,authority_notes,created_at,verified_at")
          .order("created_at",{ascending:false}).limit(300);
        if(error) return json({success:false,error:"Could not load bookshop applications."},500);
        return json({success:true,applications:data||[]});
      }
      const id=String(body?.id||"").trim(), status=String(body?.status||"").trim().toLowerCase();
      const authority_notes=clean(body?.authority_notes,2000);
      if(!/^[0-9a-f-]{36}$/i.test(id)||!["approved","rejected","suspended","pending"].includes(status))
        return json({success:false,error:"Choose a valid bookshop application and status."},400);
      const patch:any={status,authority_notes,updated_at:new Date().toISOString()};
      patch.verified_at=status==="approved"?new Date().toISOString():null;
      const {data,error}=await admin.from("ione_bookshop_registry").update(patch).eq("id",id)
        .select("id,shop_name,status,verified_at").maybeSingle();
      if(error) return json({success:false,error:"Could not update the bookshop verification status."},500);
      if(!data) return json({success:false,error:"Bookshop application was not found."},404);
      return json({success:true,application:data});
    }
    return json({success:false,error:"Unknown bookshop registry action."},400);
  } catch(error) {
    console.error("Bookshop registry error:",error);
    return json({success:false,error:"Unexpected bookshop registration error."},500);
  }
});
