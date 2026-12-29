import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-ione-authority-session",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sendUpdatePush(url:string,key:string,event:string,data:any){
  const map:any={
    banners:{title:"I|ONE • NEW BANNER",body:Array.isArray(data?.banners)?data.banners.join(" • "):String(data?.banners||""),url:"./?ionePushDestination=home",tag:"ione-banner-announcement"},
    word_of_day:{title:"I|ONE • WORD OF THE DAY",body:String(data?.word_of_day||""),url:"./?ionePushDestination=home",tag:"ione-word-of-day"},
    top_trending:{title:"I|ONE • TOP TRENDING",body:String(data?.top_trending||""),url:"./?ionePushDestination=market",tag:"ione-top-trending"},
    new_books:{title:"I|ONE • NEW BOOKS",body:String(data?.new_books||""),url:"./?ionePushDestination=books",tag:"ione-new-books"},
    ione_update:{title:"I|ONE • I|ONE UPDATE",body:String(data?.ione_update||""),url:"./",tag:"ione-update"},
    important_notice:{title:"I|ONE • IMPORTANT NOTICE",body:String(data?.important_notice||""),url:"./",tag:"ione-important-notice"}
  };
  const p=map[event]; if(!p||!p.body.trim()) return null;
  try{
    const r=await fetch((url.replace(/\/$/,""))+"/functions/v1/ione-push",{
      method:"POST",
      headers:{"Content-Type":"application/json","apikey":key,"Authorization":"Bearer "+key},
      body:JSON.stringify({action:"service_send",title:p.title,body:p.body.slice(0,240),url:p.url,tag:p.tag})
    });
    return await r.json().catch(()=>({}));
  }catch(e){console.error("I|ONE update push failed",event,e);return {success:false,error:e instanceof Error?e.message:String(e)};}
}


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
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const authorityPassword = Deno.env.get("IONE_AUTHORITY_PASSWORD");
    if (!url || !key || !authorityPassword) return json({ success:false, error:"Server configuration is missing." },500);

    const admin = createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
    let body: Record<string,unknown> = {};
    try { body = await req.json(); } catch { body = {}; }
    const action = String(body?.action || "get").trim().toLowerCase();

    if (action === "get") {
      const { data,error } = await admin.from("ione_app_banners")
        .select("id,banners,word_of_day,word_of_day_style,top_trending,new_books,ione_update,important_notice,feature_slides,hospitality_slides,feature_tiles,register_visible,updated_at,register_items")
        .eq("id",1).maybeSingle();
      if(error) return json({success:false,error:"Could not load I|ONE communication data."},500);
      const banners=Array.isArray(data?.banners)?data.banners.map((x:unknown)=>String(x||"").trim()).filter(Boolean):[];
      const word_of_day=String(data?.word_of_day||"").trim();
      const allowedStyles=["modern","zigzag","street","elegant","handwritten","classic","luxury","futuristic","tech","impact","retro","marker","arcade","royal","signature","typewriter"];
      const word_of_day_style=allowedStyles.includes(String(data?.word_of_day_style||""))?String(data?.word_of_day_style):"modern";
      const top_trending=String(data?.top_trending||"").trim();
      const new_books=String(data?.new_books||"").trim();
      const ione_update=String(data?.ione_update||"").trim();
      const important_notice=String(data?.important_notice||"").trim();
      const feature_slides=(Array.isArray(data?.feature_slides)?data.feature_slides:[]).map((item:any)=>({
        id:String(item.id||item.path||""),
        path:String(item.path||""),
        caption:String(item.caption||"").slice(0,48),
        url:admin.storage.from("ione-feature-showcase").getPublicUrl(String(item.path||"")).data.publicUrl
      })).filter((item:any)=>item.path&&item.caption);
      const hospitality_slides=(Array.isArray(data?.hospitality_slides)?data.hospitality_slides:[]).map((item:any)=>({
        id:String(item.id||item.path||""),
        path:String(item.path||""),
        brand_name:String(item.brand_name||"").trim().slice(0,70),
        headline:String(item.headline||"").trim().slice(0,90),
        message:String(item.message||"").trim().slice(0,160),
        url:admin.storage.from("ione-hospitality-showcase").getPublicUrl(String(item.path||"")).data.publicUrl
      })).filter((item:any)=>item.path&&item.brand_name&&item.headline&&item.message);
      return json({success:true,banners,word_of_day,word_of_day_style,top_trending,new_books,ione_update,important_notice,feature_slides,hospitality_slides,feature_tiles:Array.isArray(data?.feature_tiles)?data.feature_tiles.filter((id:unknown)=>typeof id==="string").slice(0,30):[],register_visible:data?.register_visible!==false,register_items:Array.isArray(data?.register_items)?data.register_items:[]});
    }

    if(action==="register_visibility"){
      if(!(await validAuthoritySession(admin,body?.authority_session || req.headers.get("x-ione-authority-session")))) return json({success:false,error:"Authority Press session expired. Unlock again."},401);
      if(typeof body?.visible!=="boolean")return json({success:false,error:"Choose Hide or Unhide REGISTER."},400);
      const {error}=await admin.from("ione_app_banners").upsert({id:1,register_visible:body.visible,updated_at:new Date().toISOString()},{onConflict:"id"});
      if(error)return json({success:false,error:"Could not save homepage REGISTER visibility."},500);
      return json({success:true,register_visible:body.visible});
    }

    if(action==="register_items_save"){
      if(!(await validAuthoritySession(admin,body?.authority_session || req.headers.get("x-ione-authority-session")))) return json({success:false,error:"Authority Press session expired. Unlock again."},401);
      const allowed=new Set(["author-registration","expert","sokoni-vendor","sokoni-rider","mama-food","mini-market","transport","bookshops","printers"]);
      const incoming=Array.isArray(body?.items)?body.items:[];
      if(incoming.length>allowed.size)return json({success:false,error:"Too many registration categories were selected."},400);
      const items:string[]=[];const seen=new Set<string>();
      for(const raw of incoming){
        const id=String(raw||"").trim();
        if(!allowed.has(id))return json({success:false,error:"An unknown registration category was selected."},400);
        if(seen.has(id))return json({success:false,error:"A registration category was selected twice."},400);
        seen.add(id);items.push(id);
      }
      const {error}=await admin.from("ione_app_banners").upsert({id:1,register_items:items,updated_at:new Date().toISOString()},{onConflict:"id"});
      if(error)return json({success:false,error:"Could not save the Registration Centre categories."},500);
      return json({success:true,register_items:items});
    }

    if(action==="feature_tiles_save"){
      if(!(await validAuthoritySession(admin,body?.authority_session || req.headers.get("x-ione-authority-session")))) return json({success:false,error:"Authority Press session expired. Unlock again."},401);
      const allowed=new Set(["openSokoni","openRideHailing","openBusBooking","openIoneOpportunities","openIoneSmartAds","openHealth","openIoneExpert","openAfrilink","openIoneGift","openTranscript","openIoneLiveClass"]);
      const incoming=Array.isArray(body?.tiles)?body.tiles:[];
      if(incoming.length>allowed.size)return json({success:false,error:"Too many homepage services were selected."},400);
      const tiles:string[]=[];const seen=new Set<string>();
      for(const raw of incoming){
        const id=String(raw||"").trim();
        if(!allowed.has(id))return json({success:false,error:"An unknown I|ONE service was selected. Refresh Authority and try again."},400);
        if(seen.has(id))return json({success:false,error:"A service was selected more than once."},400);
        seen.add(id);tiles.push(id);
      }
      const {error}=await admin.from("ione_app_banners").upsert({id:1,feature_tiles:tiles,updated_at:new Date().toISOString()},{onConflict:"id"});
      if(error)return json({success:false,error:"Could not save homepage service publication."},500);
      return json({success:true,feature_tiles:tiles});
    }

    if(action==="feature_slides_save"){
      if(!(await validAuthoritySession(admin,body?.authority_session || req.headers.get("x-ione-authority-session")))) return json({success:false,error:"Authority Press session expired. Unlock again."},401);
      const incoming=Array.isArray(body?.slides)?body.slides:[];
      if(incoming.length>10)return json({success:false,error:"A maximum of 10 feature images is allowed."},400);
      const {data:current,error:readError}=await admin.from("ione_app_banners").select("feature_slides").eq("id",1).maybeSingle();
      if(readError)return json({success:false,error:"Could not read the current showcase."},500);
      const previous=Array.isArray(current?.feature_slides)?current.feature_slides:[];
      const allowedPaths=new Set(previous.map((x:any)=>String(x.path||"")));
      const saved:any[]=[];const uploaded:string[]=[];
      try{
        for(const raw of incoming){
          const caption=String(raw?.caption||"").trim().slice(0,48);
          if(!caption)throw new Error("Every feature image needs a short caption.");
          if(raw?.data_base64){
            if(String(raw.content_type||"")!=="image/jpeg")throw new Error("Feature images must be JPEG files.");
            const encoded=String(raw.data_base64);
            if(encoded.length>2450000)throw new Error("An image is too large. Please compress it and try again.");
            const binary=atob(encoded);const bytes=new Uint8Array(binary.length);
            for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
            if(bytes.length>1800000)throw new Error("An image is too large. Please choose a smaller image.");
            const path="home/"+crypto.randomUUID()+".jpg";
            const up=await admin.storage.from("ione-feature-showcase").upload(path,bytes,{contentType:"image/jpeg",cacheControl:"31536000",upsert:false});
            if(up.error)throw new Error("Could not upload a feature image.");
            uploaded.push(path);saved.push({id:crypto.randomUUID(),path,caption});
          }else{
            const path=String(raw?.path||"");
            if(!allowedPaths.has(path))throw new Error("A saved image is no longer available. Refresh the page and try again.");
            saved.push({id:String(raw.id||path),path,caption});
          }
        }
      }catch(error){
        if(uploaded.length)await admin.storage.from("ione-feature-showcase").remove(uploaded);
        throw error;
      }
      const {error:saveError}=await admin.from("ione_app_banners").upsert({id:1,feature_slides:saved,updated_at:new Date().toISOString()},{onConflict:"id"});
      if(saveError){
        if(uploaded.length)await admin.storage.from("ione-feature-showcase").remove(uploaded);
        return json({success:false,error:"Could not publish homepage feature images."},500);
      }
      const keep=new Set(saved.map((x:any)=>x.path));
      const removed=previous.map((x:any)=>String(x.path||"")).filter((path:string)=>path&&!keep.has(path));
      if(removed.length)await admin.storage.from("ione-feature-showcase").remove(removed);
      const feature_slides=saved.map((item:any)=>({...item,url:admin.storage.from("ione-feature-showcase").getPublicUrl(item.path).data.publicUrl}));
      return json({success:true,feature_slides});
    }

    if(action==="hospitality_slides_save"){
      if(!(await validAuthoritySession(admin,body?.authority_session || req.headers.get("x-ione-authority-session")))) return json({success:false,error:"Authority Press session expired. Unlock again."},401);
      const incoming=Array.isArray(body?.slides)?body.slides:[];
      if(incoming.length>10)return json({success:false,error:"A maximum of 10 hospitality images is allowed."},400);
      const {data:current,error:readError}=await admin.from("ione_app_banners").select("hospitality_slides").eq("id",1).maybeSingle();
      if(readError)return json({success:false,error:"Could not read the current hospitality showcase."},500);
      const previous=Array.isArray(current?.hospitality_slides)?current.hospitality_slides:[];
      const allowedPaths=new Set(previous.map((x:any)=>String(x.path||"")));
      const saved:any[]=[];const uploaded:string[]=[];
      try{
        for(const raw of incoming){
          const brand_name=String(raw?.brand_name||"").trim().slice(0,70);
          const headline=String(raw?.headline||"").trim().slice(0,90);
          const message=String(raw?.message||"").trim().slice(0,160);
          if(!brand_name||!headline||!message)throw new Error("Every hospitality image needs a brand name, headline and message.");
          if(raw?.data_base64){
            if(String(raw.content_type||"")!=="image/jpeg")throw new Error("Hospitality images must be JPEG files.");
            const encoded=String(raw.data_base64);
            if(encoded.length>2450000)throw new Error("An image is too large. Please compress it and try again.");
            const binary=atob(encoded);const bytes=new Uint8Array(binary.length);
            for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
            if(bytes.length>1800000)throw new Error("An image is too large. Please choose a smaller image.");
            const path="hospitality/"+crypto.randomUUID()+".jpg";
            const up=await admin.storage.from("ione-hospitality-showcase").upload(path,bytes,{contentType:"image/jpeg",cacheControl:"31536000",upsert:false});
            if(up.error)throw new Error("Could not upload a hospitality image.");
            uploaded.push(path);saved.push({id:crypto.randomUUID(),path,brand_name,headline,message});
          }else{
            const path=String(raw?.path||"");
            if(!allowedPaths.has(path))throw new Error("A saved hospitality image is no longer available. Refresh the page and try again.");
            saved.push({id:String(raw.id||path),path,brand_name,headline,message});
          }
        }
      }catch(error){
        if(uploaded.length)await admin.storage.from("ione-hospitality-showcase").remove(uploaded);
        throw error;
      }
      const {error:saveError}=await admin.from("ione_app_banners").upsert({id:1,hospitality_slides:saved,updated_at:new Date().toISOString()},{onConflict:"id"});
      if(saveError){
        if(uploaded.length)await admin.storage.from("ione-hospitality-showcase").remove(uploaded);
        return json({success:false,error:"Could not publish hospitality showcase images."},500);
      }
      const keep=new Set(saved.map((x:any)=>x.path));
      const removed=previous.map((x:any)=>String(x.path||"")).filter((path:string)=>path&&!keep.has(path));
      if(removed.length)await admin.storage.from("ione-hospitality-showcase").remove(removed);
      const hospitality_slides=saved.map((item:any)=>({...item,url:admin.storage.from("ione-hospitality-showcase").getPublicUrl(item.path).data.publicUrl}));
      return json({success:true,hospitality_slides});
    }

    if(action==="update"){
      const password=String(body?.password||"");
      if(!(await validAuthoritySession(admin,body?.authority_session || req.headers.get("x-ione-authority-session")))) return json({success:false,error:"Authority Press session expired. Unlock again."},401);
      const raw=Array.isArray(body?.banners)?body.banners:[];
      const banners=raw.map((x:unknown)=>String(x??"").trim()).filter(Boolean).slice(0,10);
      if(!banners.length)return json({success:false,error:"Add at least one banner before saving."},400);
      if(banners.some((x:string)=>x.length>240))return json({success:false,error:"Each banner must be 240 characters or fewer."},400);
      const word_of_day=String(body?.word_of_day||"").trim();
      if(word_of_day.length>300)return json({success:false,error:"Word of the Day must be 300 characters or fewer."},400);
      const allowedStyles=["modern","zigzag","street","elegant","handwritten","classic","luxury","futuristic","tech","impact","retro","marker","arcade","royal","signature","typewriter"];
      const requestedStyle=String(body?.word_of_day_style||"modern").trim().toLowerCase();
      const word_of_day_style=allowedStyles.includes(requestedStyle)?requestedStyle:"modern";
      const top_trending=String(body?.top_trending||"").trim();
      if(top_trending.length>600)return json({success:false,error:"Top Trending must be 600 characters or fewer."},400);
      const new_books=String(body?.new_books||"").trim();
      if(new_books.length>1200)return json({success:false,error:"New Books must be 1200 characters or fewer."},400);
      const ione_update=String(body?.ione_update||"").trim();
      if(ione_update.length>600)return json({success:false,error:"I|ONE Update must be 600 characters or fewer."},400);
      const important_notice=String(body?.important_notice||"").trim();
      if(important_notice.length>600)return json({success:false,error:"Important Notice must be 600 characters or fewer."},400);

      const {data:previous,error:previousError}=await admin.from("ione_app_banners")
        .select("banners,word_of_day,top_trending,new_books,ione_update,important_notice").eq("id",1).maybeSingle();
      if(previousError)return json({success:false,error:"Could not read current I|ONE communication data."},500);
      const {error}=await admin.from("ione_app_banners").upsert({
        id:1,banners,word_of_day,word_of_day_style,top_trending,new_books,ione_update,important_notice,updated_at:new Date().toISOString()
      },{onConflict:"id"});
      if(error)return json({success:false,error:"Could not save I|ONE communication data."},500);
      const requestedEvents=Array.isArray(body?.notify_events)?body.notify_events.map((x:unknown)=>String(x||"").trim()).filter(Boolean):[];
      const validEvents=["banners","word_of_day","top_trending","new_books","ione_update","important_notice"];
      const explicitEvents=requestedEvents.filter((x:string)=>validEvents.includes(x));
      const previousRecord=(previous||{}) as Record<string,unknown>;
      const same=(a:any,b:any)=>JSON.stringify(a??null)===JSON.stringify(b??null);
      const events=explicitEvents.length?explicitEvents:validEvents.filter((event:string)=>{
        if(event==="banners") return !same(previous?.banners,banners);
        return !same(previousRecord[event], event==="word_of_day"?word_of_day:event==="top_trending"?top_trending:event==="new_books"?new_books:event==="ione_update"?ione_update:important_notice);
      });
      const pushResults:any[]=[];
      for(const event of events){
        pushResults.push({event,result:await sendUpdatePush(url,key,event,{banners,word_of_day,top_trending,new_books,ione_update,important_notice})});
      }
      return json({success:true,banners,word_of_day,word_of_day_style,top_trending,new_books,ione_update,important_notice,push:pushResults});
    }
    return json({success:false,error:"Unknown action."},400);
  }catch(e){return json({success:false,error:e instanceof Error?e.message:"Unexpected server error."},500);}
});