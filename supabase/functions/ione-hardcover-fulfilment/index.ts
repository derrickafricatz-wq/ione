import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"https://intoione.space","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(v:unknown,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const clean=(v:unknown,n=240)=>String(v??"").trim().replace(/\s+/g," ").slice(0,n);
const phone=(v:unknown)=>{const d=String(v??"").replace(/\D/g,"");const p=d.startsWith("255")?d:d.startsWith("0")?"255"+d.slice(1):"255"+d;return /^255[67]\d{8}$/.test(p)?p:"";};
async function sendSms(to:unknown,message:string){const key=Deno.env.get("DARSMS_API_KEY")||"";const p=phone(to);if(!key||!p)return "skipped";try{const r=await fetch("https://dev.darsms.co.tz/api/v1/integrations/sms/send",{method:"POST",headers:{"Content-Type":"application/json","X-API-Key":key},body:JSON.stringify({senderId:Deno.env.get("DARSMS_SENDER_ID")||"DARSMS",to:[p],message:message.replace(/\s+/g," ").slice(0,1400)}),signal:AbortSignal.timeout(12000)});const d=await r.json().catch(()=>({}));return r.ok&&d?.success===true?"queued":"failed";}catch{return "failed";}}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({success:false,error:"POST required."},405);
 try{
  const url=Deno.env.get("SUPABASE_URL")||"",anon=Deno.env.get("SUPABASE_ANON_KEY")||"",service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!url||!anon||!service)return json({success:false,error:"I|ONE fulfilment is not configured."},500);
  const authHeader=req.headers.get("Authorization")||"";
  if(!authHeader)return json({success:false,error:"Please sign in to continue."},401);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:authHeader}},auth:{autoRefreshToken:false,persistSession:false}});
  const {data:auth,error:authError}=await userClient.auth.getUser();
  if(authError||!auth.user)return json({success:false,error:"Your I|ONE session expired. Refresh and try again."},401);
  const user=auth.user,body=await req.json().catch(()=>({})),action=clean(body.action,40);
  const admin=createClient(url,service,{auth:{autoRefreshToken:false,persistSession:false}});
  if(action==="check_payment"){
   const orderId=clean(body.order_id,50);
   if(!/^[0-9a-f-]{36}$/i.test(orderId))return json({success:false,error:"Invalid hardcover order."},400);
   const {data:order,error:orderError}=await admin.from("ione_hardcover_orders").select("*").eq("id",orderId).eq("customer_id",user.id).maybeSingle();
   if(orderError||!order)return json({success:false,error:"This hardcover order was not found for your session."},404);
   if(order.payment_status==="paid")return json({success:true,payment_status:"paid",order});
   if(order.payment_status!=="pending")return json({success:true,payment_status:order.payment_status,order});
   const api=Deno.env.get("FASTLIPA_API_KEY")||"";
   if(!api||!order.payment_transaction_id||!order.payment_reference)return json({success:false,error:"Payment verification is temporarily unavailable. Please try again shortly."},503);
   const check=await fetch("https://api.fastlipa.com/v1/transaction/status?tranid="+encodeURIComponent(order.payment_transaction_id),{headers:{Authorization:"Bearer "+api,Accept:"application/json"},signal:AbortSignal.timeout(20000)});
   const raw=await check.text();let provider:any={};try{provider=raw?JSON.parse(raw):{};}catch{}
   const confirmed=provider?.data||provider?.transaction||provider?.result||provider?.data?.transaction||{};
   const pick=(obj:any,keys:string[])=>{for(const k of keys){const v=obj?.[k];if(v!==undefined&&v!==null&&String(v).trim()!=="")return v;}return undefined;};
   const providerStatusRaw=pick(confirmed,["payment_status","paymentStatus","transaction_status","transactionStatus","status","state"])??pick(provider,["payment_status","paymentStatus","transaction_status","transactionStatus","status","state"]);
   const providerOk=provider?.status===true||provider?.success===true||["true","success","successful","ok"].includes(String(provider?.status||"").toLowerCase())||!!providerStatusRaw;
   const tranidRaw=pick(confirmed,["tranid","tranID","tran_id","transaction_id","transactionId","transactionIdNo","transaction_no","trans_id","id"])??pick(provider,["tranid","tranID","tran_id","transaction_id","transactionId"]);
   const referenceRaw=pick(confirmed,["reference","payment_reference","merchant_reference","order_reference","merchantReference","merchant_ref"])??pick(provider,["reference","payment_reference","merchant_reference","merchantReference"]);
   const amountRaw=pick(confirmed,["amount","amount_tzs","transaction_amount","transactionAmount","paid_amount","paidAmount","total_amount"])??pick(provider,["amount","amount_tzs","transaction_amount","transactionAmount"]);
   const amount=Number(String(amountRaw??"").replace(/[, TZS]/gi,"").trim());
   const providerStatus=String(providerStatusRaw??"").toUpperCase().replace(/[ .-]/g,"_");
   const statusComplete=["COMPLETED","COMPLETE","SUCCESS","SUCCESSFUL","PAID","PAYMENT_COMPLETED"].includes(providerStatus);
   const statusCancelled=["CANCELLED","CANCELED","FAILED","REJECTED","PAYMENT_FAILED"].includes(providerStatus);
   const tranidMatches=tranidRaw===undefined||String(tranidRaw)===String(order.payment_transaction_id);
   const referenceMatches=referenceRaw===undefined||String(referenceRaw)===String(order.payment_reference)||String(referenceRaw)===String(order.reference);
   const identityMatches=tranidMatches&&referenceMatches&&Number.isFinite(amount)&&amount===Number(order.total_amount_tzs);
   if(!check.ok||!providerOk||!identityMatches||(!statusComplete&&!statusCancelled)){
    console.error("hardcover status reconciliation mismatch",order.id,check.status,provider?.message||"invalid response",JSON.stringify({rootKeys:Object.keys(provider||{}),dataKeys:Object.keys(confirmed||{}),tranidPresent:tranidRaw!==undefined,referencePresent:referenceRaw!==undefined,amountPresent:amountRaw!==undefined,status:providerStatus,amountMatches:Number.isFinite(amount)&&amount===Number(order.total_amount_tzs)}));
    return json({success:false,error:"FastLipa has not yet returned a complete matching final status for this transaction. Your existing order is safe and no second payment is needed. Please retry verification."},502);
   }
   if(statusCancelled)return json({success:true,payment_status:"cancelled",order});
   if(!statusComplete)return json({success:true,payment_status:"pending",order});
   const {data:updated,error:updateError}=await admin.from("ione_hardcover_orders").update({payment_status:"paid",payment_transaction_id:order.payment_transaction_id,fulfillment_status:"paid",paid_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",order.id).eq("payment_status","pending").select("*").maybeSingle();
   if(updateError)return json({success:false,error:"FastLipa confirmed payment, but I|ONE could not update the order. Please retry verification."},500);
   const earnings=[
    {order_id:order.id,book_id:order.book_id,recipient_type:"author",recipient_id:order.author_id,gross_share_tzs:order.author_share_tzs,status:"held"},
    {order_id:order.id,book_id:order.book_id,recipient_type:"bookshop",recipient_id:order.registry_id,gross_share_tzs:order.bookshop_share_tzs,status:"held"},
    {order_id:order.id,book_id:order.book_id,recipient_type:"platform",recipient_id:null,gross_share_tzs:order.platform_share_tzs,status:"held"}
   ];
   const {error:earningsError}=await admin.from("ione_hardcover_earnings").upsert(earnings,{onConflict:"order_id,recipient_type"});
   if(earningsError)return json({success:false,error:"Payment is confirmed. Earnings recording needs a retry before fulfilment."},500);
   return json({success:true,payment_status:"paid",order:updated||{...order,payment_status:"paid",fulfillment_status:"paid"}});
  }
  if(action==="my_orders"){
   let q=admin.from("ione_hardcover_orders").select("id,reference,book_id,bookshop_id,registry_id,customer_name,customer_phone,total_amount_tzs,delivery_method,payment_status,fulfillment_status,collection_requested_at,created_at,paid_at,quantity").eq("customer_id",user.id).order("created_at",{ascending:false}).limit(30);
   if(body.order_id)q=q.eq("id",clean(body.order_id,50));
   const {data,error}=await q;if(error)return json({success:false,error:"Could not load your paid hardcover orders."},500);
   return json({success:true,orders:data||[]});
  }
  if(action==="active_drivers"){
   const cutoff=new Date(Date.now()-300000).toISOString();
   const [{data:transport,error:transportError},{data:sokoni,error:sokoniError}]=await Promise.all([
    admin.from("ione_transport_drivers").select("id,user_id,driver_name,phone_number,service_types,operating_area,availability,last_seen_at").eq("verification_status","approved").eq("availability","active").gt("last_seen_at",cutoff).overlaps("service_types",["boda","bajaji"]).order("last_seen_at",{ascending:false}).limit(100),
    admin.from("ione_sokoni_riders").select("id,user_id,rider_name,phone_number,vehicle_type,available,status,access_payment_confirmed,access_expires_at,last_seen_at").eq("status","active").eq("available",true).eq("access_payment_confirmed",true).gt("access_expires_at",new Date().toISOString()).in("vehicle_type",["boda","bajaji"]).limit(100)
   ]);
   if(transportError||sokoniError)return json({success:false,error:"Could not load approved active boda-boda and bajaj drivers."},500);
   const transportDrivers=(transport||[]).filter(d=>(d.service_types||[]).some((t:string)=>t==="boda"||t==="bajaji")).map(d=>({...d,driver_source:"transport"}));
   const sokoniDrivers=(sokoni||[]).map(r=>({id:r.id,user_id:r.user_id,driver_name:r.rider_name,phone_number:r.phone_number,service_types:[r.vehicle_type],operating_area:"I|ONE Sokoni",availability:"active",last_seen_at:r.last_seen_at,driver_source:"sokoni"}));
   const seen=new Set<string>();const drivers=[...transportDrivers,...sokoniDrivers].filter(d=>{const k=d.driver_source+":"+d.id;if(seen.has(k))return false;seen.add(k);return true;});
   return json({success:true,drivers});
  }
  const orderId=clean(body.order_id,50);
  if(!/^[0-9a-f-]{36}$/i.test(orderId))return json({success:false,error:"Invalid hardcover order."},400);
  const {data:order,error:orderError}=await admin.from("ione_hardcover_orders").select("id,reference,book_id,bookshop_id,registry_id,author_id,customer_id,customer_name,customer_phone,quantity,total_amount_tzs,author_share_tzs,payment_status,fulfillment_status,collection_requested_at").eq("id",orderId).eq("customer_id",user.id).maybeSingle();
  if(orderError||!order||order.payment_status!=="paid")return json({success:false,error:"Only your confirmed paid hardcover order can be fulfilled."},404);
  const [{data:book},{data:shop}]=await Promise.all([
   admin.from("heavens_books").select("title").eq("id",order.book_id).maybeSingle(),
   admin.from("ione_bookshop_registry").select("shop_name,phone_number").eq("id",order.registry_id).maybeSingle()
  ]);
  const {data:authorContact}=await admin.from("ione_author_access").select("known_author_name,real_name,phone").eq("user_id",order.author_id).maybeSingle();
  if(action==="collect"){
   if(order.collection_requested_at)return json({success:true,message:"The bookshop has already been notified that you are coming to collect your book."});
   const {data:updated,error}=await admin.from("ione_hardcover_orders").update({delivery_method:"collection",collection_requested_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",order.id).is("collection_requested_at",null).select("id").maybeSingle();
   if(error)return json({success:false,error:"Could not save your collection request."},500);
   if(!updated)return json({success:true,message:"Your collection request has already been sent."});
   const gate=await admin.from("ione_bookshop_sms_settings").select("enabled").eq("id",true).maybeSingle();
   const smsStatus=gate.data?.enabled===true?await sendSms(shop?.phone_number,"I|ONE BOOK COLLECTION: "+order.customer_name+" ("+order.customer_phone+") has paid for "+String(book?.title||"a hardcover book")+". The customer selected FREE BOOKSHOP COLLECTION and says: I'm coming for the book. Order "+order.reference+". Please prepare "+order.customer_name+"'s "+order.quantity+" copy/copies."):"awaiting_approval";
   await admin.from("ione_hardcover_orders").update({sms_collection_status:smsStatus}).eq("id",order.id);
   return json({success:true,sms_status:smsStatus,message:"The bookshop has been notified that you are coming to collect your book for free."});
  }
  if(action==="request_delivery"){
   const driverId=clean(body.driver_id,50),name=clean(body.customer_name,120),customerPhone=phone(body.customer_phone),region=clean(body.region,100),city=clean(body.city,100),area=clean(body.area,160),house=clean(body.house_number,80),note=clean(body.note,240);
   if(!/^[0-9a-f-]{36}$/i.test(driverId)||name.length<2||!customerPhone||!region||!city||!area||!house)return json({success:false,error:"Enter your name, valid phone number, region, city, area and house number."},400);
   const cutoff=new Date(Date.now()-300000).toISOString();
   const driverSource=clean(body.driver_source,20)==="sokoni"?"sokoni":"transport";
   let driver:any=null;
   if(driverSource==="sokoni"){
    const result=await admin.from("ione_sokoni_riders").select("id,user_id,rider_name,phone_number,vehicle_type,available,status,access_payment_confirmed,access_expires_at").eq("id",driverId).eq("status","active").eq("available",true).eq("access_payment_confirmed",true).gt("access_expires_at",new Date().toISOString()).maybeSingle();
    if(!result.error&&result.data)driver={id:result.data.id,user_id:result.data.user_id,driver_name:result.data.rider_name,phone_number:result.data.phone_number,service_types:[result.data.vehicle_type]};
   }else{
    const result=await admin.from("ione_transport_drivers").select("id,user_id,driver_name,phone_number,service_types,availability,last_seen_at,verification_status,operating_area").eq("id",driverId).eq("verification_status","approved").eq("availability","active").gt("last_seen_at",cutoff).maybeSingle();
    if(!result.error&&result.data)driver=result.data;
   }
   if(!driver||!(driver.service_types||[]).some((t:string)=>t==="boda"||t==="bajaji"))return json({success:false,error:"This driver is no longer approved and available. Refresh the driver list."},409);
   const serviceType=clean(body.service_type,20);if(!["boda","bajaji"].includes(serviceType)||!(driver.service_types||[]).includes(serviceType))return json({success:false,error:"This driver does not offer the selected vehicle type."},400);
   const {data:existing}=await admin.from("ione_hardcover_delivery_requests").select("id,status").eq("order_id",order.id).maybeSingle();
   if(existing)return json({success:false,error:"A delivery request has already been sent for this order. Contact I|ONE Care if you need to change the driver."},409);
   const {data:request,error}=await admin.from("ione_hardcover_delivery_requests").insert({order_id:order.id,customer_id:user.id,driver_id:driver.id,driver_user_id:driver.user_id,driver_source:driverSource,service_type:serviceType,customer_name:name,customer_phone:customerPhone,delivery_region:region,delivery_city:city,delivery_area:area,house_number:house,delivery_note:note}).select("id").single();
   if(error)return json({success:false,error:"Could not save the delivery request. Please try again."},500);
   const deliveryDetails=region+", "+city+", "+area+", House "+house+". Note: "+(note||"None");
   const smsStatus=await sendSms(driver.phone_number,"I|ONE BOOK DELIVERY REQUEST "+order.reference+". Customer: "+name+". Customer phone: "+customerPhone+". Pickup: "+String(shop?.shop_name||"Bookshop")+" ("+String(shop?.phone_number||"")+") . Deliver to: "+deliveryDetails+". Please contact the customer to agree the delivery price and arrange book collection. Delivery fee is negotiated and paid separately; do not collect book payment again.");
   const smsShopStatus=await sendSms(shop?.phone_number,"I|ONE BOOK DELIVERY REQUEST "+order.reference+". Your bookshop "+String(shop?.shop_name||"")+" has a paid book delivery request. Customer: "+name+" ("+customerPhone+"). Book: "+String(book?.title||"")+"; quantity: "+order.quantity+". Assigned driver: "+String(driver.driver_name||"")+" ("+String(driver.phone_number||"")+"). Destination: "+deliveryDetails+". Please prepare and release the paid book to the driver. Do not request book payment again.");
   const smsAuthorStatus=await sendSms(authorContact?.phone,"I|ONE AUTHOR NOTICE "+order.reference+". Your book "+String(book?.title||"")+" has a paid hardcover order: "+order.quantity+" copy/copies, total TZS "+Number(order.total_amount_tzs||0).toLocaleString("en-US")+". Customer: "+name+" ("+customerPhone+"). Bookshop: "+String(shop?.shop_name||"")+"; delivery requested by "+serviceType+". Author share: TZS "+Number(order.author_share_tzs||0).toLocaleString("en-US")+".");
   const smsCustomerStatus=await sendSms(customerPhone,"I|ONE DELIVERY CONFIRMED "+order.reference+". Your paid book "+String(book?.title||"")+" has been assigned to "+String(driver.driver_name||"the driver")+" ("+String(driver.phone_number||"")+"). Bookshop pickup: "+String(shop?.shop_name||"")+"; destination: "+deliveryDetails+". Contact the driver to agree the delivery fee separately. You do not need to pay for the book again.");
   await admin.from("ione_hardcover_delivery_requests").update({sms_driver_status:smsStatus,updated_at:new Date().toISOString()}).eq("id",request.id);
   await admin.from("ione_hardcover_orders").update({delivery_method:"delivery",delivery_region:region,delivery_city:city,delivery_area:area,delivery_address:house,delivery_note:note,sms_shop_status:smsShopStatus,sms_author_status:smsAuthorStatus,sms_customer_status:smsCustomerStatus,updated_at:new Date().toISOString()}).eq("id",order.id);
   return json({success:true,request_id:request.id,sms_status:{driver:smsStatus,bookshop:smsShopStatus,author:smsAuthorStatus,customer:smsCustomerStatus},driver:{driver_name:driver.driver_name,phone_number:driver.phone_number,service_type:serviceType},message:"The driver, bookshop, author and customer have each been sent a DarSMS notification where their registered number is valid."});
  }
  return json({success:false,error:"Unsupported fulfilment action."},400);
 }catch(error){console.error("ione-hardcover-fulfilment:",error instanceof Error?error.message:"unknown");return json({success:false,error:"Could not process your hardcover fulfilment request."},500);}
});