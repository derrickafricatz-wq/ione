/* I|ONE homepage service tiles + Authority publication controls. */
(function(){
  "use strict";
  if(window.__ioneFeatureShowcaseBooted)return;
  window.__ioneFeatureShowcaseBooted=true;
  const FN="ione-app-banners";
  const $=id=>document.getElementById(id);
  const FEATURES=[
    {id:"openTranscript",title:"AUTHOR STUDIO",subtitle:"WRITE • PUBLISH • GROW",icon:"✦",tone:"gold"},
    {id:"openIoneLiveClass",title:"I|ONE LIVE CLASS",subtitle:"LEARN • TEACH • CONNECT",icon:"▶",tone:"green"},
    {id:"openSokoni",title:"I|ONE SOKONI",subtitle:"SOKO LA KARIBU",icon:"S",tone:"market"},
    {id:"openBusBooking",title:"i1 TRANSPORT",subtitle:"TAXI • SHUTTLE • BAJAJI",icon:"🚕",tone:"orange"},
    {id:"openIoneOpportunities",title:"I|ONE OPPORTUNITIES",subtitle:"JOBS • SCHOLARSHIPS • TRAINING",icon:"✧",tone:"purple"},
    {id:"openIoneSmartAds",title:"i1 SMART ADS",subtitle:"PROMOTE YOUR BUSINESS",icon:"◈",tone:"blue"},
    {id:"openHealth",title:"DOCUMENTARIES",subtitle:"FILMS • STORIES • KNOWLEDGE",icon:"▣",tone:"red"},
    {id:"openIoneExpert",title:"I|ONE EXPERT",subtitle:"ASK • ANSWER • SHARE",icon:"EX",tone:"teal"},
    {id:"openAfrilink",title:"HOME OF MARKETING",subtitle:"LIVE BUSINESS SPACE",icon:"I|M",tone:"gold"},
    {id:"openIoneGift",title:"GIFT",subtitle:"INVITE A BRAND • EARN",icon:"◇",tone:"pink"},
    {id:"openIoneSupport",title:"I1 SUPPORT",subtitle:"CHAT WITH I|ONE SUPPORT",icon:"✉",tone:"slate"}
  ];
  let published=[];
  let editorOrder=[];
  let frame=0,lastFrame=0,resumeTimer=0,paused=false,lastAutoAt=0;
  const reducedMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches||false;

  function availableFeatures(){
    return FEATURES.filter(item=>$(item.id));
  }
  function makeTile(item){
    const button=document.createElement("button");
    button.type="button";
    button.className="ione-feature-tile ione-feature-tone-"+item.tone;
    button.dataset.featureId=item.id;
    button.setAttribute("aria-label","Open "+item.title);
    const icon=document.createElement("span");icon.className="ione-feature-tile-icon";icon.setAttribute("aria-hidden","true");icon.textContent=item.icon;
    const title=document.createElement("strong");title.textContent=item.title;
    const subtitle=document.createElement("small");subtitle.textContent=item.subtitle;
    button.append(icon,title,subtitle);
    button.addEventListener("click",()=>{
      const target=$(item.id);
      if(target){target.click();return;}
      const message="This I|ONE service is temporarily unavailable. Please try again shortly.";
      if(typeof window.showToast==="function")window.showToast(message);
      else console.warn(message);
    });
    return button;
  }
  function render(){
    const section=$("ioneFeatureShowcase"),track=$("ioneFeatureShowcaseTrack"),viewport=section?.querySelector(".ione-feature-showcase-viewport");
    if(!section||!track||!viewport)return;
    const items=published.map(id=>FEATURES.find(x=>x.id===id)).filter(Boolean);
    if(!items.length){section.hidden=true;track.replaceChildren();return;}
    section.hidden=false;
    track.replaceChildren();
    items.forEach(item=>track.appendChild(makeTile(item)));
    items.forEach(item=>{const clone=makeTile(item);clone.setAttribute("aria-hidden","true");clone.tabIndex=-1;track.appendChild(clone);});
    viewport.scrollLeft=0;
    lastFrame=0;
  }
  async function loadPublished(){
    try{
      const r=await heavensSupabase.functions.invoke(FN,{body:{action:"get"}});
      if(r.error||!r.data?.success)throw r.error||new Error(r.data?.error||"Could not load homepage services.");
      published=Array.isArray(r.data.feature_tiles)?r.data.feature_tiles.filter(id=>FEATURES.some(x=>x.id===id)):[];
      render();
      return published;
    }catch(e){console.warn("I|ONE homepage services:",e);return published;}
  }
  function status(message,error){
    const el=$("ioneFeatureShowcaseAdminStatus");
    if(el){el.textContent=message;el.style.color=error?"#ffaaaa":"#b9e9ce";}
  }
  function renderEditor(){
    const list=$("ioneFeatureShowcaseAdminList");if(!list)return;
    list.replaceChildren();
    const ordered=[...editorOrder,...FEATURES.map(x=>x.id).filter(id=>!editorOrder.includes(id))];
    ordered.forEach(id=>{
      const item=FEATURES.find(x=>x.id===id);if(!item)return;
      const selected=editorOrder.includes(id),position=editorOrder.indexOf(id);
      const row=document.createElement("div");
      row.style.cssText="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px;border:1px solid rgba(0,255,255,.18);border-radius:12px;background:rgba(0,0,0,.2)";
      const label=document.createElement("label");label.style.cssText="display:flex;align-items:center;gap:10px;min-width:0;cursor:pointer";
      const check=document.createElement("input");check.type="checkbox";check.checked=selected;check.setAttribute("aria-label","Publish "+item.title);check.style.cssText="width:19px;height:19px;flex:0 0 19px;accent-color:#58d7a3";
      check.addEventListener("change",()=>{
        if(check.checked){if(!editorOrder.includes(id))editorOrder.push(id);}
        else editorOrder=editorOrder.filter(x=>x!==id);
        renderEditor();
      });
      const copy=document.createElement("span");copy.style.cssText="display:grid;gap:4px;min-width:0";
      const title=document.createElement("strong");title.textContent=item.title;title.style.cssText="font-size:12px;overflow-wrap:anywhere";
      const sub=document.createElement("small");sub.textContent=item.subtitle;sub.style.cssText="font-size:9px;color:#a7c5bf";
      copy.append(title,sub);label.append(check,copy);
      const actions=document.createElement("div");actions.style.cssText="display:flex;gap:5px;align-items:center";
      if(selected){
        const order=document.createElement("small");order.textContent=String(position+1);order.style.cssText="color:#9debd2;font-weight:900;min-width:14px;text-align:center";
        actions.appendChild(order);
        [["↑",position===0?-1:position-1,"up"],["↓",position===editorOrder.length-1?-1:position+1,"down"]].forEach(([txt,target,action])=>{
          const b=document.createElement("button");b.type="button";b.textContent=txt;b.disabled=target===-1;b.style.cssText="border:1px solid #426d5c;border-radius:8px;padding:6px 9px;background:#102b22;color:#eafff3;font-weight:900";
          b.addEventListener("click",()=>{const next=[...editorOrder];const current=next.indexOf(id);if(current<0||target<0)return;next.splice(current,1);next.splice(target,0,id);editorOrder=next;renderEditor();});
          actions.appendChild(b);
        });
      }
      row.append(label,actions);list.appendChild(row);
    });
  }
  function installEditor(){
    const banners=$("authoritySaveBanners");if(!banners||$("ioneFeatureShowcaseAdmin"))return;
    const host=banners.closest(".authority-panel-section");if(!host)return;
    const box=document.createElement("section");box.id="ioneFeatureShowcaseAdmin";box.className="authority-panel-section";
    box.innerHTML='<div class="authority-section-kicker">I|ONE HOME EXPERIENCE</div><h3>HOMEPAGE I|ONE SERVICES</h3><p class="authority-section-note">Choose the services to publish in the moving homepage showcase. Every service remains inside I|ONE even when it is not published here. Use the arrows to arrange the display order.</p><div id="ioneFeatureShowcaseAdminList" style="display:grid;gap:8px;margin-top:12px"></div><div id="ioneFeatureShowcaseAdminStatus" class="authority-save-status">Loading available services…</div><button type="button" id="ioneFeatureShowcaseSave" class="authority-save-button">PUBLISH HOMEPAGE SERVICES</button>';
    host.parentNode.insertBefore(box,host.nextSibling);
    $("ioneFeatureShowcaseSave").addEventListener("click",saveEditor);
    refreshEditor();
  }
  async function refreshEditor(){
    await loadPublished();
    editorOrder=[...published];
    renderEditor();
    status("Ready • "+FEATURES.length+" available services • "+editorOrder.length+" published");
  }
  async function saveEditor(){
    const btn=$("ioneFeatureShowcaseSave");if(!btn)return;
    btn.disabled=true;status("Saving homepage service selection…");
    try{
      const r=await heavensSupabase.functions.invoke(FN,{body:{action:"feature_tiles_save",tiles:editorOrder}});
      if(r.error||!r.data?.success)throw r.error||new Error(r.data?.error||"Could not publish homepage services.");
      published=Array.isArray(r.data.feature_tiles)?r.data.feature_tiles:[];
      editorOrder=[...published];render();renderEditor();
      status("PUBLISHED • "+published.length+" service button(s) now appear on the homepage.");
    }catch(e){status(e.message||"Could not publish homepage services.",true);}
    finally{btn.disabled=false;}
  }
  function pause(){
    paused=true;clearTimeout(resumeTimer);
  }
  function resumeSoon(){
    pause();resumeTimer=setTimeout(()=>{paused=false;lastFrame=0;},2200);
  }
  function animate(now){
    if(!lastFrame)lastFrame=now;
    const delta=Math.min(50,now-lastFrame);lastFrame=now;
    const viewport=$("ioneFeatureShowcase")?.querySelector(".ione-feature-showcase-viewport");
    const track=$("ioneFeatureShowcaseTrack");
    if(!reducedMotion&&!paused&&viewport&&track&&!$("ioneFeatureShowcase").hidden){
      const half=track.scrollWidth/2;
      if(half>0){
        lastAutoAt=now;
        let next=viewport.scrollLeft+(delta/1000)*22;
        if(next>=half)next-=half;
        viewport.scrollLeft=next;
      }
    }
    frame=requestAnimationFrame(animate);
  }
  function bindInteraction(){
    const section=$("ioneFeatureShowcase");const viewport=section?.querySelector(".ione-feature-showcase-viewport");
    if(!viewport||viewport.dataset.interactionBound)return;
    viewport.dataset.interactionBound="1";
    viewport.addEventListener("pointerdown",pause,{passive:true});
    viewport.addEventListener("pointerup",resumeSoon,{passive:true});
    viewport.addEventListener("pointercancel",resumeSoon,{passive:true});
    viewport.addEventListener("wheel",resumeSoon,{passive:true});
    viewport.addEventListener("mouseenter",pause);
    viewport.addEventListener("mouseleave",resumeSoon);
    viewport.addEventListener("focusin",pause);
    viewport.addEventListener("focusout",resumeSoon);
  }
  function bindAuthority(){
    const panel=$("authorityPressPanel");if(!panel)return;
    const observer=new MutationObserver(()=>{if(panel.getAttribute("aria-hidden")==="false"||panel.style.display!=="none")installEditor();});
    observer.observe(panel,{attributes:true,attributeFilter:["aria-hidden","style","class"]});
    if(panel.getAttribute("aria-hidden")==="false")installEditor();
    $("authorityPasswordUnlock")?.addEventListener("click",()=>setTimeout(()=>{if(panel.getAttribute("aria-hidden")==="false")installEditor();},400));
  }
  function boot(){
    loadPublished();bindInteraction();bindAuthority();
    const panel=$("authorityPressPanel");if(panel?.getAttribute("aria-hidden")==="false")installEditor();
    if(!frame)frame=requestAnimationFrame(animate);
    let lastSignature="";
    const observer=new MutationObserver(()=>{
      const signature=FEATURES.map(x=>$(x.id)?x.id:"").join("|");
      if(signature!==lastSignature){lastSignature=signature;render();bindInteraction();}
    });
    observer.observe(document.body,{subtree:true,childList:true});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();