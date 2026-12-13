/* I|ONE Gift Campaign — Authority-managed campaign publishing and accepted-order entries. */
(function(){
  "use strict";
  if(window.__ioneGiftCampaignBooted)return;
  window.__ioneGiftCampaignBooted=true;
  const FN="ione-gift-campaign";
  const $=id=>document.getElementById(id);
  const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const sb=()=>typeof heavensSupabase!=="undefined"?heavensSupabase:null;
  let currentCampaign=null, publicSource="", publicLoading=false;
  function invoke(action,extra,authority){
    const client=sb();if(!client)throw new Error("I|ONE connection is not ready. Reload and try again.");
    const body=Object.assign({action},extra||{});
    if(authority)body.authority_session=sessionStorage.getItem("ioneAuthoritySession")||"";
    return client.functions.invoke(FN,{body}).then(async r=>{
      let message=r.data?.error||"";
      if(r.error){if(r.error.context&&typeof r.error.context.clone==="function"){try{const d=await r.error.context.clone().json();message=d?.error||d?.message||message;}catch(_){}}
        throw new Error(message||r.error.message||"Gift Campaign request failed.");}
      if(!r.data?.success)throw new Error(message||"Gift Campaign request failed.");
      return r.data;
    });
  }
  const style=document.createElement("style");
  style.textContent=`
  #ioneGiftAuthority{margin-top:18px;padding:18px;border:1px solid rgba(70,190,160,.35);border-radius:16px;background:linear-gradient(145deg,#102b28,#091b1c);color:#effff9}
  #ioneGiftAuthority h3{margin:4px 0 12px;color:#a7f4d6;font-size:16px}
  #ioneGiftAuthority label{display:grid;gap:6px;margin:10px 0;color:#c7e8dc;font:700 11px Arial,sans-serif}
  #ioneGiftAuthority input,#ioneGiftAuthority textarea{width:100%;box-sizing:border-box;padding:11px;border:1px solid #345b53;border-radius:9px;background:#071816;color:#fff;font:13px Arial,sans-serif}
  #ioneGiftAuthority textarea{min-height:80px;resize:vertical}
  #ioneGiftAuthority .ig-row{display:flex;flex-wrap:wrap;gap:12px}
  #ioneGiftAuthority .ig-check{display:flex;align-items:center;gap:9px;min-width:160px;cursor:pointer;user-select:none}
  #ioneGiftAuthority .ig-check input{appearance:none;-webkit-appearance:none;display:inline-grid;place-content:center;flex:0 0 22px;width:22px;height:22px;min-width:22px;margin:0;padding:0;border:2px solid #8db9a8;border-radius:5px;background:#071816;cursor:pointer;transition:background .15s,border-color .15s,box-shadow .15s}
  #ioneGiftAuthority .ig-check input::before{content:"";width:11px;height:6px;border-left:3px solid #06271d;border-bottom:3px solid #06271d;transform:rotate(-45deg) scale(0);transform-origin:center;transition:transform .12s ease}
  #ioneGiftAuthority .ig-check input:checked{background:#9ff0c8;border-color:#c5ffe1;box-shadow:0 0 0 3px rgba(126,235,184,.16)}
  #ioneGiftAuthority .ig-check input:checked::before{transform:rotate(-45deg) scale(1)}
  #ioneGiftAuthority .ig-check input:focus-visible{outline:2px solid #e7f6a7;outline-offset:3px}
  #ioneGiftAuthority .ig-check:has(input:checked){color:#e3ffef}
  #ioneGiftAuthority button{padding:10px 14px;border:1px solid #4e9c81;border-radius:9px;background:#164c3e;color:#fff;font-weight:800}
  #ioneGiftAuthority button:disabled{opacity:.5}
  #ioneGiftAuthority .ig-images{display:flex;flex-wrap:wrap;gap:8px}
  #ioneGiftAuthority .ig-image{position:relative;width:90px;height:76px}
  #ioneGiftAuthority .ig-image img{width:100%;height:100%;object-fit:cover;border-radius:8px}
  #ioneGiftAuthority .ig-image button{position:absolute;right:2px;top:2px;padding:2px 7px;background:#762d2d}
  #ioneGiftAuthority .ig-entry{padding:9px 0;border-top:1px solid #24413b;font-size:11px;line-height:1.5}
  #ioneGiftPublic{margin:0 0 16px;padding:14px;border:1px solid rgba(238,196,103,.5);border-radius:15px;background:linear-gradient(120deg,#1d332b,#241d12);color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.2)}
  #ioneGiftPublic[hidden]{display:none!important}
  #ioneSokoniOverlay.is-ride-hailing #ioneGiftPublic:not([hidden]){display:block!important}
  #ioneGiftPublic strong{display:block;color:#f5d68b;font:900 11px Arial,sans-serif;letter-spacing:1.5px}
  #ioneGiftPublic p{margin:7px 0;color:#fff;font:600 13px/1.5 Arial,sans-serif}
  #ioneGiftPublic .ig-public-images{display:block;overflow-x:auto;overflow-y:hidden;padding:7px 2px 5px;position:relative;width:100%;box-sizing:border-box;overscroll-behavior-x:contain;touch-action:pan-x;scrollbar-width:none;-webkit-overflow-scrolling:touch;cursor:grab}
  #ioneGiftPublic .ig-public-images::-webkit-scrollbar{display:none}
  #ioneGiftPublic .ig-public-images.is-dragging{cursor:grabbing;user-select:none}
  #ioneGiftPublic .ig-public-track{display:flex;align-items:center;gap:8px;width:max-content;will-change:scroll-position}
  #ioneGiftPublic .ig-public-track img{display:block;flex:0 0 auto;width:min(70vw,220px);height:115px;object-fit:cover;border-radius:10px;pointer-events:none;user-select:none;-webkit-user-drag:none}
  `;
  document.head.appendChild(style);

  function installAuthority(){
    const host=document.querySelector("#authorityPressPanel .authority-panel-inner");
    if(!host||$("ioneGiftAuthority"))return;
    const box=document.createElement("section");box.id="ioneGiftAuthority";
    box.innerHTML='<div class="authority-section-kicker">I|ONE • CUSTOMER REWARDS</div><h3>GIFT CAMPAIGN MANAGER</h3><p style="color:#b4d2c8;font-size:12px;line-height:1.5">Publish one campaign for Sokoni and Ride Hailing. Every successfully accepted order or trip during an active campaign is recorded once. Authority SMS alerts are sent to the registered I|ONE Authority number.</p><div id="igStatus" role="status" style="font-size:12px;margin:8px 0"></div><form id="igForm"><input type="hidden" id="igId"><label>Campaign title<input id="igTitle" maxlength="120" required></label><label>Promotional message<textarea id="igMessage" maxlength="500" required></textarea></label><label>Campaign images (JPG, PNG or WebP; max 5 MB each)<input id="igFiles" type="file" accept="image/jpeg,image/png,image/webp" multiple></label><div id="igImages" class="ig-images"></div><div class="ig-row"><label class="ig-check"><input id="igSokoni" type="checkbox" checked> Show in Sokoni</label><label class="ig-check"><input id="igRide" type="checkbox" checked> Show in Ride Hailing</label><label class="ig-check"><input id="igActive" type="checkbox"> Publish campaign</label></div><div class="ig-row"><label>Starts (optional)<input id="igStarts" type="datetime-local"></label><label>Ends (optional)<input id="igEnds" type="datetime-local"></label></div><button id="igSave" type="submit">SAVE CAMPAIGN</button><button id="igRefresh" type="button">REFRESH RECORDS</button></form><h3 style="margin-top:22px">RECENT GIFT ENTRIES</h3><div id="igEntries" style="max-height:420px;overflow:auto"></div>';
    host.appendChild(box);
    $("igForm").addEventListener("submit",saveCampaign);
    $("igFiles").addEventListener("change",uploadImages);
    $("igRefresh").addEventListener("click",loadAuthority);
    loadAuthority();
  }
  function showStatus(message,error){const el=$("igStatus");if(el){el.textContent=message;el.style.color=error?"#ffaaa3":"#a8f0c9";}}
  function setLocal(id,value){$(id).value=value?new Date(value).toISOString().slice(0,16):"";}
  function renderImages(urls){
    const host=$("igImages");if(!host)return;host.replaceChildren();
    (urls||[]).forEach((url,i)=>{const wrap=document.createElement("div");wrap.className="ig-image";const img=document.createElement("img");img.src=url;img.alt="Campaign image "+(i+1);const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.title="Remove image";remove.addEventListener("click",()=>{currentCampaign.image_urls=currentCampaign.image_urls.filter((_,n)=>n!==i);renderImages(currentCampaign.image_urls);});wrap.append(img,remove);host.appendChild(wrap);});
  }
  async function loadAuthority(){
    try{
      const d=await invoke("authority_get",{},true);currentCampaign=d.campaign||{image_urls:[]};
      $("igId").value=currentCampaign.id||"";$("igTitle").value=currentCampaign.title||"SAFIRI, AGIZA NA USHINDE NA I|ONE!";
      $("igMessage").value=currentCampaign.message||"Kila oda ya Sokoni au Safari inayokubaliwa inakuingiza moja kwa moja kwenye nafasi ya kushinda zawadi! Tumia I|ONE leo—agiza, safiri na uwe sehemu ya bahati nzuri!";
      $("igSokoni").checked=currentCampaign.show_sokoni!==false;$("igRide").checked=currentCampaign.show_ride_hailing!==false;
      $("igActive").checked=!!currentCampaign.is_active;setLocal("igStarts",currentCampaign.starts_at);setLocal("igEnds",currentCampaign.ends_at);
      renderImages(currentCampaign.image_urls||[]);
      const entries=$("igEntries");entries.replaceChildren();
      (d.entries||[]).forEach(e=>{const row=document.createElement("div");row.className="ig-entry";
        const when=new Date(e.created_at).toLocaleString("en-TZ");
        row.textContent=when+" • "+e.source_type.replace(/_/g," ")+" • "+e.customer_name+" • "+e.customer_phone+" • "+(e.location||"Location not supplied")+(e.destination?" → "+e.destination:"")+" • SMS: "+e.sms_status;
        entries.appendChild(row);
      });
      if(!(d.entries||[]).length)entries.textContent="No accepted orders or trips have qualified yet.";
      showStatus("Campaign records refreshed.");
    }catch(e){showStatus(e.message,true);}
  }
  async function uploadImages(){
    const files=[...($("igFiles").files||[])];if(!files.length)return;
    for(const file of files){
      if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){showStatus("Each image must be JPG, PNG or WebP and no larger than 5 MB.",true);continue;}
      try{
        showStatus("Uploading "+file.name+"…");
        const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]||"");reader.onerror=reject;reader.readAsDataURL(file);});
        const result=await invoke("authority_upload",{mime:file.type,base64},true);
        currentCampaign=currentCampaign||{image_urls:[]};currentCampaign.image_urls=currentCampaign.image_urls||[];
        if(currentCampaign.image_urls.length>=8){showStatus("Maximum 8 campaign images.",true);break;}
        currentCampaign.image_urls.push(result.image_url);renderImages(currentCampaign.image_urls);
      }catch(e){showStatus(e.message,true);}
    }
    $("igFiles").value="";
    showStatus("Image upload complete. Save the campaign to publish changes.");
  }
  async function saveCampaign(event){
    event.preventDefault();const button=$("igSave");button.disabled=true;
    try{
      const result=await invoke("authority_save",{
        id:$("igId").value||null,title:$("igTitle").value,message:$("igMessage").value,
        image_urls:currentCampaign?.image_urls||[],show_sokoni:$("igSokoni").checked,
        show_ride_hailing:$("igRide").checked,is_active:$("igActive").checked,
        starts_at:$("igStarts").value?new Date($("igStarts").value).toISOString():null,
        ends_at:$("igEnds").value?new Date($("igEnds").value).toISOString():null
      },true);
      currentCampaign=result.campaign;$("igId").value=currentCampaign.id;renderImages(currentCampaign.image_urls||[]);
      showStatus(result.message);await loadAuthority();const publicPanel=$("ioneGiftPublic");if(publicPanel)publicPanel.dataset.loaded="";refreshPublicCampaign();
    }catch(e){showStatus(e.message,true);}finally{button.disabled=false;}
  }
  function ensurePublicPanel(){
    const overlay=$("ioneSokoniOverlay");if(!overlay)return null;
    const shell=overlay.querySelector(".is-shell");if(!shell)return null;
    let panel=$("ioneGiftPublic");
    if(!panel){panel=document.createElement("section");panel.id="ioneGiftPublic";panel.hidden=true;
      const top=shell.querySelector(".is-top");if(top)top.insertAdjacentElement("afterend",panel);else shell.prepend(panel);}
    return panel;
  }
  async function refreshPublicCampaign(){
    const overlay=$("ioneSokoniOverlay"),panel=ensurePublicPanel();
    if(!overlay||!panel||overlay.style.display==="none"||!overlay.style.display)return;
    const source=overlay.classList.contains("is-ride-hailing")?"ride_hailing":"sokoni";
    if(publicLoading||source===publicSource&&panel.dataset.loaded==="1")return;
    panel.dataset.source=source;
    publicLoading=true;publicSource=source;
    try{
      const d=await invoke("public_campaign",{source});
      const c=d.campaign;panel.replaceChildren();
      if(!c){panel.hidden=true;panel.dataset.loaded="1";return;}
      // Reveal the panel before measuring the viewport or starting the animation.
      // Starting requestAnimationFrame while hidden causes the first frame to exit.
      panel.hidden=false;panel.dataset.loaded="1";
      const title=document.createElement("strong");title.textContent="SAFIRI, AGIZA NA USHINDE NA I|ONE!";
      const message=document.createElement("p");message.textContent="Kila oda ya Sokoni au Safari inayokubaliwa inakuingiza moja kwa moja kwenye nafasi ya kushinda zawadi! Tumia I|ONE leo—agiza, safiri na uwe sehemu ya bahati nzuri!";
      panel.append(title,message);
      const urls=(c.image_urls||[]).filter(Boolean);
      if(urls.length){
        const images=document.createElement("div");images.className="ig-public-images";images.setAttribute("aria-label","Campaign images. Swipe or drag to browse.");
        const track=document.createElement("div");track.className="ig-public-track";
        // Build two identical cycles. If one cycle is narrower than the viewport,
        // add matching pairs until the reset point is always reachable.
        const appendSet=()=>urls.forEach((url,index)=>{const img=document.createElement("img");img.src=url;img.alt="I|ONE campaign image "+(index+1);img.loading=index<2?"eager":"lazy";img.draggable=false;track.appendChild(img);});
        appendSet();appendSet();images.appendChild(track);panel.appendChild(images);
        let guard=0;
        while(track.scrollWidth/2<images.clientWidth+8&&guard++<12){appendSet();appendSet();}
        let frame=0,last=0,resumeTimer=0,paused=false,drag=null;
        const reduceMotion=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const speed=urls.length===1?88:Math.max(88,urls.length*12);
        const pause=()=>{paused=true;clearTimeout(resumeTimer);resumeTimer=setTimeout(()=>{paused=false;last=0;},4200);};
        // Pause only for real user input. Programmatic scroll events from the
        // animation itself must never pause the carousel or prevent its loop.
        images.tabIndex=0;
        images.addEventListener("pointerdown",e=>{
          pause();
          if(e.pointerType==="mouse"){
            drag={x:e.clientX,left:images.scrollLeft};
            images.classList.add("is-dragging");
            try{images.setPointerCapture(e.pointerId);}catch(_){}
          }
        });
        images.addEventListener("pointermove",e=>{
          if(drag){images.scrollLeft=drag.left-(e.clientX-drag.x);pause();}
        });
        images.addEventListener("touchstart",pause,{passive:true});
        images.addEventListener("touchmove",pause,{passive:true});
        images.addEventListener("wheel",pause,{passive:true});
        images.addEventListener("keydown",e=>{
          if(["ArrowLeft","ArrowRight","Home","End","PageUp","PageDown"," "].includes(e.key))pause();
        });
        const endDrag=()=>{drag=null;images.classList.remove("is-dragging");pause();};
        images.addEventListener("pointerup",endDrag);images.addEventListener("pointercancel",endDrag);images.addEventListener("lostpointercapture",endDrag);
        const tick=now=>{
          frame=0;
          if(!images.isConnected||document.hidden||panel.hidden)return;
          const half=track.scrollWidth/2;
          if(!paused&&!reduceMotion&&half>0){
            if(last){
              images.scrollLeft+=((now-last)/1000)*speed;
              if(images.scrollLeft>=half)images.scrollLeft=images.scrollLeft%half;
            }
            last=now;
          }else last=0;
          frame=requestAnimationFrame(tick);
        };
        const start=()=>{if(!frame&&!document.hidden&&!panel.hidden)frame=requestAnimationFrame(tick);};
        const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=0;};
        document.addEventListener("visibilitychange",()=>document.hidden?stop():start());
        start();
      }
    }catch(e){console.warn("Gift campaign display unavailable:",e.message);}
    finally{publicLoading=false;const activeOverlay=$("ioneSokoniOverlay");if(activeOverlay&&activeOverlay.style.display!=="none"){const activeSource=activeOverlay.classList.contains("is-ride-hailing")?"ride_hailing":"sokoni";if(activeSource!==publicSource)setTimeout(refreshPublicCampaign,0);}}
  }
  function watch(){
    const overlay=$("ioneSokoniOverlay");
    if(overlay){const observer=new MutationObserver(()=>{if(overlay.style.display!=="none"){const p=$("ioneGiftPublic");if(p){p.dataset.loaded="";p.dataset.source=overlay.classList.contains("is-ride-hailing")?"ride_hailing":"sokoni";}refreshPublicCampaign();}});
      observer.observe(overlay,{attributes:true,attributeFilter:["style","class"]});
      document.addEventListener("click",()=>setTimeout(refreshPublicCampaign,100),true);
    }
    const authorityObserver=new MutationObserver(installAuthority);
    authorityObserver.observe(document.body,{childList:true,subtree:true});
    installAuthority();
    setInterval(()=>{const p=$("ioneGiftPublic");if(p&&p.dataset.loaded==="1"&&p.hidden===false)return;refreshPublicCampaign();},5000);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",watch,{once:true});else watch();
})();