import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"https://intoione.space","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const clean=(v:unknown,n=180)=>String(v??"").trim().replace(/\s+/g," ").slice(0,n);
const phone=(v:unknown)=>{const d=String(v||"").replace(/\D/g,"");const p=d.startsWith("0")?"255"+d.slice(1):d.startsWith("255")?d:(d.startsWith("6")||d.startsWith("7"))?"255"+d:d;return /^255[67]\d{8}$/.test(p)?p:"";};
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({success:false,error:"POST required."},405);
 let reserved=false,shopId="",qty=0,orderId="";
 try{
  const url=Deno.env.get("SUPABASE_URL")||"",anon=Deno.env.get("SUPABASE_ANON_KEY")||"",service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"",api=Deno.env.get("FASTLIPA_API_KEY")?.trim()||"";
  if(!url||!anon||!service||!api)return json({success:false,error:"Hardcover checkout is not fully configured."},500);
  const authHeader=req.headers.get("Authorization")||"";
  if(!authHeader)return json({success:false,error:"Please sign in before ordering."},401);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:authHeader}},auth:{autoRefreshToken:false,persistSession:false}});
  const {data:auth,error:authError}=await userClient.auth.getUser();
  if(authError||!auth.user)return json({success:false,error:"Your session expired. Refresh I|ONE and try again."},401);
  const body=await req.json().catch(()=>({}));
  const bookId=clean(body.book_id,64),shop=clean(body.bookshop_id,64),customerName=clean(body.customer_name,120),customerPhone=phone(body.customer_phone),quantity=Number(body.quantity||1);
  const method=body.delivery_method==="delivery"?"delivery":"collection";
  const region=clean(body.delivery_region,100),city=clean(body.delivery_city,100),area=clean(body.delivery_area,160),address=clean(body.delivery_address,240),note=clean(body.delivery_note,400);
  if(!/^[0-9a-f-]{36}$/i.test(bookId)||!/^[0-9a-f-]{36}$/i.test(shop)||customerName.length<2||!customerPhone||!Number.isInteger(quantity)||quantity<1||quantity>50)return json({success:false,error:"Check the customer details, bookshop and quantity."},400);
  if(method==="delivery"&&(!region||!city||!area||!address))return json({success:false,error:"Enter the complete delivery location."},400);
  const admin=createClient(url,service,{auth:{autoRefreshToken:false,persistSession:false}});
  const [{data:book,error:be},{data:shopRow,error:se}]=await Promise.all([
   admin.from("heavens_books").select("id,title,author_id,hardcover_enabled,hardcover_price_tzs,active").eq("id",bookId).eq("active",true).eq("hardcover_enabled",true).maybeSingle(),
   admin.from("ione_bookshops").select("id,book_id,author_id,registry_id,shop_name,phone_number,region,city,address,directions,is_active,available_stock,delivery_fee_tzs,accepts_delivery").eq("id",shop).eq("book_id",bookId).eq("is_active",true).maybeSingle()
  ]);
  if(be||!book)return json({success:false,error:"Hardcover ordering is not enabled for this book."},404);
  if(se||!shopRow||String(shopRow.author_id)!==String(book.author_id)||!shopRow.registry_id)return json({success:false,error:"This bookshop is not approved for this title."},404);
  const {data:registry,error:registryError}=await admin.from("ione_bookshop_registry").select("id,shop_name,phone_number,status").eq("id",shopRow.registry_id).eq("status","approved").maybeSingle();
  if(registryError||!registry)return json({success:false,error:"This bookshop is no longer Authority-approved. Please choose another approved shop."},409);
  shopRow.shop_name=registry.shop_name||shopRow.shop_name;shopRow.phone_number=registry.phone_number||shopRow.phone_number;
  if(method==="delivery"&&!shopRow.accepts_delivery)return json({success:false,error:"This bookshop currently offers collection only."},400);
  const unit=Math.round(Number(book.hardcover_price_tzs||0));
  const deliveryFee=method==="delivery"?Math.round(Number(shopRow.delivery_fee_tzs||0)):0;
  const booksTotal=unit*quantity,total=booksTotal+deliveryFee;
  if(!Number.isSafeInteger(unit)||unit<100||!Number.isSafeInteger(total)||total<100||total>5000000)return json({success:false,error:"The hardcover price or total is outside FastLipa's supported range."},400);
  shopId=shop;qty=quantity;
  const reserve=await admin.rpc("ione_reserve_hardcover_stock",{p_bookshop_id:shop,p_quantity:quantity});
  if(reserve.error||reserve.data!==true)return json({success:false,error:"This bookshop does not have enough confirmed hardcover stock. Please choose another shop or reduce the quantity."},409);
  reserved=true;
  const reference="IONE-HC-"+crypto.randomUUID().replace(/-/g,"").toUpperCase();
  const collectionFee=Math.round(total*0.025);
  const bookCollectionFee=Math.round(booksTotal*0.025);
  const deliveryCollectionFee=collectionFee-bookCollectionFee;
  const bookNet=booksTotal-bookCollectionFee;
  const deliveryNet=deliveryFee-deliveryCollectionFee;
  const authorShare=Math.floor(bookNet*0.70);
  const shopBookShare=Math.floor(bookNet*0.25);
  const platformShare=bookNet-authorShare-shopBookShare;
  const shopShare=shopBookShare+deliveryNet;
  const {data:order,error:oe}=await admin.from("ione_hardcover_orders").insert({
   reference,book_id:bookId,bookshop_id:shop,registry_id:shopRow.registry_id,author_id:book.author_id,customer_id:auth.user.id,
   customer_name:customerName,customer_phone:customerPhone,delivery_method:method,delivery_fee_tzs:deliveryFee,delivery_net_tzs:deliveryNet,
   delivery_region:region,delivery_city:city,delivery_area:area,delivery_address:address,delivery_note:note,
   quantity,unit_price_tzs:unit,books_total_tzs:booksTotal,total_amount_tzs:total,collection_fee_tzs:collectionFee,
   distributable_tzs:bookNet+deliveryNet,author_share_tzs:authorShare,bookshop_share_tzs:shopShare,platform_share_tzs:platformShare,
   payment_provider:"FastLipa",payment_reference:reference,payment_status:"pending",fulfillment_status:"awaiting_payment"
  }).select("id").single();
  if(oe||!order)throw new Error("Could not save the hardcover order.");
  orderId=order.id;
  const webhook="https://xbemkmvvbkxknuduthsg.supabase.co/functions/v1/ione-hardcover-webhook";
  const providerResponse=await fetch("https://api.fastlipa.com/v1/transaction/create",{
   method:"POST",headers:{Authorization:"Bearer "+api,"Content-Type":"application/json",Accept:"application/json"},
   body:JSON.stringify({number:customerPhone,amount:total,reference,name:customerName,webhook_url:webhook}),
   signal:AbortSignal.timeout(25000)
  });
  const raw=await providerResponse.text();let provider:any={};try{provider=raw?JSON.parse(raw):{};}catch{provider={};}
  if(!providerResponse.ok||provider?.status!==true) {
   await admin.from("ione_hardcover_orders").update({payment_status:"failed",fulfillment_status:"cancelled",updated_at:new Date().toISOString()}).eq("id",order.id);
   await admin.rpc("ione_release_hardcover_stock",{p_bookshop_id:shop,p_quantity:quantity});reserved=false;
   return json({success:false,error:provider?.message||"FastLipa could not start this payment."},providerResponse.status>=400&&providerResponse.status<600?providerResponse.status:502);
  }
  const tranid=clean(provider?.data?.tranID||provider?.data?.tranid,120);
  if(!tranid)return json({success:false,error:"FastLipa accepted the request but did not return a transaction ID. Keep the order reference and contact I|ONE Care.",reference,order_id:order.id},502);
  await admin.from("ione_hardcover_orders").update({payment_transaction_id:tranid,updated_at:new Date().toISOString()}).eq("id",order.id);
  return json({success:true,order_id:order.id,reference,tranid,amount_tzs:total,books_total_tzs:booksTotal,delivery_fee_tzs:deliveryFee,payment_status:"pending",message:"Payment request sent to your phone. Complete it using your mobile-money PIN. The order is confirmed only after FastLipa verifies payment."});
 }catch(error){
  console.error("ione-hardcover-payment:",error instanceof Error?error.message:"unknown");
  try{
   const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
   if(orderId)await admin.from("ione_hardcover_orders").update({payment_status:"failed",fulfillment_status:"cancelled",updated_at:new Date().toISOString()}).eq("id",orderId).eq("payment_status","pending");
   if(reserved&&shopId&&qty)await admin.rpc("ione_release_hardcover_stock",{p_bookshop_id:shopId,p_quantity:qty});
  }catch{}
  return json({success:false,error:"Could not start the hardcover checkout. Please try again."},500);
 }
});