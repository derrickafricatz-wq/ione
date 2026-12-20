import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const clean=(v:unknown,n=180)=>String(v??"").trim().replace(/\s+/g," ").slice(0,n);
const normPhone=(v:unknown)=>{let s=String(v||"").replace(/[\s()+-]/g,"");if(s.startsWith("0"))s="255"+s.slice(1);if(s.startsWith("7")||s.startsWith("6"))s="255"+s;return /^255[67]\d{8}$/.test(s)?s:"";};
const NETWORKS:Record<string,string>={AIRTEL:"AirtelMoney",AIRTELMONEY:"AirtelMoney",TIGO:"TigoPesa",TIGOPESA:"TigoPesa",MIXX:"TigoPesa",MIXXBY_YAS:"TigoPesa",MPESA:"M-PESA","M-PESA":"M-PESA",VODACOM:"M-PESA",HALOTEL:"Halopesa",HALOPESA:"Halopesa"};
const parseApi=(v:any)=>v?.data?.payout||v?.data||v?.payout||v||{};
async function validAuthoritySession(admin:any,rawToken:unknown):Promise<boolean>{
 const token=String(rawToken||"").trim();if(!/^[0-9a-f]{64}$/i.test(token))return false;
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
 const tokenHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 const {data,error}=await admin.from("ione_authority_sessions").select("token_hash").eq("token_hash",tokenHash).gt("expires_at",new Date().toISOString()).is("revoked_at",null).maybeSingle();
 return !error&&!!data;
}
async function fastlipa(apiKey:string,path:string,init?:RequestInit){
 const response=await fetch("https://api.fastlipa.com/v1"+path,{...init,headers:{Authorization:`Bearer ${apiKey}`,Accept:"application/json",...(init?.headers||{})},signal:AbortSignal.timeout(25000)});
 const raw=await response.text();let data:any={};try{data=raw?JSON.parse(raw):{};}catch{data={raw:raw.slice(0,500)};}return {response,data};
}
function payoutState(data:any):"completed"|"failed"|"pending"{
 const p=parseApi(data);const s=String(p.status||data?.status_text||data?.data?.status||"").toLowerCase();
 if(["success","successful","completed","complete","paid","disbursed"].includes(s))return "completed";
 if(["failed","failure","rejected","reversed","cancelled","canceled"].includes(s))return "failed";return "pending";
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});if(req.method!=="POST")return json({success:false,error:"POST required."},405);
 try{
  const url=Deno.env.get("SUPABASE_URL")?.trim(),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim(),apiKey=Deno.env.get("FASTLIPA_API_KEY")?.trim();
  if(!url||!serviceKey)return json({success:false,error:"Server configuration is missing."},500);
  const body=await req.json().catch(()=>({}));const admin=createClient(url,serviceKey,{auth:{autoRefreshToken:false,persistSession:false}});
  if(!(await validAuthoritySession(admin,body?.authority_session)))return json({success:false,error:"Authority Press session expired. Unlock again."},401);
  const action=clean(body?.action||"list",40).toLowerCase(),now=new Date().toISOString();
  const getRows=async(authorId:string)=>{
   const {data,error}=await admin.from("ione_author_earnings").select("id,order_id,book_id,author_id,sale_amount_tzs,author_share_tzs,status,available_at").eq("author_id",authorId).in("status",["pending","available"]).is("payout_id",null).lte("available_at",now).order("earned_at",{ascending:true});
   if(error)throw new Error("Could not read author earnings.");return data||[];
  };
  const authorName=async(authorId:string,rows:any[])=>{
   const {data}=await admin.from("authors").select("full_name,user_id").eq("user_id",authorId).maybeSingle();if(data?.full_name)return String(data.full_name);
   const ids=[...new Set(rows.map(x=>x.book_id))];if(ids.length){const {data:books}=await admin.from("heavens_books").select("author_name").in("id",ids).limit(1);if(books?.[0]?.author_name)return String(books[0].author_name);}
   return "Author "+authorId.slice(0,8);
  };
  if(action==="list"){
   const {data:earnings,error}=await admin.from("ione_author_earnings").select("id,order_id,book_id,author_id,sale_amount_tzs,author_share_tzs,provider_fee_share_tzs,platform_share_tzs,status,earned_at,available_at,payout_id").order("earned_at",{ascending:false}).limit(5000);
   if(error)return json({success:false,error:"Could not load the author earnings ledger."},500);
   const {data:payouts,error:pe}=await admin.from("ione_author_payouts").select("id,author_id,author_name,recipient_phone,recipient_network,amount_tzs,provider_fee_tzs,total_debit_tzs,payout_reference,status,payout_reason,requested_at,completed_at,provider_response").order("requested_at",{ascending:false}).limit(100);
   if(pe)return json({success:false,error:"Could not load payout history."},500);
   const groups=new Map<string,any>();
   for(const e of earnings||[]){const k=String(e.author_id);if(!groups.has(k))groups.set(k,{author_id:k,sale_count:0,sales_tzs:0,author_earnings_tzs:0,provider_fee_share_tzs:0,platform_share_tzs:0,eligible_tzs:0,pending_tzs:0,processing_tzs:0,paid_tzs:0});
    const g=groups.get(k);g.sale_count++;g.sales_tzs+=Number(e.sale_amount_tzs||0);g.author_earnings_tzs+=Number(e.author_share_tzs||0);g.provider_fee_share_tzs+=Number(e.provider_fee_share_tzs||0);g.platform_share_tzs+=Number(e.platform_share_tzs||0);
    if(e.status==="available"||(e.status==="pending"&&new Date(e.available_at)<=new Date()))g.eligible_tzs+=Number(e.author_share_tzs||0);else if(e.status==="pending")g.pending_tzs+=Number(e.author_share_tzs||0);
    if(e.status==="processing")g.processing_tzs+=Number(e.author_share_tzs||0);if(e.status==="paid")g.paid_tzs+=Number(e.author_share_tzs||0);
   }
   const authors=await Promise.all([...groups.values()].map(async g=>({...g,author_name:await authorName(g.author_id,(earnings||[]).filter((e:any)=>String(e.author_id)===g.author_id))})));
   return json({success:true,merchant:{name:"DERRICK KIPAJI OF AFRIKA & CO",number:"23544652",network:"HaloPesa"},policy:{author_percent:92.5,provider_percent:2.5,platform_percent:5,payout_provider:"FastLipa",payout_status:"authority_controlled",payout_fee_tzs:2000,payout_minimum_tzs:3000,standard:"monthly"},authors,recent_payouts:payouts||[]});
  }
  if(action==="quote"||action==="send"){
   const authorId=clean(body?.author_id,64),phone=normPhone(body?.recipient_phone),network=NETWORKS[String(body?.recipient_network||"").toUpperCase()]||"",reason=clean(body?.payout_reason||"monthly",30),details=clean(body?.reason_details,500);
   if(!authorId||!phone||!network)return json({success:false,error:"Select an author and enter a valid Tanzanian number and supported network."},400);
   if(!["monthly","urgent_exception"].includes(reason)||(reason==="urgent_exception"&&details.length<12))return json({success:false,error:"Invalid payout reason or missing urgent explanation."},400);
   const rows=await getRows(authorId),gross=rows.reduce((n:number,x:any)=>n+Number(x.author_share_tzs||0),0);
   if(gross<3000)return json({success:false,error:"Available author balance must be at least TZS 3,000 (FastLipa minimum)."},400);
   if(action==="quote")return json({success:true,author_id:authorId,recipient_name:await authorName(authorId,rows),recipient_phone:phone,recipient_network:network,balance_tzs:gross,amount_tzs:gross-2000,provider_fee_tzs:2000,total_debit_tzs:gross,payout_reason:reason,reason_details:details,minimum_gross_tzs:3000,note:"FastLipa deducts the payout fee from the gross amount. Verify the final fee and deposit in its response."});
   if(!apiKey)return json({success:false,error:"FASTLIPA_API_KEY is not configured in Supabase secrets."},500);
   if(gross>5000000)return json({success:false,error:"FastLipa's maximum single payout is TZS 5,000,000. Split this balance into separate payouts."},400);
   const name=await authorName(authorId,rows),payoutId=crypto.randomUUID(),reference="IONE-AUTHOR-"+crypto.randomUUID().replace(/-/g,"").toUpperCase();
   const {data:created,error:ie}=await admin.from("ione_author_payouts").insert({id:payoutId,author_id:authorId,author_name:name,recipient_phone:phone,recipient_network:network,amount_tzs:gross-2000,provider_fee_tzs:2000,total_debit_tzs:gross,payout_reference:reference,idempotency_key:crypto.randomUUID(),status:"pending",payout_reason:reason,requested_by:"authority_press",provider_response:{state:"reserved_before_provider_request",reason_details:details||null}}).select("id").single();
   if(ie||!created)return json({success:false,error:"Could not reserve payout record. No money was sent."},500);
   const ids=rows.map(x=>x.id);
   const {data:claimed,error:ce}=await admin.from("ione_author_earnings").update({status:"processing",payout_id:payoutId,updated_at:now}).in("id",ids).in("status",["pending","available"]).is("payout_id",null).lte("available_at",now).select("id,author_share_tzs");
   const claimedTotal=(claimed||[]).reduce((n:number,x:any)=>n+Number(x.author_share_tzs||0),0);
   if(ce||!claimed||claimed.length!==rows.length||claimedTotal!==gross){if(claimed?.length)await admin.from("ione_author_earnings").update({status:"available",payout_id:null,updated_at:now}).eq("payout_id",payoutId);await admin.from("ione_author_payouts").delete().eq("id",payoutId);return json({success:false,error:"Available balance changed during confirmation. Refresh and quote again. No money was sent."},409);}
   let result:any;try{result=await fastlipa(apiKey,"/payout/send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({amount:gross,name,network,number:phone,reference})});}
   catch(e){await admin.from("ione_author_payouts").update({provider_response:{state:"unknown_after_request",message:clean(e instanceof Error?e.message:"network error")},updated_at:new Date().toISOString()}).eq("id",payoutId);return json({success:true,payout_status:"pending",payout_id:payoutId,payout_reference:reference,message:"FastLipa response is uncertain. Earnings remain reserved. Reconcile before retrying; do not submit again."},202);}
   const p=parseApi(result.data),accepted=result.response.ok&&(result.data?.status===true||["processing","pending","accepted"].includes(String(p?.status||"").toLowerCase()));
   if(!accepted){const reject=result.response.status>=400&&result.response.status<500&&result.response.status!==429;if(reject){await admin.from("ione_author_earnings").update({status:"available",payout_id:null,updated_at:new Date().toISOString()}).eq("payout_id",payoutId);await admin.from("ione_author_payouts").update({status:"failed",provider_response:result.data,updated_at:new Date().toISOString()}).eq("id",payoutId);return json({success:false,error:result.data?.message||"FastLipa rejected the payout. Earnings were released.",provider_code:result.data?.code||null},422);}
    await admin.from("ione_author_payouts").update({provider_response:{state:"unknown_provider_response",response:result.data},updated_at:new Date().toISOString()}).eq("id",payoutId);return json({success:true,payout_status:"pending",payout_id:payoutId,payout_reference:reference,message:"Outcome uncertain. Earnings remain reserved; reconcile before retrying."},202);}
   const tranid=clean(p?.tranID||p?.tranid||p?.transaction_id||p?.id,120);
   const reportedFee=Number(p?.fee),reportedDeposit=Number(p?.deposit);
   const actualFee=Number.isFinite(reportedFee)&&reportedFee>=0?Math.round(reportedFee):2000;
   const actualReceive=Number.isFinite(reportedDeposit)&&reportedDeposit>=0?Math.round(reportedDeposit):Math.max(0,gross-actualFee);
   await admin.from("ione_author_payouts").update({amount_tzs:actualReceive,provider_fee_tzs:actualFee,total_debit_tzs:gross,provider_response:{state:"accepted_processing",tranid:tranid||null,response:result.data},updated_at:new Date().toISOString()}).eq("id",payoutId);
   return json({success:true,payout_status:"pending",payout_id:payoutId,payout_reference:reference,tranid:tranid||null,amount_tzs:actualReceive,provider_fee_tzs:actualFee,total_debit_tzs:gross,message:"FastLipa accepted the payout. The recorded fee and deposit reflect its response. It is processing, not yet confirmed paid."},202);
  }
  if(action==="reconcile"){
   if(!apiKey)return json({success:false,error:"FASTLIPA_API_KEY is not configured."},500);
   const payoutId=clean(body?.payout_id,64);if(!payoutId)return json({success:false,error:"Payout ID is required."},400);
   const {data:payout,error}=await admin.from("ione_author_payouts").select("*").eq("id",payoutId).maybeSingle();if(error||!payout)return json({success:false,error:"Payout record not found."},404);
   if(["completed","failed","reversed"].includes(payout.status))return json({success:true,payout_status:payout.status,message:"This payout is already reconciled."});
   const saved=payout.provider_response||{},tranid=clean(saved?.tranid||saved?.data?.tranID||saved?.data?.tranid,120);
   if(!tranid)return json({success:false,error:"FastLipa has not supplied a transaction ID. Keep earnings reserved and contact FastLipa before retrying."},409);
   const check=await fastlipa(apiKey,"/payout/status?tranid="+encodeURIComponent(tranid));if(!check.response.ok)return json({success:false,error:"FastLipa status check failed. Payout remains pending and reserved.",provider_http_status:check.response.status},502);
   const state=payoutState(check.data);if(state==="pending")return json({success:true,payout_status:"pending",provider_status:parseApi(check.data)?.status||"processing",message:"FastLipa still reports processing. Earnings remain reserved."});
   const stamp=new Date().toISOString();
   if(state==="completed"){await admin.from("ione_author_payouts").update({status:"completed",provider_response:{...saved,final_status_response:check.data},completed_at:stamp,updated_at:stamp}).eq("id",payoutId);await admin.from("ione_author_earnings").update({status:"paid",updated_at:stamp}).eq("payout_id",payoutId);return json({success:true,payout_status:"completed",message:"FastLipa confirms completion. Earnings marked paid."});}
   await admin.from("ione_author_payouts").update({status:"failed",provider_response:{...saved,final_status_response:check.data},updated_at:stamp}).eq("id",payoutId);await admin.from("ione_author_earnings").update({status:"available",payout_id:null,updated_at:stamp}).eq("payout_id",payoutId);return json({success:true,payout_status:"failed",message:"FastLipa confirms failure. Earnings returned to available balance."});
  }
  return json({success:false,error:"Unknown action."},400);
 }catch(error){console.error("ione-author-payouts error:",error instanceof Error?error.message:"unknown");return json({success:false,error:error instanceof Error?error.message:"Unexpected payout error."},500);}
});