import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const clean=(v:unknown,n=180)=>String(v??"").trim().replace(/\s+/g," ").slice(0,n);
const normPhone=(v:unknown)=>{let s=String(v||"").replace(/[\s()+-]/g,"");if(s.startsWith("0"))s="255"+s.slice(1);if(s.startsWith("7")||s.startsWith("6"))s="255"+s;return /^255[67]\d{8}$/.test(s)?s:"";};
const NETWORKS:Record<string,string>={AIRTEL:"AirtelMoney",AIRTELMONEY:"AirtelMoney",TIGO:"TigoPesa",TIGOPESA:"TigoPesa",MIXX:"TigoPesa",MIXXBY_YAS:"TigoPesa",MPESA:"M-PESA","M-PESA":"M-PESA",VODACOM:"M-PESA",HALOTEL:"Halopesa",HALOPESA:"Halopesa"};
async function validAuthoritySession(admin:any,raw:unknown){const token=String(raw||"").trim();if(!/^[0-9a-f]{64}$/i.test(token))return false;const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");const {data,error}=await admin.from("ione_authority_sessions").select("token_hash").eq("token_hash",hash).gt("expires_at",new Date().toISOString()).is("revoked_at",null).maybeSingle();return !error&&!!data;}
async function fastlipa(api:string,path:string,init?:RequestInit){const res=await fetch("https://api.fastlipa.com/v1"+path,{...init,headers:{Authorization:"Bearer "+api,Accept:"application/json",...(init?.headers||{})},signal:AbortSignal.timeout(25000)});const raw=await res.text();let data:any={};try{data=raw?JSON.parse(raw):{};}catch{data={raw:raw.slice(0,500)};}return {res,data};}
const parse=(v:any)=>v?.data?.payout||v?.data||v?.payout||v||{};
const state=(v:any)=>{const s=String(parse(v)?.status||v?.status_text||"").toLowerCase();if(["success","successful","completed","complete","paid","disbursed"].includes(s))return "completed";if(["failed","failure","rejected","reversed","cancelled","canceled"].includes(s))return "failed";return "pending";};
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});if(req.method!=="POST")return json({success:false,error:"POST required."},405);
 try{
  const url=Deno.env.get("SUPABASE_URL")||"",service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"",api=Deno.env.get("FASTLIPA_API_KEY")?.trim()||"";
  if(!url||!service)return json({success:false,error:"Server configuration is missing."},500);
  const admin=createClient(url,service,{auth:{autoRefreshToken:false,persistSession:false}}),body=await req.json().catch(()=>({}));
  if(!(await validAuthoritySession(admin,body?.authority_session)))return json({success:false,error:"Authority Press session expired. Unlock again."},401);
  const action=clean(body?.action||"list",40).toLowerCase(),now=new Date().toISOString();
  if(action==="list"){
   const [{data:orders,error:oe},{data:earnings,error:ee},{data:payouts,error:pe}]=await Promise.all([
    admin.from("ione_hardcover_orders").select("id,reference,book_id,bookshop_id,registry_id,author_id,customer_name,customer_phone,quantity,unit_price_tzs,books_total_tzs,delivery_fee_tzs,total_amount_tzs,author_share_tzs,bookshop_share_tzs,platform_share_tzs,payment_status,fulfillment_status,paid_at,created_at").order("created_at",{ascending:false}).limit(500),
    admin.from("ione_hardcover_earnings").select("id,order_id,book_id,recipient_type,recipient_id,gross_share_tzs,status,payout_id,created_at").order("created_at",{ascending:false}).limit(5000),
    admin.from("ione_hardcover_payouts").select("*").order("requested_at",{ascending:false}).limit(200)
   ]);
   if(oe||ee||pe)return json({success:false,error:"Could not load hardcover orders and payout records."},500);
   const authors=new Map<string,any>(),shops=new Map<string,any>();
   const authorIds=[...new Set((earnings||[]).filter((x:any)=>x.recipient_type==="author").map((x:any)=>String(x.recipient_id)))];
   const shopIds=[...new Set((earnings||[]).filter((x:any)=>x.recipient_type==="bookshop"&&x.recipient_id).map((x:any)=>String(x.recipient_id)))];
   if(authorIds.length){const {data}=await admin.from("ione_author_access").select("user_id,known_author_name,real_name,phone").in("user_id",authorIds);(data||[]).forEach((x:any)=>authors.set(String(x.user_id),x));}
   if(shopIds.length){const {data}=await admin.from("ione_bookshop_registry").select("id,shop_name,owner_name,phone_number,region,city").in("id",shopIds);(data||[]).forEach((x:any)=>shops.set(String(x.id),x));}
   const groups=new Map<string,any>();
   for(const e of earnings||[]){const key=e.recipient_type+":"+(e.recipient_id||"platform");if(!groups.has(key))groups.set(key,{recipient_type:e.recipient_type,recipient_id:e.recipient_id,gross_available_tzs:0,held_tzs:0,processing_tzs:0,paid_tzs:0,recipient_name:"",recipient_phone:""});const g=groups.get(key);const amount=Number(e.gross_share_tzs||0);if(e.status==="available")g.gross_available_tzs+=amount;else if(e.status==="held")g.held_tzs+=amount;else if(e.status==="processing")g.processing_tzs+=amount;else if(e.status==="paid")g.paid_tzs+=amount;}
   for(const g of groups.values()){const x=g.recipient_type==="author"?authors.get(String(g.recipient_id)):g.recipient_type==="bookshop"?shops.get(String(g.recipient_id)):null;g.recipient_name=String(g.recipient_type==="platform"?"I|ONE Platform":x?.known_author_name||x?.real_name||x?.shop_name||x?.owner_name||(g.recipient_type==="author"?"Author":"Bookshop"));g.recipient_phone=String(x?.phone||x?.phone_number||"");}
   return json({success:true,orders:orders||[],recipients:[...groups.values()],payouts:payouts||[],policy:{author_percent:70,bookshop_percent:25,platform_percent:5,collection_fee_percent:2.5,payout_fee_tzs:2000,minimum_gross_payout_tzs:3000}});
  }
  if(action==="fulfillment_update"){
   const orderId=clean(body?.order_id,64),next=clean(body?.fulfillment_status,30).toLowerCase();
   if(!/^[0-9a-f-]{36}$/i.test(orderId)||!["accepted","preparing","ready","dispatched","completed"].includes(next))return json({success:false,error:"Choose a valid order and fulfilment status."},400);
   const {data:order,error}=await admin.from("ione_hardcover_orders").select("id,payment_status,fulfillment_status").eq("id",orderId).maybeSingle();
   if(error||!order)return json({success:false,error:"Hardcover order not found."},404);
   if(order.payment_status!=="paid")return json({success:false,error:"Only verified paid orders can be fulfilled."},409);
   const patch:any={fulfillment_status:next,updated_at:now};if(next==="completed")patch.fulfilled_at=now;
   const {error:ue}=await admin.from("ione_hardcover_orders").update(patch).eq("id",orderId).eq("payment_status","paid");
   if(ue)return json({success:false,error:"Could not update order fulfilment."},500);
   if(next==="completed"){const {error:ee}=await admin.from("ione_hardcover_earnings").update({status:"available",updated_at:now}).eq("order_id",orderId).eq("status","held");if(ee)return json({success:false,error:"Order completed, but earnings could not be released."},500);}
   return json({success:true,fulfillment_status:next,message:next==="completed"?"Order marked completed. Author and bookshop earnings are now available for payout.":"Order status updated."});
  }
  if(action==="quote"||action==="send"){
   const type=clean(body?.recipient_type,20),id=clean(body?.recipient_id,64),phone=normPhone(body?.recipient_phone),network=NETWORKS[String(body?.recipient_network||"").toUpperCase()]||"";
   if(!["author","bookshop","platform"].includes(type)||(type!=="platform"&&!/^[0-9a-f-]{36}$/i.test(id))||!phone||!network)return json({success:false,error:"Select an author, bookshop or I|ONE platform and enter a valid payout phone number and network."},400);
   const recipientId=type==="platform"?null:id;
   let earningsQuery=admin.from("ione_hardcover_earnings").select("id,gross_share_tzs").eq("recipient_type",type).eq("status","available").is("payout_id",null).order("created_at",{ascending:true});
   earningsQuery=type==="platform"?earningsQuery.is("recipient_id",null):earningsQuery.eq("recipient_id",id);
   const {data:rows,error}=await earningsQuery;
   if(error)return json({success:false,error:"Could not read available hardcover earnings."},500);
   const gross=(rows||[]).reduce((n:number,x:any)=>n+Number(x.gross_share_tzs||0),0);
   if(gross<3000)return json({success:false,error:"Available balance must be at least TZS 3,000 before a payout."},400);
   if(gross>5000000)return json({success:false,error:"FastLipa's single-payout maximum is TZS 5,000,000. Split the payout."},400);
   const recipient=type==="author"
    ? await admin.from("ione_author_access").select("known_author_name,real_name,phone").eq("user_id",id).maybeSingle()
    : type==="bookshop" ? await admin.from("ione_bookshop_registry").select("shop_name,owner_name,phone_number").eq("id",id).maybeSingle() : {data:{known_author_name:"I|ONE Platform"},error:null};
   if(recipient.error||!recipient.data)return json({success:false,error:"Recipient contact record not found."},404);
   const name=String(recipient.data.known_author_name||recipient.data.real_name||recipient.data.shop_name||recipient.data.owner_name||(type==="platform"?"I|ONE Platform":"I|ONE recipient"));
   if(action==="quote")return json({success:true,recipient_type:type,recipient_id:recipientId,recipient_name:name,recipient_phone:phone,recipient_network:network,gross_amount_tzs:gross,payout_fee_tzs:2000,estimated_net_tzs:Math.max(0,gross-2000),minimum_gross_tzs:3000,note:"The TZS 2,000 fee is charged to this recipient's payout. FastLipa's final fee and deposit are reconciled from its response."});
   if(!api)return json({success:false,error:"FASTLIPA_API_KEY is not configured."},500);
   const payoutId=crypto.randomUUID(),reference="IONE-HC-PAYOUT-"+crypto.randomUUID().replace(/-/g,"").toUpperCase();
   const {data:created,error:ie}=await admin.from("ione_hardcover_payouts").insert({id:payoutId,recipient_type:type,recipient_id:id,recipient_name:name,recipient_phone:phone,recipient_network:network,gross_amount_tzs:gross,payout_fee_tzs:2000,net_amount_tzs:Math.max(0,gross-2000),payout_reference:reference,status:"pending",provider_response:{state:"reserved_before_provider_request"}}).select("id").single();
   if(ie||!created)return json({success:false,error:"Could not reserve the payout record. No money was sent."},500);
   const ids=(rows||[]).map((x:any)=>x.id);
   const {data:claimed,error:ce}=await admin.from("ione_hardcover_earnings").update({status:"processing",payout_id:payoutId,updated_at:now}).in("id",ids).eq("status","available").is("payout_id",null).select("id,gross_share_tzs");
   const total=(claimed||[]).reduce((n:number,x:any)=>n+Number(x.gross_share_tzs||0),0);
   if(ce||!claimed||claimed.length!==rows.length||total!==gross){if(claimed?.length)await admin.from("ione_hardcover_earnings").update({status:"available",payout_id:null,updated_at:now}).eq("payout_id",payoutId);await admin.from("ione_hardcover_payouts").delete().eq("id",payoutId);return json({success:false,error:"Available balance changed. Refresh and quote again; no payout was sent."},409);}
   let sent:any;try{sent=await fastlipa(api,"/payout/send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({amount:gross,name,network,number:phone,reference})});}
   catch(e){await admin.from("ione_hardcover_payouts").update({provider_response:{state:"unknown_after_request",message:clean(e instanceof Error?e.message:"network error")}}).eq("id",payoutId);return json({success:true,payout_status:"pending",payout_id:payoutId,payout_reference:reference,message:"FastLipa response is uncertain. Earnings remain reserved; reconcile before retrying."},202);}
   const p=parse(sent.data),accepted=sent.res.ok&&(sent.data?.status===true||["processing","pending","accepted"].includes(String(p?.status||"").toLowerCase()));
   if(!accepted){const definite=sent.res.status>=400&&sent.res.status<500&&sent.res.status!==429;if(definite){await admin.from("ione_hardcover_earnings").update({status:"available",payout_id:null,updated_at:new Date().toISOString()}).eq("payout_id",payoutId);await admin.from("ione_hardcover_payouts").update({status:"failed",provider_response:sent.data}).eq("id",payoutId);return json({success:false,error:sent.data?.message||"FastLipa rejected the payout. Earnings were released."},422);}await admin.from("ione_hardcover_payouts").update({provider_response:{state:"unknown_provider_response",response:sent.data}}).eq("id",payoutId);return json({success:true,payout_status:"pending",payout_id:payoutId,payout_reference:reference,message:"Payout outcome uncertain. Earnings remain reserved."},202);}
   const tranid=clean(p?.tranID||p?.tranid||p?.transaction_id||p?.id,120),fee=Number(p?.fee),deposit=Number(p?.deposit);
   const actualFee=Number.isFinite(fee)&&fee>=0?Math.round(fee):2000,actualNet=Number.isFinite(deposit)&&deposit>=0?Math.round(deposit):Math.max(0,gross-actualFee);
   await admin.from("ione_hardcover_payouts").update({provider_transaction_id:tranid||null,payout_fee_tzs:actualFee,net_amount_tzs:actualNet,provider_response:{state:"accepted_processing",tranid:tranid||null,response:sent.data}}).eq("id",payoutId);
   return json({success:true,payout_status:"pending",payout_id:payoutId,payout_reference:reference,gross_amount_tzs:gross,payout_fee_tzs:actualFee,net_amount_tzs:actualNet,message:"FastLipa accepted the payout. It is processing and is not marked paid until reconciled."},202);
  }
  if(action==="reconcile"){
   if(!api)return json({success:false,error:"FASTLIPA_API_KEY is not configured."},500);
   const payoutId=clean(body?.payout_id,64);if(!payoutId)return json({success:false,error:"Payout ID is required."},400);
   const {data:payout,error}=await admin.from("ione_hardcover_payouts").select("*").eq("id",payoutId).maybeSingle();
   if(error||!payout)return json({success:false,error:"Payout record not found."},404);
   if(["completed","failed","reversed"].includes(payout.status))return json({success:true,payout_status:payout.status,message:"Payout already reconciled."});
   const saved=payout.provider_response||{};
   const tranid=clean(payout.provider_transaction_id||saved?.tranid||saved?.response?.data?.tranID||saved?.response?.data?.tranid||saved?.response?.data?.transaction_id,120);
   if(!tranid)return json({success:false,error:"FastLipa has not returned a transaction ID. Keep the earnings reserved and contact support before retrying."},409);
   const check=await fastlipa(api,"/payout/status?tranid="+encodeURIComponent(tranid));if(!check.res.ok)return json({success:false,error:"FastLipa status check failed. Earnings remain reserved."},502);
   const s=state(check.data),stamp=new Date().toISOString();
   if(s==="pending")return json({success:true,payout_status:"pending",message:"FastLipa still reports processing. Earnings remain reserved."});
   if(s==="completed"){await admin.from("ione_hardcover_payouts").update({status:"completed",provider_response:{...(payout.provider_response||{}),final_status_response:check.data},completed_at:stamp}).eq("id",payoutId);await admin.from("ione_hardcover_earnings").update({status:"paid",payout_fee_tzs:payout.payout_fee_tzs,net_paid_tzs:payout.net_amount_tzs,updated_at:stamp}).eq("payout_id",payoutId);return json({success:true,payout_status:"completed",message:"FastLipa confirms payment. Earnings marked paid."});}
   await admin.from("ione_hardcover_payouts").update({status:"failed",provider_response:{...(payout.provider_response||{}),final_status_response:check.data}}).eq("id",payoutId);await admin.from("ione_hardcover_earnings").update({status:"available",payout_id:null,updated_at:stamp}).eq("payout_id",payoutId);return json({success:true,payout_status:"failed",message:"FastLipa confirms failure. Earnings returned to available balance."});
  }
  return json({success:false,error:"Unknown action."},400);
 }catch(error){console.error("ione-hardcover-payouts:",error instanceof Error?error.message:"unknown");return json({success:false,error:"Hardcover payout operation failed."},500);}
});