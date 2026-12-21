/* I|ONE Printer Network — approved printing companies for registered authors. */
(() => {
  "use strict";
  if (window.IonePrinterNetwork) return;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const clean = (value,max) => String(value || "").trim().replace(/\s+/g," ").slice(0,max);
  const css = `
    #ionePrinterOverlay{position:fixed;inset:0;z-index:2147483600;display:none;overflow:auto;padding:calc(14px + env(safe-area-inset-top)) 12px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;background:rgba(0,7,9,.94);font-family:Arial,sans-serif;color:#f2fffb}
    #ionePrinterOverlay *{box-sizing:border-box}
    #ionePrinterOverlay .ip-panel{width:min(760px,100%);min-height:180px;margin:0 auto;padding:16px;border:1px solid #245c57;border-radius:18px;background:linear-gradient(145deg,#0b211e,#071316);box-shadow:0 18px 60px #000}
    #ionePrinterOverlay .ip-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
    #ionePrinterOverlay h2{margin:5px 0;color:#fff;font-size:clamp(20px,5vw,27px)}
    #ionePrinterOverlay .ip-kicker{color:#7ff7e8;font-size:9px;font-weight:900;letter-spacing:1.8px}
    #ionePrinterOverlay .ip-note{color:#aac5c2;font-size:12px;line-height:1.55}
    #ionePrinterOverlay button{cursor:pointer}
    #ionePrinterOverlay .ip-close,#ionePrinterOverlay .ip-back{min-height:39px;padding:9px 12px;border:1px solid #3c7069;border-radius:9px;background:#102d2a;color:#eafffa;font-weight:900;font-size:10px}
    #ionePrinterOverlay .ip-list{display:grid;gap:9px;margin-top:15px}
    #ionePrinterOverlay .ip-card{display:grid;gap:5px;width:100%;padding:13px;border:1px solid #28534e;border-radius:13px;background:#102522;color:#fff;text-align:left}
    #ionePrinterOverlay .ip-card strong{font-size:14px;overflow-wrap:anywhere}
    #ionePrinterOverlay .ip-meta{color:#9dc5bf;font-size:11px;line-height:1.5}
    #ionePrinterOverlay .ip-action{min-height:43px;padding:10px 13px;border:0;border-radius:10px;background:linear-gradient(135deg,#8fffee,#00cba9);color:#03251f;font-weight:900;font-size:11px}
    #ionePrinterOverlay .ip-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:13px}
    #ionePrinterOverlay .ip-field{display:grid;gap:5px;min-width:0;color:#b9d7d0;font-size:10px;font-weight:800}
    #ionePrinterOverlay input,#ionePrinterOverlay textarea{width:100%;min-width:0;padding:10px;border:1px solid #315b55;border-radius:9px;background:#0b1b1a;color:#fff;font:13px Arial}
    #ionePrinterOverlay textarea{min-height:76px;resize:vertical}
    #ionePrinterOverlay .ip-wide{grid-column:1/-1}
    #ionePrinterOverlay .ip-status{min-height:20px;margin-top:10px;color:#bfffe0;font-size:12px;line-height:1.5}
    @media(max-width:480px){#ionePrinterOverlay .ip-panel{padding:13px}.ione-printer-form{grid-template-columns:1fr}#ionePrinterOverlay .ip-form{grid-template-columns:1fr}}
  `;
  const style=document.createElement("style");style.id="ionePrinterNetworkStyles";style.textContent=css;document.head.append(style);
  const overlay=document.createElement("div");overlay.id="ionePrinterOverlay";overlay.setAttribute("aria-hidden","true");
  overlay.innerHTML=`<section class="ip-panel" role="dialog" aria-modal="true" aria-labelledby="ionePrinterTitle">
    <div class="ip-head"><div><div class="ip-kicker">I|ONE • AUTHOR SERVICES</div><h2 id="ionePrinterTitle">PRINTING COMPANIES</h2></div><button class="ip-close" type="button">CLOSE</button></div>
    <div id="ionePrinterContent" class="ip-note">Loading the approved Printer Network…</div><div id="ionePrinterStatus" class="ip-status" role="status" aria-live="polite"></div>
  </section>`;
  document.body.append(overlay);
  const content=overlay.querySelector("#ionePrinterContent"),status=overlay.querySelector("#ionePrinterStatus");
  const close=()=>{overlay.style.display="none";overlay.setAttribute("aria-hidden","true");document.body.style.overflow="";};
  const open=async()=>{overlay.style.display="block";overlay.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";status.textContent="";await loadList();};
  function field(form,key,label,max,required=false,wide=false,area=false){
    const wrap=document.createElement("label");wrap.className="ip-field"+(wide?" ip-wide":"");wrap.textContent=label;
    const input=document.createElement(area?"textarea":"input");input.name=key;input.maxLength=max;input.required=required;input.autocomplete="off";
    wrap.append(input);form.append(wrap);return input;
  }
  function showRegistration(){
    overlay.style.display="block";
    overlay.setAttribute("aria-hidden","false");
    document.body.style.overflow="hidden";
    status.textContent="";
    content.replaceChildren();
    const intro=document.createElement("p");intro.className="ip-note";intro.textContent="Register your printing company with I|ONE. Your application remains private until Authority Press approves it.";content.append(intro);
    const form=document.createElement("form");form.className="ip-form";
    const defs=[
      ["company_name","Company / business name",160,true,false],["contact_name","Contact person's full name",160,true,false],
      ["phone_number","Business phone number",24,true,false],["whatsapp_number","WhatsApp number (optional)",24,false,false],
      ["email","Business email (optional)",254,false,false],["region","Region",100,true,false],["city","City / town",100,true,false],
      ["address","Business address (optional)",240,false,true],["services","Printing services offered",1200,true,true,true],
      ["minimum_quantity","Minimum order quantity (optional)",120,false,false],
      ["description","Company description (optional)",1200,false,true,true]
    ];
    const inputs={};
    defs.forEach(([key,label,max,required,wide,area])=>inputs[key]=field(form,key,label,max,required,wide,area));
    const delivery=document.createElement("label");delivery.className="ip-field ip-wide";const check=document.createElement("input");check.type="checkbox";check.name="delivery_available";check.style.width="20px";delivery.append(check,document.createTextNode(" Delivery service available"));form.append(delivery);
    const submit=document.createElement("button");submit.type="submit";submit.className="ip-action ip-wide";submit.textContent="SUBMIT FOR AUTHORITY VERIFICATION";form.append(submit);
    content.append(form);
    form.onsubmit=async event=>{
      event.preventDefault();submit.disabled=true;status.textContent="Submitting printer application…";
      try{
        const session=await window.ensureHeavensAnonymousSession?.();if(!session?.access_token)throw new Error("Refresh I|ONE and try again.");
        const payload={action:"submit",delivery_available:check.checked};defs.forEach(([key,,max])=>payload[key]=clean(inputs[key].value,max));
        const result=await heavensSupabase.functions.invoke("ione-printer-registry",{body:payload});
        if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Could not submit printer application.");
        form.querySelectorAll("input,textarea,button").forEach(node=>node.disabled=true);status.textContent="APPLICATION SUBMITTED • "+result.data.message;
      }catch(error){status.textContent=error?.message||"Could not submit printer application.";submit.disabled=false;}
    };
  }
  async function loadList(){
    content.textContent="Loading approved printing companies…";
    try{
      const session=await window.ensureHeavensAnonymousSession?.();if(!session?.access_token)throw new Error("Please refresh I|ONE and try again.");
      const result=await heavensSupabase.functions.invoke("ione-printer-registry",{body:{action:"verified_list"}});
      if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Could not load the Printer Network.");
      const printers=Array.isArray(result.data.printers)?result.data.printers:[];
      content.replaceChildren();
      const note=document.createElement("p");note.className="ip-note";note.textContent="Choose an approved printing company to view its services and contact details.";content.append(note);
      const list=document.createElement("div");list.className="ip-list";content.append(list);
      if(!printers.length){const empty=document.createElement("p");empty.className="ip-note";empty.textContent="No printing companies have been approved yet. Please check again later.";list.append(empty);return;}
      printers.forEach(printer=>{
        const card=document.createElement("button");card.type="button";card.className="ip-card";
        const name=document.createElement("strong");name.textContent=printer.company_name;
        const meta=document.createElement("span");meta.className="ip-meta";meta.textContent=[printer.city,printer.region].filter(Boolean).join(", ")+" • "+(printer.delivery_available?"Delivery available":"Contact for delivery details");
        card.append(name,meta);card.onclick=()=>showDetails(printer);list.append(card);
      });
    }catch(error){content.textContent=error?.message||"Could not load the Printer Network.";}
  }
  function showDetails(printer){
    content.replaceChildren();
    const back=document.createElement("button");back.type="button";back.className="ip-back";back.textContent="← ALL PRINTING COMPANIES";back.onclick=loadList;content.append(back);
    const name=document.createElement("h3");name.textContent=printer.company_name;name.style.cssText="margin:15px 0 6px;color:#fff;font-size:21px";content.append(name);
    const details=document.createElement("div");details.className="ip-note";details.style.whiteSpace="pre-wrap";
    details.textContent=[
      "Contact person: "+printer.contact_name,"Location: "+[printer.address,printer.city,printer.region].filter(Boolean).join(", "),
      "Printing services: "+printer.services,printer.minimum_quantity?"Minimum order: "+printer.minimum_quantity:"",
      printer.delivery_available?"Delivery: Available":"Delivery: Ask the company",printer.description||""
    ].filter(Boolean).join("\n\n");content.append(details);
    const phone=String(printer.phone_number||"").replace(/[^+\d]/g,"");
    const whatsapp=String(printer.whatsapp_number||printer.phone_number||"").replace(/\D/g,"");
    const actionCount=[phone,whatsapp,printer.email].filter(Boolean).length;
    const actions=document.createElement("div");
    actions.style.cssText="display:grid;grid-template-columns:repeat("+Math.max(1,actionCount)+",minmax(0,1fr));gap:8px;margin-top:16px;border:0;";
    if(phone){const call=document.createElement("a");call.className="ip-action";call.style.cssText="display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;border:0;outline:0;box-shadow:none;min-width:0;";call.href="tel:"+phone;call.textContent="CALL";actions.append(call);}
    if(whatsapp){const wa=document.createElement("a");wa.className="ip-action";wa.style.cssText="display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;border:0;outline:0;box-shadow:none;min-width:0;";wa.href="https://wa.me/"+whatsapp;wa.target="_blank";wa.rel="noopener noreferrer";wa.textContent="WHATSAPP";actions.append(wa);}
    if(printer.email){const mail=document.createElement("a");mail.className="ip-action";mail.style.cssText="display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;border:0;outline:0;box-shadow:none;min-width:0;";mail.href="mailto:"+printer.email;mail.textContent="EMAIL";actions.append(mail);}
    content.append(actions);
    const messagePanel=document.createElement("div");
    messagePanel.style.cssText="margin-top:16px;padding-top:13px;border-top:0;display:grid;gap:8px";
    const messageTitle=document.createElement("strong");messageTitle.textContent="MESSAGE THIS PRINTER BY SMS";messageTitle.style.cssText="font-size:11px;color:#8fffee;letter-spacing:.5px";
    const messageInput=document.createElement("textarea");messageInput.maxLength=500;messageInput.placeholder="Write your printing enquiry (15–500 characters)…";messageInput.style.cssText="width:100%;min-height:86px;box-sizing:border-box;padding:11px;border:1px solid #315b55;border-radius:10px;background:#0b1b1a;color:#fff;font:13px/1.45 Arial";
    const sendMessage=document.createElement("button");sendMessage.type="button";sendMessage.className="ip-action";sendMessage.textContent="SEND MESSAGE";sendMessage.style.cssText="width:100%;border:0;outline:0;box-shadow:none";
    const messageStatus=document.createElement("div");messageStatus.className="ip-note";messageStatus.setAttribute("role","status");messageStatus.setAttribute("aria-live","polite");
    sendMessage.onclick=async()=>{
      const message=clean(messageInput.value,500);
      if(message.length<15){messageStatus.textContent="Please write at least 15 characters.";messageInput.focus();return;}
      sendMessage.disabled=true;sendMessage.textContent="SENDING…";messageStatus.textContent="Sending your message securely by SMS…";
      try{
        const session=await window.ensureHeavensAnonymousSession?.();if(!session?.access_token)throw new Error("Refresh I|ONE and try again.");
        const result=await heavensSupabase.functions.invoke("ione-printer-registry",{body:{action:"author_message",printer_id:printer.id,message}});
        if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Message could not be sent.");
        messageInput.value="";messageStatus.textContent=result.data.message||"Message sent.";
        sendMessage.textContent="MESSAGE SENT";
      }catch(error){messageStatus.textContent=error?.message||"Message could not be sent.";sendMessage.disabled=false;sendMessage.textContent="SEND MESSAGE";}
    };
    messagePanel.append(messageTitle,messageInput,sendMessage,messageStatus);content.append(messagePanel);
  }
  overlay.querySelector(".ip-close").onclick=close;
  overlay.addEventListener("click",event=>{if(event.target===overlay)close();});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&overlay.style.display==="block")close();});
  document.addEventListener("click",event=>{
    if(event.target?.closest?.("[data-ione-printer-network]")){event.preventDefault();open();}
  });
  window.IonePrinterNetwork=Object.freeze({open,close,showRegistration});
})();