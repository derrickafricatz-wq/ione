/* I|ONE Bookshop Registration — independent applications reviewed by Authority Press. */
(() => {
  "use strict";
  if (window.IoneBookshopRegister) return;
  const clean=(v,n)=>String(v||"").trim().replace(/\s+/g," ").slice(0,n);
  let overlay;
  function close(){overlay?.remove();overlay=null;document.body.style.overflow="";}
  function openRegistration(){
    close();
    overlay=document.createElement("div");overlay.id="ioneBookshopRegistration";
    overlay.style.cssText="position:fixed;inset:0;z-index:2147483550;display:flex;align-items:center;justify-content:center;padding:14px;background:#000c;font-family:Arial,sans-serif;box-sizing:border-box";
    const panel=document.createElement("section");panel.style.cssText="width:min(560px,100%);max-height:92dvh;overflow:auto;padding:18px;border:1px solid #39745b;border-radius:18px;background:#071a12;color:#effff6;box-shadow:0 20px 70px #000";
    const head=document.createElement("div");head.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:12px";
    const title=document.createElement("h2");title.textContent="BOOKSHOP REGISTRATION";title.style.cssText="margin:0;font-size:20px";
    const closeBtn=document.createElement("button");closeBtn.type="button";closeBtn.textContent="CLOSE";closeBtn.style.cssText="padding:9px 12px;border:1px solid #52775f;border-radius:9px;background:#17382a;color:white;font-weight:800";closeBtn.onclick=close;
    head.append(title,closeBtn);panel.append(head);
    const intro=document.createElement("p");intro.textContent="Register your physical bookshop with I|ONE. Authority Press will verify your details before your shop becomes available to authors.";intro.style.cssText="color:#b8d3c2;font-size:12px;line-height:1.5";
    panel.append(intro);
    const form=document.createElement("form");form.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px";
    const defs=[["shop_name","Official bookshop name",140,true],["owner_name","Owner / manager full name",160,true],["phone_number","Business phone number",24,true],["email","Email address (optional)",254,false],["region","Region",100,true],["city","City / town",100,true],["address","Physical shop address",220,true],["directions","Directions / nearby landmark (optional)",300,false]];
    const fields={};
    defs.forEach(([key,label,max,required])=>{
      const wrap=document.createElement("label");wrap.style.cssText="display:grid;gap:5px;min-width:0;font-size:11px;color:#b9d7cc;font-weight:800";
      wrap.textContent=label;
      const input=document.createElement("input");input.name=key;input.maxLength=max;input.required=required;input.autocomplete="off";
      input.style.cssText="width:100%;min-width:0;box-sizing:border-box;padding:11px;border:1px solid #31594c;border-radius:9px;background:#10231d;color:#fff;font:13px Arial";
      wrap.append(input);if(key==="address"||key==="directions")wrap.style.gridColumn="1/-1";
      form.append(wrap);fields[key]=input;
    });
    const status=document.createElement("div");status.setAttribute("role","status");status.setAttribute("aria-live","polite");status.style.cssText="grid-column:1/-1;min-height:20px;color:#bfffe0;font-size:12px;line-height:1.5";
    const submit=document.createElement("button");submit.type="submit";submit.textContent="SUBMIT FOR AUTHORITY VERIFICATION";submit.style.cssText="grid-column:1/-1;min-height:45px;border:0;border-radius:10px;background:#00c995;color:#04251b;font-weight:900";
    form.append(status,submit);panel.append(form);overlay.append(panel);document.body.append(overlay);document.body.style.overflow="hidden";
    overlay.addEventListener("click",e=>{if(e.target===overlay)close();});
    form.onsubmit=async e=>{
      e.preventDefault();submit.disabled=true;status.textContent="Submitting your bookshop registration securely…";
      try{
        if(typeof window.ensureHeavensAnonymousSession!=="function")throw new Error("The registration service is still loading. Please close this form and try again.");
        const session=await window.ensureHeavensAnonymousSession();
        if(!session?.access_token)throw new Error("Could not establish a secure I|ONE session. Refresh and try again.");
        const payload={action:"submit"};
        defs.forEach(([key,,max])=>payload[key]=clean(fields[key].value,max));
        const result=await window.heavensSupabase.functions.invoke("ione-bookshop-registry",{body:payload});
        if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Registration could not be submitted.");
        status.textContent="SUBMITTED • "+result.data.message;
        form.querySelectorAll("input").forEach(el=>el.disabled=true);submit.textContent="APPLICATION SUBMITTED";
      }catch(error){status.textContent=error?.message||"Registration could not be submitted. Please try again.";submit.disabled=false;}
    };
  }
  window.IoneBookshopRegister=Object.freeze({openRegistration,close});
})();
