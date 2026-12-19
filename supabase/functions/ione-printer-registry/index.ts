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
      if(!user) return json({success:false,error:"Please refresh I|ONE and try again."},401);
      const company_name=clean(body?.company_name,160), contact_name=clean(body?.contact_name,160);
      const phone_number=clean(body?.phone_number,24), whatsapp_number=clean(body?.whatsapp_number,24);
      const email=clean(body?.email,254), region=clean(body?.region,100), city=clean(body?.city,100);
      const address=clean(body?.address,240), services=clean(body?.services,1200);
      const minimum_quantity=clean(body?.minimum_quantity,120), description=clean(body?.description,1200);
      const delivery_available=body?.delivery_available===true;
      if(company_name.length<2||contact_name.length<2||region.length<2||city.length<2||services.length<2||phone_number.replace(/\D/g,"").length<9)
        return json({success:false,error:"Complete the company, contact person, valid phone, region, city and printing services."},400);
      if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({success:false,error:"Enter a valid email address or leave it blank."},400);
      const {data,error}=await admin.from("ione_printer_registry").insert({
        owner_user_id:user.id,company_name,contact_name,phone_number,whatsapp_number,email,region,city,address,
        services,minimum_quantity,delivery_available,description,status:"pending"
      }).select("id,company_name,status,created_at").single();
      if(error){console.error("Printer registration insert:",error);return json({success:false,error:"Your printer registration could not be submitted. Please try again."},500);}
      return json({success:true,application:data,message:"Application submitted. Authority Press will verify your printing company before it appears in the Printer Network."});
    }

    if(action==="verified_list"){
      const user=await getUser(req,url,anonKey);
      if(!user) return json({success:false,error:"Please refresh I|ONE and try again."},401);
      const {data:author,error:authorError}=await admin.from("ione_author_access").select("status,verification_status").eq("user_id",user.id).maybeSingle();
      if(authorError||!author||author.status!=="active"||author.verification_status!=="verified")
        return json({success:false,error:"The Printer Network is available to Authority-verified I|ONE authors. Open Author Studio after your author profile is approved."},403);
      const {data,error}=await admin.from("ione_printer_registry")
        .select("id,company_name,contact_name,phone_number,whatsapp_number,email,region,city,address,services,minimum_quantity,delivery_available,description")
        .eq("status","approved").order("company_name",{ascending:true});
      if(error) return json({success:false,error:"Could not load approved printing companies."},500);
      return json({success:true,printers:data||[]});
    }

    if(action==="authority_list"||action==="authority_update"){
      if(!(await validAuthoritySession(admin,body?.authority_session||req.headers.get("x-ione-authority-session"))))
        return json({success:false,error:"Authority Press session expired. Unlock Authority Press again."},401);
      if(action==="authority_list"){
        const {data,error}=await admin.from("ione_printer_registry")
          .select("id,company_name,contact_name,phone_number,whatsapp_number,email,region,city,address,services,minimum_quantity,delivery_available,description,status,authority_notes,created_at,verified_at")
          .order("created_at",{ascending:false}).limit(300);
        if(error) return json({success:false,error:"Could not load printer applications."},500);
        return json({success:true,applications:data||[]});
      }
      const id=String(body?.id||"").trim(), status=String(body?.status||"").trim().toLowerCase();
      const authority_notes=clean(body?.authority_notes,2000);
      if(!/^[0-9a-f-]{36}$/i.test(id)||!["approved","rejected","suspended","pending"].includes(status))
        return json({success:false,error:"Choose a valid printer application and status."},400);
      const patch:any={status,authority_notes,updated_at:new Date().toISOString()};
      patch.verified_at=status==="approved"?new Date().toISOString():null;
      const {data,error}=await admin.from("ione_printer_registry").update(patch).eq("id",id)
        .select("id,company_name,status,verified_at").maybeSingle();
      if(error) return json({success:false,error:"Could not update printer verification status."},500);
      if(!data) return json({success:false,error:"Printer application was not found."},404);
      return json({success:true,application:data});
    }
    return json({success:false,error:"Unknown printer registry action."},400);
  } catch(error) {
    console.error("Printer registry error:",error);
    return json({success:false,error:"Unexpected printer registration error."},500);
  }
});
