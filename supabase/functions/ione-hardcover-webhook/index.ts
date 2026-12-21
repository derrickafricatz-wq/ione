import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const hex=(b:Uint8Array)=>Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
async function sign(secret:string,body:string){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return hex(new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(body))));}
function equal(a:string,b:string){if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;}
const phone=(v:unknown)=>{const d=String(v||"").replace(/\D/g,"");return d.startsWith("255")?d:d.startsWith("0")?"255"+d.slice(1):"255"+d;};
async function sms(admin:any,id:string,event:string,to:unknown,message:string){
 const setting=await admin.from("ione_bookshop_sms_settings").select("enabled").eq("id",true).maybeSingle();
 if(setting.error||setting.data?.enabled!==true)return "awaiting_approval";
 const key=Deno.env.get("DARSMS_API_KEY")||"",number=phone(to);if(!key||!/^255[67]\d{8}$/.test(number))return "skipped";
 const idem="hardcover:"+id+":"+event;
 const claim=await admin.from("ione_sokoni_sms_log").insert({idempotency_key:idem,event_type:event,recipient_phone:number,status:"pending"}).select("id").maybeSingle();
 if(claim.error)return claim.error.code==="23505"?"duplicate":"failed";
 try{const res=await fetch("https://dev.darsms.co.tz/api/v1/integrations/sms/send",{method:"POST",headers:{"Content-Type":"application/json","X-API-Key":key},body:JSON.stringify({senderId:Deno.env.get("DARSMS_SENDER_ID")||"DARSMS",to:[number],message:message.replace(/\s+/g," ").slice(0,1500)}),signal:AbortSignal.timeout(12000)});let data:any={};try{data=await res.json();}catch{}const ok=res.ok&&data?.success===true;await admin.from("ione_sokoni_sms_log").update({status:ok?"queued":"failed",provider_message_id:String(data?.data?.messageIds?.[0]||"")||null,error_message:ok?null:String(data?.message||"DARSMS error").slice(0,240),updated_at:new Date().toISOString()}).eq("idempotency_key",idem);return ok?"queued":"failed";}catch(e){await admin.from("ione_sokoni_sms_log").update({status:"failed",error_message:String(e).slice(0,240),updated_at:new Date().toISOString()}).eq("idempotency_key",idem);return "failed";}
}
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return json({success:false,error:"POST required."},405);
 try{
  const secret=Deno.env.get("FASTLIPA_WEBHOOK_SECRET")||"",api=Deno.env.get("FASTLIPA_API_KEY")||"",url=Deno.env.get("SUPABASE_URL")||"",service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!secret||!api||!url||!service)return json({success:false,error:"Webhook configuration is incomplete."},500);
  const raw=await req.text(),sig=req.headers.get("X-FastLipa-Signature")||"",match=/^sha256=([a-f0-9]{64})$/i.exec(sig.trim());
  if(!match||!equal(match[1].toLowerCase(),await sign(secret,raw)))return json({success:false,error:"Invalid FastLipa signature."},401);
  const payload=JSON.parse(raw),event=String(payload?.event||""),data=payload?.data||{},tranid=String(data.tranid||"").trim(),reference=String(data.reference||"").trim(),status=String(data.payment_status||"").toUpperCase(),amount=Number(data.amount);
  if(!["payment.completed","payment.cancelled"].includes(event)||!tranid||!reference||!Number.isFinite(amount))return json({success:false,error:"Unsupported payment event."},400);
  if((event==="payment.completed"&&status!=="COMPLETED")||(event==="payment.cancelled"&&status!=="CANCELLED"))return json({success:false,error:"Webhook event and payment status disagree."},400);
  const admin=createClient(url,service,{auth:{autoRefreshToken:false,persistSession:false}});
  const {data:order,error}=await admin.from("ione_hardcover_orders").select("*").eq("payment_reference",reference).maybeSingle();
  if(error||!order)return json({success:false,error:"Hardcover order not found."},404);
  if(Number(order.total_amount_tzs)!==amount||String(order.payment_transaction_id||"")&&String(order.payment_transaction_id)!==tranid)return json({success:false,error:"Payment details do not match the saved order."},409);
  const check=await fetch("https://api.fastlipa.com/v1/transaction/status?tranid="+encodeURIComponent(tranid),{headers:{Authorization:"Bearer "+api,Accept:"application/json"},signal:AbortSignal.timeout(20000)});
  const rawCheck=await check.text();let provider:any={};try{provider=rawCheck?JSON.parse(rawCheck):{};}catch{}
  const confirmed=provider?.data||{};
  if(!check.ok||provider?.status!==true||String(confirmed.tranid||"")!==tranid||String(confirmed.reference||"")!==reference||Number(confirmed.amount)!==amount||String(confirmed.payment_status||"").toUpperCase()!==status)return json({success:false,error:"FastLipa status reconciliation failed."},409);
  if(status==="COMPLETED"){
   if(!["pending","paid"].includes(String(order.payment_status)))return json({success:false,error:"This order is no longer eligible for payment confirmation."},409);
   if(order.payment_status==="pending"){
    const {error:ue}=await admin.from("ione_hardcover_orders").update({payment_status:"paid",payment_transaction_id:tranid,fulfillment_status:"paid",paid_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",order.id).eq("payment_status","pending");
    if(ue)return json({success:false,error:"Could not confirm the paid order."},500);
   }
   {
    const earnings=[
     {order_id:order.id,book_id:order.book_id,recipient_type:"author",recipient_id:order.author_id,gross_share_tzs:order.author_share_tzs,status:"held"},
     {order_id:order.id,book_id:order.book_id,recipient_type:"bookshop",recipient_id:order.registry_id,gross_share_tzs:order.bookshop_share_tzs,status:"held"},
     {order_id:order.id,book_id:order.book_id,recipient_type:"platform",recipient_id:null,gross_share_tzs:order.platform_share_tzs,status:"held"}
    ];
    const {error:ee}=await admin.from("ione_hardcover_earnings").upsert(earnings,{onConflict:"order_id,recipient_type"});
    if(ee)return json({success:false,error:"Payment was confirmed but earnings could not be recorded."},500);
    const [{data:book},{data:shop},{data:author}]=await Promise.all([
     admin.from("heavens_books").select("title").eq("id",order.book_id).maybeSingle(),
     admin.from("ione_bookshop_registry").select("shop_name,phone_number").eq("id",order.registry_id).maybeSingle(),
     admin.from("ione_author_access").select("phone").eq("user_id",order.author_id).eq("verification_status","verified").maybeSingle()
    ]);
    const title=String(book?.title||"I|ONE book"),customer=order.customer_name+" ("+order.customer_phone+")";
    const where=[order.delivery_region,order.delivery_city,order.delivery_area,order.delivery_address].filter(Boolean).join(", ");
    const orderInfo="Order "+order.reference+" • "+title+" • Qty "+order.quantity+" • Paid TZS "+Number(order.total_amount_tzs).toLocaleString("en-US");
    const shopMsg="I|ONE PAID HARDCOVER ORDER: "+orderInfo+". Customer: "+customer+". Fulfilment: "+order.delivery_method+". Location: "+(where||"Bookshop collection")+". Your bookshop share (25%, including delivery proceeds): TZS "+Number(order.bookshop_share_tzs).toLocaleString("en-US")+" before your TZS 2,000 payout fee. Please accept and arrange fulfilment.";
    const authorMsg="I|ONE HARDCOVER SALE PAID: "+orderInfo+". Customer: "+customer+". Bookshop: "+String(shop?.shop_name||"Selected shop")+". Your author share (70%): TZS "+Number(order.author_share_tzs).toLocaleString("en-US")+" before your TZS 2,000 payout fee. Earnings are held until order fulfilment.";
    const customerMsg="I|ONE: Payment confirmed for "+title+". Order "+order.reference+". Bookshop: "+String(shop?.shop_name||"Selected shop")+". We will update you when the hardcover is ready.";
    const results=await Promise.all([
     sms(admin,order.id,"hardcover_shop_paid",shop?.phone_number,shopMsg),
     sms(admin,order.id,"hardcover_author_paid",author?.phone,authorMsg),
     sms(admin,order.id,"hardcover_customer_paid",order.customer_phone,customerMsg)
    ]);
    await admin.from("ione_hardcover_orders").update({sms_shop_status:results[0],sms_author_status:results[1],sms_customer_status:results[2]}).eq("id",order.id);
   }
   return json({success:true,verified:true,reference,payment_status:"paid"});
  }
  if(status==="CANCELLED"){
   if(order.payment_status==="pending"){
    await admin.from("ione_hardcover_orders").update({payment_status:"cancelled",fulfillment_status:"cancelled",updated_at:new Date().toISOString()}).eq("id",order.id).eq("payment_status","pending");
    await admin.rpc("ione_release_hardcover_stock",{p_bookshop_id:order.bookshop_id,p_quantity:order.quantity});
   }
   return json({success:true,verified:true,reference,payment_status:"cancelled"});
  }
  return json({success:false,error:"Unexpected payment status."},409);
 }catch(error){console.error("ione-hardcover-webhook:",error instanceof Error?error.message:"unknown");return json({success:false,error:"Hardcover payment webhook failed."},500);}
});