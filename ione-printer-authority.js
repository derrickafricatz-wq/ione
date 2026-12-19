/* Authority Press management for the I|ONE Printer Network. */
(() => {
  "use strict";
  if(window.__ionePrinterAuthorityBooted)return;
  window.__ionePrinterAuthorityBooted=true;
  const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
  function mount(){
    const anchor=document.getElementById("ioneAuthorityRegisterManager");
    if(!anchor||document.getElementById("ioneAuthorityPrinterManager"))return;
    const host=el("section");host.id="ioneAuthorityPrinterManager";
    host.style.cssText="margin-top:14px;padding:14px;border:1px solid #31564a;border-radius:14px;background:#071711;color:#eafff4;display:grid;gap:10px;box-sizing:border-box;width:100%";
    const title=el("strong","PRINTER NETWORK • AUTHORITY VERIFICATION");title.style.fontSize="13px";
    const note=el("div","Review printing company applications. Only approved and active companies appear in the author Printer Network.");note.style.cssText="font:11px/1.5 Arial;color:#b9d7cc";
    const refresh=el("button","REFRESH PRINTER APPLICATIONS");refresh.type="button";refresh.style.cssText="min-height:36px;border:1px solid #426d5c;border-radius:9px;background:#102b22;color:#eafff3;font-weight:800";
    const status=el("div","");status.style.cssText="font:11px/1.5 Arial;color:#bfffe0";
    const list=el("div");list.style.cssText="display:grid;gap:9px";
    host.append(title,note,refresh,status,list);anchor.insertAdjacentElement("afterend",host);
    async function load(){
      const token=String(sessionStorage.getItem("ioneAuthoritySession")||"");
      if(!token){status.textContent="Unlock Authority Press to review printer applications.";return;}
      refresh.disabled=true;status.textContent="Loading printer applications…";list.replaceChildren();
      try{
        await window.ensureHeavensAnonymousSession?.();
        const result=await heavensSupabase.functions.invoke("ione-printer-registry",{body:{action:"authority_list",authority_session:token}});
        if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Could not load printer applications.");
        const rows=Array.isArray(result.data.applications)?result.data.applications:[];
        status.textContent=rows.length+" printer application(s). Only APPROVED companies are visible to authors.";
        if(!rows.length){list.append(el("div","No printer applications have been submitted yet."));return;}
        rows.forEach(row=>{
          const card=el("article");card.style.cssText="display:grid;gap:7px;padding:12px;border:1px solid #31594c;border-radius:11px;background:#0b2118;min-width:0";
          const heading=el("strong",row.company_name+" • "+String(row.status).toUpperCase());heading.style.cssText="font-size:13px;overflow-wrap:anywhere";
          const details=el("div",[
            "Contact: "+row.contact_name,"Phone: "+row.phone_number,row.whatsapp_number?"WhatsApp: "+row.whatsapp_number:"",
            row.email?"Email: "+row.email:"","Location: "+[row.address,row.city,row.region].filter(Boolean).join(", "),
            "Services: "+row.services,row.minimum_quantity?"Minimum order: "+row.minimum_quantity:"",
            row.delivery_available?"Delivery available":"Delivery not specified",row.description,
            "Submitted: "+new Date(row.created_at).toLocaleString()
          ].filter(Boolean).join("\n"));
          details.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.55 Arial;color:#b9d7cc";
          const notes=el("textarea");notes.rows=2;notes.maxLength=2000;notes.placeholder="Authority review notes";notes.value=row.authority_notes||"";
          notes.style.cssText="width:100%;box-sizing:border-box;padding:9px;border:1px solid #31594c;border-radius:8px;background:#10231d;color:#fff";
          const actions=el("div");actions.style.cssText="display:flex;gap:7px;flex-wrap:wrap";
          const update=async next=>{
            actions.querySelectorAll("button").forEach(button=>button.disabled=true);
            try{
              const r=await heavensSupabase.functions.invoke("ione-printer-registry",{body:{action:"authority_update",id:row.id,status:next,authority_notes:notes.value,authority_session:token}});
              if(r.error||!r.data?.success)throw new Error(r.data?.error||r.error?.message||"Could not update printer.");
              row.status=next;heading.textContent=row.company_name+" • "+next.toUpperCase();status.textContent=row.company_name+" updated to "+next.toUpperCase()+".";
            }catch(error){status.textContent=error?.message||"Could not update printer.";}
            finally{actions.querySelectorAll("button").forEach(button=>button.disabled=false);}
          };
          [["APPROVE","approved"],["REJECT","rejected"],["SUSPEND","suspended"],["RETURN TO PENDING","pending"]].forEach(([label,next])=>{
            const button=el("button",label);button.type="button";button.style.cssText="padding:8px 10px;border:1px solid #426d5c;border-radius:8px;background:#102b22;color:#eafff3;font-size:10px;font-weight:900";button.onclick=()=>update(next);actions.append(button);
          });
          card.append(heading,details,notes,actions);list.append(card);
        });
      }catch(error){status.textContent=error?.message||"Could not load printer applications.";}
      finally{refresh.disabled=false;}
    }
    refresh.onclick=load;load();
  }
  const observer=new MutationObserver(mount);
  function boot(){mount();observer.observe(document.body,{childList:true,subtree:true});}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();