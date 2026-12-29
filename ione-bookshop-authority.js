/* Authority Press controls for Registration Centre categories and bookshop verification. */
(() => {
  "use strict";
  if(window.__ioneBookshopAuthorityBooted)return;
  window.__ioneBookshopAuthorityBooted=true;
  const categories=[
    ["author-registration","Author Registration"],["expert","I|ONE Expert"],["sokoni-vendor","Mama Sokoni"],["sokoni-rider","Sokoni Riders"],
    ["mama-food","Mama Chakula"],["transport","i1 Transport"],["bookshops","Bookshops"],["printers","Printing Companies"]
  ];
  const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  const style="box-sizing:border-box;width:100%;";
  function makePanel(){
    const anchor=document.getElementById("ioneAuthorityRegisterVisibilityStatus");
    if(!anchor||document.getElementById("ioneAuthorityRegisterManager"))return;
    const host=el("section");host.id="ioneAuthorityRegisterManager";
    host.style.cssText=style+"margin-top:14px;padding:14px;border:1px solid #31564a;border-radius:14px;background:#071711;color:#eafff4;display:grid;gap:12px;";
    const title=el("strong","REGISTRATION CENTRE • PUBLISH ITEMS");title.style.cssText="font-size:13px;letter-spacing:.5px";
    const note=el("div","Choose which registration categories should appear when users open REGISTER on the homepage. The REGISTER entrance itself remains controlled by the Hide / Unhide buttons above.");note.style.cssText="font:11px/1.5 Arial;color:#b9d7cc";
    const checks=el("div");checks.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px";
    categories.forEach(([id,label])=>{
      const wrap=el("label");wrap.style.cssText="display:flex;align-items:center;gap:8px;padding:9px;border:1px solid #284c3e;border-radius:9px;background:#0d241a;font:12px Arial;color:#eafff4";
      const input=el("input");input.type="checkbox";input.value=id;input.dataset.registerCategory=id;input.style.cssText="appearance:auto!important;-webkit-appearance:checkbox!important;display:block!important;visibility:visible!important;opacity:1!important;position:static!important;flex:0 0 20px!important;width:20px!important;min-width:20px!important;height:20px!important;margin:0!important;accent-color:#00c995!important;cursor:pointer!important";
      wrap.append(input,document.createTextNode(label));checks.append(wrap);
    });
    const save=el("button","PUBLISH SELECTED REGISTER ITEMS");save.type="button";save.style.cssText="min-height:42px;border:0;border-radius:9px;background:#00c995;color:#04251b;font-weight:900";
    const status=el("div","Loading Registration Centre settings…");status.id="ioneAuthorityRegisterItemsStatus";status.setAttribute("role","status");status.style.cssText="font:11px/1.5 Arial;color:#bfffe0;min-height:16px";
    const shopTitle=el("strong","BOOKSHOP APPLICATIONS • AUTHORITY VERIFICATION");shopTitle.style.cssText="font-size:13px;letter-spacing:.5px;margin-top:8px";
    const refresh=el("button","REFRESH APPLICATIONS");refresh.type="button";refresh.style.cssText="min-height:36px;border:1px solid #426d5c;border-radius:9px;background:#102b22;color:#eafff3;font-weight:800";
    const applications=el("div");applications.id="ioneAuthorityBookshopApplications";applications.style.cssText="display:grid;gap:9px";
    const appStatus=el("div","");appStatus.id="ioneAuthorityBookshopStatus";appStatus.style.cssText="font:11px/1.5 Arial;color:#bfffe0";
    host.append(title,note,checks,save,status,shopTitle,refresh,appStatus,applications);
    anchor.parentElement?.insertAdjacentElement("afterend",host);
    async function ensureSession(){if(typeof window.ensureHeavensAnonymousSession==="function")await window.ensureHeavensAnonymousSession();}
    async function loadSettings(){
      try{
        await ensureSession();
        const r=await heavensSupabase.functions.invoke("ione-app-banners",{body:{action:"get"}});
        if(r.error||!r.data?.success)throw new Error(r.data?.error||"Could not load registration categories.");
        const selected=new Set(Array.isArray(r.data.register_items)?r.data.register_items:categories.filter(x=>x[0]!=="bookshops").map(x=>x[0]));
        checks.querySelectorAll("input").forEach(input=>input.checked=selected.has(input.value));
        status.textContent="LIVE SETTINGS LOADED • "+selected.size+" item(s) selected.";
      }catch(e){status.textContent=e?.message||"Could not load registration settings.";}
    }
    save.onclick=async()=>{
      const token=String(sessionStorage.getItem("ioneAuthoritySession")||"");
      if(!token){status.textContent="Authority Press session expired. Unlock Authority Press again.";return;}
      const items=Array.from(checks.querySelectorAll("input:checked")).map(x=>x.value);
      save.disabled=true;status.textContent="Publishing selected REGISTER items…";
      try{
        const r=await heavensSupabase.functions.invoke("ione-app-banners",{body:{action:"register_items_save",items,authority_session:token}});
        if(r.error||!r.data?.success)throw new Error(r.data?.error||r.error?.message||"Could not publish selected items.");
        status.textContent="PUBLISHED • "+items.length+" registration item(s) are now visible in REGISTER.";
        window.IoneRegister?.refresh?.();
      }catch(e){status.textContent=e?.message||"Could not publish selected items.";}
      finally{save.disabled=false;}
    };
    async function loadApplications(){
      const token=String(sessionStorage.getItem("ioneAuthoritySession")||"");
      if(!token){appStatus.textContent="Unlock Authority Press to review applications.";return;}
      refresh.disabled=true;appStatus.textContent="Loading bookshop applications…";applications.replaceChildren();
      try{
        await ensureSession();
        const r=await heavensSupabase.functions.invoke("ione-bookshop-registry",{body:{action:"authority_list",authority_session:token}});
        if(r.error||!r.data?.success)throw new Error(r.data?.error||r.error?.message||"Could not load bookshop applications.");
        const rows=Array.isArray(r.data.applications)?r.data.applications:[];
        appStatus.textContent=rows.length+" bookshop application(s). Only APPROVED shops appear to authors.";
        if(!rows.length){applications.append(el("div","No bookshop applications have been submitted yet."));return;}
        rows.forEach(row=>{
          const card=el("article");card.style.cssText="display:grid;gap:7px;padding:12px;border:1px solid #31594c;border-radius:11px;background:#0b2118;min-width:0";
          const heading=el("strong",row.shop_name+" • "+String(row.status).toUpperCase());heading.style.cssText="font-size:13px;overflow-wrap:anywhere";
          const details=el("div",["Owner: "+row.owner_name,"Phone: "+row.phone_number,row.email?"Email: "+row.email:"", "Location: "+[row.address,row.city,row.region].filter(Boolean).join(", "),row.directions?"Directions: "+row.directions:"","Submitted: "+new Date(row.created_at).toLocaleString()].filter(Boolean).join("\n"));
          details.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.55 Arial;color:#b9d7cc";
          const notes=el("textarea");notes.rows=2;notes.maxLength=2000;notes.placeholder="Authority review notes";notes.value=row.authority_notes||"";notes.style.cssText="width:100%;box-sizing:border-box;padding:9px;border:1px solid #31594c;border-radius:8px;background:#10231d;color:#fff";
          const actions=el("div");actions.style.cssText="display:flex;gap:7px;flex-wrap:wrap";
          const update=async(next)=>{
            const buttons=actions.querySelectorAll("button");buttons.forEach(b=>b.disabled=true);
            try{
              const result=await heavensSupabase.functions.invoke("ione-bookshop-registry",{body:{action:"authority_update",id:row.id,status:next,authority_notes:notes.value,authority_session:token}});
              if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Could not update application.");
              row.status=next;heading.textContent=row.shop_name+" • "+next.toUpperCase();appStatus.textContent=row.shop_name+" updated to "+next.toUpperCase()+".";
            }catch(e){appStatus.textContent=e?.message||"Could not update application.";}
            finally{buttons.forEach(b=>b.disabled=false);}
          };
          [["APPROVE","approved"],["REJECT","rejected"],["SUSPEND","suspended"],["RETURN TO PENDING","pending"]].forEach(([label,next])=>{
            const b=el("button",label);b.type="button";b.style.cssText="padding:8px 10px;border:1px solid #426d5c;border-radius:8px;background:#102b22;color:#eafff3;font-size:10px;font-weight:900";b.onclick=()=>update(next);actions.append(b);
          });
          card.append(heading,details,notes,actions);applications.append(card);
        });
      }catch(e){appStatus.textContent=e?.message||"Could not load bookshop applications.";}
      finally{refresh.disabled=false;}
    }
    refresh.onclick=loadApplications;
    loadSettings();loadApplications();
  }
  const observer=new MutationObserver(()=>makePanel());
  function boot(){makePanel();observer.observe(document.body,{childList:true,subtree:true});}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();
