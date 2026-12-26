/* I|ONE Bookshops — optional hard-copy requests for Explore Books. */
(function () {
  "use strict";
  if (window.__ioneBookshopsBooted) return;
  window.__ioneBookshopsBooted = true;
  const style = document.createElement("style");
  style.textContent = `
    #heavensBookstore .hb-hardcopy-btn{display:block;width:100%;min-width:0;min-height:32px;margin:0;padding:6px 5px;border:1px solid rgba(166,240,223,.42);border-radius:9px;background:linear-gradient(135deg,#18b6a4,#087b70);color:#f2fffc;font:900 9px/1.2 Arial,sans-serif;letter-spacing:.2px;white-space:normal;cursor:pointer;box-shadow:0 3px 9px rgba(0,0,0,.17),inset 0 1px 0 rgba(255,255,255,.14)}
    #heavensBookstore .hb-hardcopy-btn:active{transform:scale(.99);filter:brightness(1.08)}
    #heavensBookstore .hb-hardcopy-btn:disabled{opacity:.55;cursor:default}
    #ioneBookshopModal{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(0,0,0,.78);box-sizing:border-box;font-family:Arial,sans-serif}
    #ioneBookshopModal *{box-sizing:border-box}
    #ioneBookshopModal .ibm-panel{width:min(520px,100%);max-height:92dvh;overflow:auto;border:1px solid #315d4b;border-radius:18px;background:#071711;color:#eafff4;padding:16px;box-shadow:0 18px 60px #000b}
    #ioneBookshopModal .ibm-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}
    #ioneBookshopModal .ibm-title{flex:1;font-size:18px;font-weight:900;line-height:1.25}
    #ioneBookshopModal button{cursor:pointer}
    #ioneBookshopModal .ibm-close{border:0;border-radius:9px;background:#183a2d;color:#fff;width:36px;height:36px;font-size:21px}
    #ioneBookshopModal .ibm-shop{display:grid;gap:5px;width:100%;text-align:left;padding:12px;margin:9px 0;border:1px solid #31594c;border-radius:12px;background:#0d241a;color:#eafff4}
    #ioneBookshopModal .ibm-shop strong{font-size:14px}
    #ioneBookshopModal .ibm-shop small{color:#a9c9bd;line-height:1.45}
    #ioneBookshopModal .ibm-field{display:grid;gap:5px;margin:10px 0}
    #ioneBookshopModal .ibm-field label{font-size:11px;color:#b9d7cc;font-weight:800}
    #ioneBookshopModal .ibm-field input,#ioneBookshopModal .ibm-field textarea{width:100%;min-width:0;padding:11px;border:1px solid #31594c;border-radius:9px;background:#10231d;color:#fff;font:inherit}
    #ioneBookshopModal .ibm-field textarea{min-height:66px;resize:vertical}
    #ioneBookshopModal .ibm-submit{width:100%;min-height:44px;margin-top:8px;border:0;border-radius:11px;background:#00c995;color:#04251b;font-weight:900}
    #ioneBookshopModal .ibm-note{font-size:12px;line-height:1.5;color:#a9c9bd}
    #ioneBookshopModal .ibm-status{font-size:13px;line-height:1.5;margin:10px 0;color:#bfffe0}
    #ioneBookshopModal .ibm-status.error{color:#ffaaa0}
    #bookToPdfPanel .ione-b2p-shop-section{margin:14px 0;padding:12px;border:1px solid #31594c;border-radius:12px;background:#0e211b}
    #bookToPdfPanel .ione-b2p-shop-row{display:grid;gap:7px;padding:10px;margin:8px 0;border:1px solid #284c3e;border-radius:10px;background:#081b14}
    #bookToPdfPanel .ione-b2p-shop-row input{width:100%;box-sizing:border-box;padding:10px;border:1px solid #31594c;border-radius:8px;background:#10231d;color:#fff}
    #ioneMyPublishedBooks .ione-bsh-admin{display:grid;gap:9px;grid-column:1/-1;margin-top:9px;padding:11px;border:1px solid #31594c;border-radius:11px;background:#071a13}
    #ioneMyPublishedBooks .ione-bsh-admin input{width:100%;min-width:0;box-sizing:border-box;padding:9px;border:1px solid #31594c;border-radius:8px;background:#10231d;color:#fff}
    #ioneMyPublishedBooks .ione-bsh-shop{display:grid;gap:5px;padding:9px;border:1px solid #284c3e;border-radius:9px;background:#0b2118;font-size:11px;line-height:1.45}
    #ioneMyPublishedBooks .ione-bsh-shop button{justify-self:start;padding:6px 9px;border:1px solid #426d5c;border-radius:8px;background:#102b22;color:#eafff3;font-weight:800}
  `;
  document.head.appendChild(style);
  const clean = (v, n = 200) => String(v || "").trim().replace(/\s+/g, " ").slice(0, n);
  const phoneDigits = v => String(v || "").replace(/\D/g, "");
  const phoneValid = v => { const d = phoneDigits(v); return /^(?:255[67]\d{8}|0[67]\d{8}|[67]\d{8})$/.test(d); };
  const uuid = () => window.crypto?.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
  const input = (label, key, placeholder, max = 160, type = "text") => {
    const wrap = document.createElement("div"); wrap.className = "ibm-field";
    const l = document.createElement("label"); l.textContent = label;
    const el = document.createElement(type === "textarea" ? "textarea" : "input");
    if (type !== "textarea") el.type = type;
    el.name = key; el.maxLength = max; el.placeholder = placeholder; el.required = key !== "delivery_note";
    wrap.append(l, el); return { wrap, el };
  };
  function waitForClient(done, tries = 0) {
    if (heavensSupabase && typeof heavensSupabase.from === "function") return done();
    if (tries < 100) setTimeout(() => waitForClient(done, tries + 1), 150);
  }

  let modal;
  function closeModal() { if (modal) modal.remove(); modal = null; }
  function showModal(book, shops, loadError = "") {
    closeModal();
    modal = document.createElement("div"); modal.id = "ioneBookshopModal";
    const panel = document.createElement("section"); panel.className = "ibm-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true");
    const head = document.createElement("div"); head.className = "ibm-head";
    const title = document.createElement("div"); title.className = "ibm-title"; title.textContent = "Request a hard copy";
    const close = document.createElement("button"); close.type = "button"; close.className = "ibm-close"; close.textContent = "×"; close.setAttribute("aria-label", "Close");
    close.onclick = closeModal; head.append(title, close); panel.append(head);
    const bookLabel = document.createElement("div"); bookLabel.className = "ibm-note"; bookLabel.textContent = "Book: " + String(book.title || "Selected book");
    panel.append(bookLabel);
    const status = document.createElement("div"); status.className = "ibm-status"; status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
    const shopList = document.createElement("div");
    const recover = document.createElement("button");
    recover.type = "button"; recover.className = "ibm-shop";
    recover.textContent = "ALREADY REQUESTED? CHECK EXISTING PAYMENT";
    recover.onclick = async () => {
      recover.disabled = true; status.classList.remove("error"); status.textContent = "Looking for your previous hardcover orders…";
      try {
        const previous = await invokeFulfilment({action:"my_orders"});
        const matches = (previous.orders || []).filter(order => String(order.book_id) === String(book.supabaseId));
        if (!matches.length) { status.textContent = "No previous order was found for this book in this I|ONE session. If you already paid, do not pay again; contact I|ONE Care with your payment SMS."; return; }
        shopList.replaceChildren();
        const intro = document.createElement("div"); intro.className = "ibm-note"; intro.textContent = "Your previous requests for this book. Select the original order to verify its payment."; shopList.append(intro);
        matches.forEach(order => {
          const row = document.createElement("button"); row.type = "button"; row.className = "ibm-shop";
          const heading = document.createElement("strong"); heading.textContent = "Order " + order.reference + " • TZS " + Number(order.total_amount_tzs || 0).toLocaleString("en-US");
          const detail = document.createElement("small"); detail.textContent = "Status: " + String(order.payment_status || "pending").toUpperCase() + " • " + new Date(order.created_at).toLocaleString(); row.append(heading,detail);
          row.onclick = async () => {
            row.disabled = true; status.textContent = "Checking the original FastLipa transaction…";
            try { const checked = await invokeFulfilment({action:"check_payment",order_id:order.id}); if (checked.payment_status === "paid" && checked.order) await renderPaidFulfilment(checked.order,book,{},status,shopList); else { status.textContent = "FastLipa has not confirmed this original transaction yet. Do not pay again. Check this same order later."; row.disabled = false; } }
            catch (error) { status.classList.add("error"); status.textContent = error.message + " Do not start another payment until this order is checked."; row.disabled = false; }
          }; shopList.appendChild(row);
        });
        const back = document.createElement("button"); back.type="button"; back.className="ibm-shop"; back.textContent="← Back to bookshops"; back.onclick=renderShops; shopList.appendChild(back); status.textContent = "Select your original order below.";
      } catch (error) { status.classList.add("error"); status.textContent = error.message; } finally { recover.disabled = false; }
    };
    const renderShops = () => {
      shopList.replaceChildren();
      if (!shops.length) {
        const empty = document.createElement("div"); empty.className = "ibm-shop";
        const heading = document.createElement("strong"); heading.textContent = loadError ? "Bookshop availability unavailable" : "Hardcopy request not available yet";
        const detail = document.createElement("small"); detail.textContent = loadError || "No active bookshop has been registered for this title. Please check again later.";
        empty.append(heading, detail); shopList.appendChild(empty); return;
      }
      shops.forEach(shop => {
        const b = document.createElement("button"); b.type = "button"; b.className = "ibm-shop";
        const name = document.createElement("strong"); name.textContent = shop.shop_name;
        const contact = document.createElement("small"); contact.textContent = shop.phone_number + " • " + [shop.address, shop.city, shop.region, shop.directions].filter(Boolean).join(", ");
        const price = document.createElement("small"); price.textContent = "Hardcover: TZS " + Number(book.hardcoverPrice || 0).toLocaleString("en-US") + " • Available copies: " + Number(shop.available_stock || 0);
        const delivery = document.createElement("small"); delivery.textContent = shop.accepts_delivery ? "Collection or delivery • Delivery fee TZS " + Number(shop.delivery_fee_tzs || 0).toLocaleString("en-US") : "Bookshop collection only";
        const choose = document.createElement("small"); choose.textContent = "Choose this bookshop →";
        b.append(name, contact, price, delivery, choose); b.onclick = () => renderForm(shop);
        shopList.appendChild(b);
      });
    };
    function renderForm(shop) {
      shopList.replaceChildren();
      const selected = document.createElement("div"); selected.className = "ibm-shop";
      const selectedName = document.createElement("strong"); selectedName.textContent = shop.shop_name;
      const selectedDetails = document.createElement("small"); selectedDetails.textContent = shop.phone_number + " • " + [shop.address, shop.city, shop.region].join(", ");
      const change = document.createElement("button"); change.type = "button"; change.textContent = "← Choose another bookshop"; change.className = "ibm-shop"; change.onclick = renderShops;
      selected.append(selectedName, selectedDetails); shopList.append(selected, change);
      const form = document.createElement("form");
      const requestToken = uuid();
      const fields = [
        input("Full Name / Jina kamili", "customer_name", "Your full name", 120),
        input("Mobile Number / Namba ya simu", "customer_phone", "07XXXXXXXX", 20, "tel")
      ];
      fields.forEach(f => form.appendChild(f.wrap));
      const quantity = input("Number of copies / Idadi ya vitabu", "quantity", "1", 2, "number");
      quantity.el.min = "1"; quantity.el.max = String(Math.min(50, Number(shop.available_stock || 1))); quantity.el.step = "1"; quantity.el.value = "1";
      form.appendChild(quantity.wrap);
      const totalNote = document.createElement("div"); totalNote.className = "ibm-note";
      const updateTotal = () => { const q=Math.max(1,Math.min(Number(quantity.el.value||1),Number(quantity.el.max||50)));totalNote.textContent="Hardcover price: TZS "+Number(book.hardcoverPrice||0).toLocaleString("en-US")+" × "+q+" = TZS "+(Number(book.hardcoverPrice||0)*q).toLocaleString("en-US")+". Delivery or collection is chosen after payment."; };
      quantity.el.addEventListener("input",updateTotal);updateTotal();form.append(totalNote);
      const submit = document.createElement("button"); submit.type = "submit"; submit.className = "ibm-submit"; submit.textContent = "PAY WITH FASTLIPA";
      form.appendChild(submit);
      form.onsubmit = async event => {
        event.preventDefault(); status.classList.remove("error"); status.textContent = "Submitting your request securely…"; submit.disabled = true;
        try {
          await ensureHeavensAnonymousSession();
          const values = Object.fromEntries(fields.map(f => [f.el.name, f.el.value]));
          if (!phoneValid(values.customer_phone)) throw new Error("Enter a valid Tanzanian phone number.");
          const result = await heavensSupabase.functions.invoke("ione-hardcover-payment", { body: {
            book_id: String(book.supabaseId), bookshop_id: String(shop.id),
            customer_name: clean(values.customer_name, 120), customer_phone: clean(values.customer_phone, 20),
            quantity: Number(quantity.el.value || 1), delivery_method: "collection"
          }});
          if (result.error || !result.data?.success) throw new Error(result.data?.error || result.error?.message || "Could not start FastLipa checkout.");
          form.remove(); shopList.replaceChildren();
          const success = document.createElement("div"); success.className = "ibm-shop";
          const successTitle = document.createElement("strong"); successTitle.textContent = "FastLipa payment request sent";
          const successText = document.createElement("small"); successText.textContent = "Complete the mobile-money payment prompt on " + values.customer_phone + ". Your order is not confirmed until FastLipa verifies payment.";
          const reference = document.createElement("small"); reference.textContent = "Order reference: " + result.data.reference + " • Total: TZS " + Number(result.data.amount_tzs).toLocaleString("en-US");
          success.append(successTitle, successText, reference); shopList.appendChild(success);
          status.textContent = "Waiting for FastLipa confirmation. Once payment is verified, choose free bookshop collection or request an active I|ONE boda/bajaji delivery. Delivery is arranged separately with the driver.";
          const fulfil = document.createElement("button"); fulfil.type="button"; fulfil.className="ibm-submit"; fulfil.textContent="CHECK PAYMENT & CHOOSE COLLECTION / DELIVERY";
          fulfil.onclick=()=>checkPaidOrder(result.data.order_id, book, shop, values, status, shopList, fulfil);
          shopList.appendChild(fulfil);
          const pollUntilPaid=async()=>{for(let attempt=0;attempt<36&&modal?.isConnected;attempt++){await new Promise(resolve=>setTimeout(resolve,5000));if(!modal?.isConnected)return;try{const paid=await invokeFulfilment({action:"check_payment",order_id:result.data.order_id});if(paid.payment_status==="paid"){status.classList.remove("error");await renderPaidFulfilment(paid.order,book,shop,status,shopList);return;}if(paid.payment_status==="cancelled"){status.classList.add("error");status.textContent="FastLipa reports this payment was cancelled. No delivery request can be made for this order.";return;}status.textContent="Checking FastLipa payment… ("+(attempt+1)+"/36). Please keep this window open; do not pay again."; }catch(error){status.textContent="Waiting for FastLipa confirmation… Your existing order is safe. Automatic verification will continue; do not pay again.";}}if(modal?.isConnected){status.textContent="Payment verification is still pending. Press CHECK PAYMENT & CHOOSE COLLECTION / DELIVERY to check the same transaction again. Do not make another payment.";}};
          pollUntilPaid();
        } catch (error) {
          status.classList.add("error"); status.textContent = error?.message || "Could not submit your request.";
          submit.disabled = false;
        }
      };
      shopList.appendChild(form);
    }
    panel.append(shopList, status);
    modal.appendChild(panel);
    modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
    document.addEventListener("keydown", function escape(event) { if (event.key === "Escape" && modal) { closeModal(); document.removeEventListener("keydown", escape); } }, { once: true });
    panel.insertBefore(recover, shopList);
    renderShops(); document.body.appendChild(modal);
  }

  let lastSignature = "";
  let cachedShops = new Map();
  let cachedPrices = new Map();
  let shopLoadError = "";
  let scanTimer = 0;
  async function scanStorefront() {
    const grid = document.querySelector("#heavensBookstore .hb-grid");
    if (!grid || !heavensSupabase) return;
    const cards = Array.from(grid.querySelectorAll(".hb-card"));
    const ids = cards.map(card => String(card.__ioneBook?.supabaseId || card.__ioneBook?.id || "")).filter(Boolean);
    const signature = ids.join("|");
    if (signature && signature !== lastSignature) {
      lastSignature = signature;
      try {
        await ensureHeavensAnonymousSession();
        const [{ data, error }, { data: books, error: booksError }] = await Promise.all([
          heavensSupabase.from("ione_bookshops")
            .select("id,book_id,registry_id,shop_name,phone_number,region,city,address,directions,available_stock,delivery_fee_tzs,accepts_delivery")
            .eq("is_active", true).gt("available_stock", 0).in("book_id", [...new Set(ids)]),
          heavensSupabase.from("heavens_books").select("id,hardcover_enabled,hardcover_price_tzs").eq("hardcover_enabled", true).in("id", [...new Set(ids)])
        ]);
        if (error || booksError) throw error || booksError;
        const approvedResult=await heavensSupabase.functions.invoke("ione-bookshop-registry",{body:{action:"verified_list"}});
        if(approvedResult.error||!approvedResult.data?.success)throw new Error(approvedResult.data?.error||approvedResult.error?.message||"Could not verify approved bookshops.");
        const approvedIds=new Set((approvedResult.data.bookshops||[]).map(shop=>String(shop.id)));
        const verifiedRows=(data||[]).filter(shop=>approvedIds.has(String(shop.registry_id)));
        cachedShops = new Map();
        cachedPrices = new Map((books || []).map(book => [String(book.id), Number(book.hardcover_price_tzs || 0)]));
        shopLoadError = "";
        verifiedRows.forEach(shop => { const list = cachedShops.get(String(shop.book_id)) || []; list.push(shop); cachedShops.set(String(shop.book_id), list); });
      } catch (error) {
        console.warn("I|ONE bookshop listings could not be loaded:", error);
        cachedShops = new Map();
        shopLoadError = "Bookshop availability could not be loaded right now. Please try again.";
        lastSignature = "";
      }
    }
    cards.forEach(card => {
      const book = card.__ioneBook, id = String(book?.supabaseId || "");
      const button = card.querySelector(".hb-hardcopy-btn");
      if (!button) return;
      button.textContent = "REQUEST HARDCOVER";
      const availableShops = cachedShops.get(id) || [];
      button.hidden = !!book?._metadataOnly || !id || !(cachedPrices.get(id) >= 100);
      button.disabled = button.hidden;
      button.onclick = null;
      button.setAttribute("aria-label","Request a hardcover copy of "+String(book?.title||"this book"));
    });
  }
  async function loadBookshopsForBook(bookId){
    const id=String(bookId||"").trim();
    if(!id)throw new Error("This book is missing its published I|ONE book ID.");
    await ensureHeavensAnonymousSession();
    const [{data:links,error:linkError},{data:books,error:bookError}]=await Promise.all([
      heavensSupabase.from("ione_bookshops").select("id,book_id,registry_id,shop_name,phone_number,region,city,address,directions,available_stock,delivery_fee_tzs,accepts_delivery").eq("book_id",id).eq("is_active",true).gt("available_stock",0),
      heavensSupabase.from("heavens_books").select("id,hardcover_enabled,hardcover_price_tzs").eq("id",id).maybeSingle()
    ]);
    if(linkError||bookError)throw linkError||bookError||new Error("Could not load this book's hardcover price.");
    const price=Number(books?.hardcover_price_tzs||0);
    if(!books?.hardcover_enabled||price<100)throw new Error("The author has not currently published a hardcover price for this book.");
    const verified=await heavensSupabase.functions.invoke("ione-bookshop-registry",{body:{action:"verified_list"}});
    if(verified.error||!verified.data?.success)throw new Error(verified.data?.error||verified.error?.message||"Could not verify approved bookshops.");
    const approved=new Set((verified.data.bookshops||[]).map(shop=>String(shop.id)));
    return {price,shops:(links||[]).filter(shop=>approved.has(String(shop.registry_id)))};
  }
  function scheduleScan() { clearTimeout(scanTimer); scanTimer = setTimeout(scanStorefront, 180); }
  window.ioneBookshopsRefresh = () => { lastSignature = ""; scheduleScan(); };
  if(!window.__ioneHardcoverClickDelegation){
    window.__ioneHardcoverClickDelegation=true;
    document.addEventListener("click",async event=>{
      const button=event.target?.closest?.("#heavensBookstore .hb-card .hb-hardcopy-btn");
      if(!button)return;
      event.preventDefault();event.stopPropagation();
      if(button.__ioneOpening)return;
      const card=button.closest(".hb-card"),book=card?.__ioneBook;
      if(!book||book._metadataOnly){return;}
      button.__ioneOpening=true;button.disabled=true;
      const original=button.textContent;button.textContent="LOADING BOOKSHOPS…";
      try{
        const bookId=String(book.supabaseId||book.id||"").trim();
        const result=await loadBookshopsForBook(bookId);
        showModal({...book,supabaseId:bookId,hardcoverPrice:result.price},result.shops);
      }catch(error){
        showModal(book,[],error?.message||"Bookshop availability could not be loaded. Please try again.");
      }finally{
        button.__ioneOpening=false;
        if(button.isConnected){button.disabled=false;button.textContent=original;}
      }
    },true);
  }

  async function invokeFulfilment(body){
    await ensureHeavensAnonymousSession();
    const result=await heavensSupabase.functions.invoke("ione-hardcover-fulfilment",{body});
    if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Could not load hardcover fulfilment.");
    return result.data;
  }
  async function checkPaidOrder(orderId,book,shop,values,status,shopList,button){
    button.disabled=true;status.textContent="Checking FastLipa payment confirmation…";
    try{const result=await invokeFulfilment({action:"check_payment",order_id:orderId});const order=result.order;
      if(result.payment_status!=="paid"||!order){status.textContent="FastLipa is still processing this payment. Please wait a moment and check again.";button.disabled=false;return;}
      await renderPaidFulfilment(order,book,shop,status,shopList);
    }catch(error){status.classList.add("error");status.textContent=error.message;button.disabled=false;}
  }
  async function renderPaidFulfilment(order,book,shop,status,shopList){
    shopList.replaceChildren();status.classList.remove("error");status.textContent="Payment confirmed. Choose how you want to receive your book.";
    const collection=document.createElement("button");collection.type="button";collection.className="ibm-submit";collection.textContent="COLLECT FROM BOOKSHOP — FREE";
    collection.onclick=async()=>{collection.disabled=true;try{const r=await invokeFulfilment({action:"collect",order_id:order.id});status.textContent=r.message||"The bookshop has been notified. You can collect your book for free.";collection.textContent="COLLECTION REQUEST SENT";}catch(e){status.classList.add("error");status.textContent=e.message;collection.disabled=false;}};
    const delivery=document.createElement("button");delivery.type="button";delivery.className="ibm-submit";delivery.style.marginTop="9px";delivery.textContent="REQUEST DELIVERY";
    delivery.onclick=async()=>{delivery.disabled=true;try{const r=await invokeFulfilment({action:"active_drivers"});renderDriverChoices(order,r.drivers||[],status,shopList);}catch(e){status.classList.add("error");status.textContent=e.message;delivery.disabled=false;}};
    shopList.append(collection,delivery);
  }
  function renderDriverChoices(order,drivers,status,shopList){
    shopList.replaceChildren();const back=document.createElement("button");back.type="button";back.className="ibm-shop";back.textContent="← Back to collection / delivery";back.onclick=()=>{renderPaidFulfilment(order,{}, {},status,shopList);};
    const note=document.createElement("div");note.className="ibm-note";note.textContent="Choose an active approved boda-boda or bajaj driver. Enter your exact delivery location. The driver will contact you to agree on the delivery price; delivery is paid separately.";
    const form=document.createElement("form");const fields=[input("Full Name / Jina kamili","customer_name","Your full name",120),input("Phone Number / Namba ya simu","customer_phone","07XXXXXXXX",20,"tel"),input("Region / Mkoa","region","Region",100),input("City / Mji","city","Town or city",100),input("Area / Mtaa","area","Street or area",160),input("House Number / Namba ya nyumba","house_number","House or plot number",80),input("Landmark / Maelezo ya kufika (optional)","note","Nearby landmark",240,"textarea")];fields.forEach(x=>form.append(x.wrap));
    fields.find(x=>x.el.name==="customer_name").el.value=order.customer_name||"";
    fields.find(x=>x.el.name==="customer_phone").el.value=order.customer_phone||"";
    const select=document.createElement("select");select.className="ibm-shop";select.required=true;const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="Select an active driver";select.append(placeholder);
    drivers.filter(d=>d.availability==="active").forEach(d=>{(d.service_types||[]).filter(t=>t==="boda"||t==="bajaji").forEach(t=>{const o=document.createElement("option");o.value=d.id+"|"+t+"|"+(d.driver_source||"transport");o.textContent=d.driver_name+" • "+(t==="boda"?"Boda boda":"Bajaji")+" • "+(d.operating_area||"I|ONE");select.append(o);});});
    if(select.options.length===1){const empty=document.createElement("div");empty.className="ibm-shop";empty.textContent="No active approved boda-boda or bajaj drivers are available right now. Please try again later.";shopList.append(back,note,empty);return;}
    form.append(select);const submit=document.createElement("button");submit.type="submit";submit.className="ibm-submit";submit.textContent="SEND DELIVERY REQUEST";form.append(submit);
    form.onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(fields.map(x=>[x.el.name,x.el.value]));if(!phoneValid(v.customer_phone)){status.classList.add("error");status.textContent="Enter a valid Tanzania phone number.";return;}submit.disabled=true;try{const [driverId,serviceType,driverSource]=select.value.split("|");const result=await invokeFulfilment({action:"request_delivery",order_id:order.id,driver_id:driverId,driver_source:driverSource,service_type:serviceType,customer_name:clean(v.customer_name,120),customer_phone:clean(v.customer_phone,20),region:clean(v.region,100),city:clean(v.city,100),area:clean(v.area,160),house_number:clean(v.house_number,80),note:clean(v.note,240)});shopList.replaceChildren();const info=document.createElement("div");info.className="ibm-shop";const title=document.createElement("strong");title.textContent="Delivery request sent";const details=document.createElement("small");details.textContent=result.message+" Driver: "+result.driver.driver_name+" • "+result.driver.phone_number+". Contact the driver to agree on the delivery price.";info.append(title,details);shopList.append(info);status.textContent="Your bookshop has been notified that the book is being collected for delivery."; }catch(error){status.classList.add("error");status.textContent=error.message;submit.disabled=false;}};
    shopList.append(back,note,form);
  }
  async function enhancePublishPanel(panel) {
    if (panel.dataset.bookshopsEnhanced) return;
    const publish=panel.querySelector("#b2pPublish"),status=panel.querySelector("#b2pStatus");
    if(!publish||!status)return;
    panel.dataset.bookshopsEnhanced="1";
    const section=document.createElement("section");section.className="ione-b2p-shop-section";
    const heading=document.createElement("strong");heading.textContent="HARDCOVER DISTRIBUTION • OPTIONAL";
    heading.style.cssText="display:block;color:#bfffe8;font-size:12px;margin-bottom:6px";
    const note=document.createElement("div");note.textContent="Set a separate hardcover price and select approved bookshops that physically hold copies. Delivery is arranged by customers through I|ONE Ride Hailing after payment; no delivery price is set here.";
    note.style.cssText="font-size:11px;line-height:1.45;color:#9dbdaf;margin-bottom:9px";
    const priceLabel=document.createElement("label");priceLabel.textContent="HARDCOVER SELLING PRICE (TZS)";priceLabel.style.cssText="display:grid;gap:5px;font-size:11px;color:#b9d7cc;font-weight:800;margin:8px 0";
    const priceInput=document.createElement("input");priceInput.type="number";priceInput.min="100";priceInput.max="5000000";priceInput.step="1";priceInput.placeholder="Example: 30000";priceInput.inputMode="numeric";priceInput.style.cssText="width:100%;box-sizing:border-box;padding:10px;border:1px solid #31594c;border-radius:8px;background:#10231d;color:#fff";priceLabel.append(priceInput);
    const list=document.createElement("div");list.id="ioneB2pVerifiedBookshops";list.style.cssText="display:grid;gap:7px";
    const reload=document.createElement("button");reload.type="button";reload.textContent="REFRESH VERIFIED BOOKSHOPS";
    reload.style.cssText="width:100%;padding:9px;border:1px solid #2a6b54;border-radius:9px;background:#102a20;color:#bffff0;font-weight:900;font-size:10px";
    section.append(heading,note,priceLabel,list,reload);publish.parentNode.insertBefore(section,status);
    window.__ioneHardcoverConfig={price:0,shops:{}};
    const capture=()=>{const shops={};list.querySelectorAll("[data-shop-id]").forEach(row=>{const check=row.querySelector('input[type="checkbox"]');if(!check?.checked)return;shops[check.value]={stock_quantity:Number(row.querySelector("[data-stock]")?.value||0),accepts_delivery:false,delivery_fee_tzs:0};});window.__ioneHardcoverConfig={price:Number(priceInput.value||0),shops};window.__ioneSelectedBookshopIds=Object.keys(shops);};
    priceInput.addEventListener("input",capture);
    async function load(){
      list.replaceChildren();const loading=document.createElement("div");loading.textContent="Loading Authority-approved bookshops…";loading.style.cssText="font-size:11px;color:#9dbdaf";list.append(loading);
      try{
        await ensureHeavensAnonymousSession();
        const result=await heavensSupabase.functions.invoke("ione-bookshop-registry",{body:{action:"verified_list"}});
        if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Could not load verified bookshops.");
        const shops=Array.isArray(result.data.bookshops)?result.data.bookshops:[];
        list.replaceChildren();
        if(!shops.length){const empty=document.createElement("div");empty.textContent="No bookshops have been approved yet. You can still publish this book normally.";empty.style.cssText="padding:10px;border:1px dashed #31594c;border-radius:9px;color:#b9d7cc;font-size:11px;line-height:1.5";list.append(empty);window.__ioneSelectedBookshopIds=[];return;}
        shops.forEach(shop=>{
          const row=document.createElement("div");row.dataset.shopId=String(shop.id);row.style.cssText="display:grid;gap:7px;padding:10px;border:1px solid #31594c;border-radius:9px;background:#081b14;color:#eafff4;font-size:11px;line-height:1.45";
          const label=document.createElement("label");label.style.cssText="display:flex;align-items:flex-start;gap:9px";
          const check=document.createElement("input");check.type="checkbox";check.value=String(shop.id);check.style.cssText="appearance:auto!important;-webkit-appearance:checkbox!important;display:block!important;visibility:visible!important;opacity:1!important;position:static!important;width:22px!important;min-width:22px!important;height:22px!important;flex:0 0 22px!important;margin:0!important;accent-color:#00c995!important;cursor:pointer!important";
          const text=document.createElement("span");text.textContent=shop.shop_name+" • "+[shop.city,shop.region].filter(Boolean).join(", ")+"\n"+shop.phone_number;
          label.append(check,text);
          const stock=document.createElement("input");stock.type="number";stock.min="1";stock.max="10000";stock.step="1";stock.placeholder="Initial copies physically stocked (0 if none)";stock.dataset.stock="1";stock.style.cssText="width:100%;box-sizing:border-box;padding:8px;border:1px solid #31594c;border-radius:8px;background:#10231d;color:#fff";
          [check,stock].forEach(el=>el.addEventListener("change",capture));
          row.append(label,stock);list.append(row);
        });
        window.__ioneSelectedBookshopIds=[];capture();
      }catch(error){list.replaceChildren();const failed=document.createElement("div");failed.textContent=error?.message||"Could not load verified bookshops. You can retry or publish without selecting a shop.";failed.style.cssText="font-size:11px;color:#ffcf9b;line-height:1.5";list.append(failed);window.__ioneSelectedBookshopIds=[];}
    }
    reload.onclick=load;
    publish.addEventListener("click",()=>{capture();},true);
    await load();
  }

  async function enhanceManagerCard(card) {
    if(!card||card.dataset.bookshopsEnhanced||!card.dataset.bookId||!heavensSupabase)return;
    card.dataset.bookshopsEnhanced="1";
    const bookId=card.dataset.bookId;
    const section=document.createElement("section");section.className="ione-bsh-admin";
    const heading=document.createElement("strong");heading.textContent="HARDCOVER PRICE & DISTRIBUTION";
    const status=document.createElement("div");status.style.cssText="font-size:11px;color:#b9d7cc";
    const priceRow=document.createElement("div");priceRow.style.cssText="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px";
    const priceInput=document.createElement("input");priceInput.type="number";priceInput.min="0";priceInput.max="5000000";priceInput.step="1";priceInput.placeholder="Hardcover price (TZS)";
    const savePrice=document.createElement("button");savePrice.type="button";savePrice.textContent="PUBLISH PRICE";
    savePrice.style.cssText="padding:8px 10px;border:1px solid #426d5c;border-radius:8px;background:#102b22;color:#eafff3;font-size:10px;font-weight:900";
    priceRow.append(priceInput,savePrice);
    const priceNote=document.createElement("div");priceNote.style.cssText="font-size:10px;color:#9dbdaf;line-height:1.4";priceNote.textContent="Set 0 to turn off hardcover sales. New prices apply only to future orders. Add later copies from My Books without resetting sold or reserved stock.";
    const earnings=document.createElement("div");earnings.style.cssText="font-size:11px;line-height:1.5;color:#bfffe0;padding:8px;border:1px solid #284c3e;border-radius:8px;background:#081b14";earnings.textContent="Loading hardcover sales and your earnings…";
    const list=document.createElement("div");list.style.cssText="display:grid;gap:7px";
    section.append(heading,status,priceRow,priceNote,earnings,list);card.appendChild(section);
    heavensSupabase.functions.invoke("book-library-manage",{body:{action:"my_books"}}).then(result=>{if(result.error||!result.data?.success)throw new Error("summary unavailable");const book=(result.data.books||[]).find(x=>String(x.id)===bookId);earnings.textContent=book?"Hardcover copies sold: "+Number(book.hardcover_sales_count||0)+" • Total sales value: TZS "+Number(book.hardcover_sales_gross_tzs||0).toLocaleString("en-US")+" • Split after FastLipa collection fee — YOUR AUTHOR 70%: TZS "+Number(book.hardcover_author_share_tzs||book.hardcover_author_earnings_tzs||0).toLocaleString("en-US")+" • BOOKSHOP 25%: TZS "+Number(book.hardcover_bookshop_share_tzs||0).toLocaleString("en-US")+" • I|ONE 5%: TZS "+Number(book.hardcover_platform_share_tzs||0).toLocaleString("en-US")+" • Author payout is released after fulfilment; TZS 2,000 withdrawal fee is deducted at payout.":"No hardcover sales recorded yet.";}).catch(()=>{earnings.textContent="Hardcover sales and earnings will appear here after a verified purchase.";});
    (async()=>{const {data,error}=await heavensSupabase.from("heavens_books").select("hardcover_enabled,hardcover_price_tzs").eq("id",bookId).maybeSingle();if(!error&&data)priceInput.value=String(data.hardcover_price_tzs||"");})();
    savePrice.onclick=async()=>{const value=Number(priceInput.value||0);if(value!==0&&(!Number.isSafeInteger(value)||value<100||value>5000000)){status.textContent="Enter a price between TZS 100 and TZS 5,000,000, or 0 to disable.";return;}savePrice.disabled=true;try{const result=await heavensSupabase.functions.invoke("book-library-manage",{body:{action:"update",book_id:bookId,hardcover_price_tzs:value}});if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Could not publish hardcover price.");status.textContent=value?"Hardcover price published: TZS "+value.toLocaleString("en-US")+".":"Hardcover sales are disabled.";window.ioneBookshopsRefresh?.();}catch(error){status.textContent=error?.message||"Could not save hardcover price.";}finally{savePrice.disabled=false;}};
    async function refresh(){
      const {data,error}=await heavensSupabase.from("ione_bookshops").select("id,shop_name,phone_number,region,city,address,directions,is_active,registry_id,stock_quantity,available_stock,accepts_delivery,delivery_fee_tzs").eq("book_id",bookId).order("created_at",{ascending:true});
      if(error){status.textContent="Could not load bookshops.";return;}
      list.replaceChildren();
      status.textContent=data.length?data.length+" linked bookshop(s). Only active shops appear to readers.":"No bookshops selected for this book.";
      data.forEach(shop=>{
        const row=document.createElement("div");row.className="ione-bsh-shop";
        const name=document.createElement("strong");name.textContent=shop.shop_name+(shop.is_active?" • ACTIVE":" • HIDDEN");
        const detail=document.createElement("span");detail.textContent=shop.phone_number+" • "+[shop.address,shop.city,shop.region].filter(Boolean).join(", ")+" • Stock "+Number(shop.available_stock||0)+"/"+Number(shop.stock_quantity||0)+" • Customer-arranged I|ONE delivery after payment";
        const stockRow=document.createElement("div");stockRow.style.cssText="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px";
        const stockInput=document.createElement("input");stockInput.type="number";stockInput.min="1";stockInput.max="10000";stockInput.step="1";stockInput.placeholder="Additional copies to add";
        const addStock=document.createElement("button");addStock.type="button";addStock.textContent="ADD STOCK";addStock.style.cssText="padding:8px 10px;border:1px solid #426d5c;border-radius:8px;background:#102b22;color:#eafff3;font-size:10px;font-weight:900";
        addStock.onclick=async()=>{const quantity=Number(stockInput.value||0);if(!Number.isInteger(quantity)||quantity<1||quantity>10000){status.textContent="Enter the number of additional physical copies.";return;}addStock.disabled=true;try{const result=await heavensSupabase.functions.invoke("book-library-manage",{body:{action:"add_hardcover_stock",book_id:bookId,bookshop_id:shop.id,quantity}});if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Could not add stock.");status.textContent=result.data.message;await refresh();window.ioneBookshopsRefresh?.();}catch(error){status.textContent=error?.message||"Could not add stock.";addStock.disabled=false;}};
        stockRow.append(stockInput,addStock);
        const toggle=document.createElement("button");toggle.type="button";toggle.textContent=shop.is_active?"HIDE FROM READERS":"PUBLISH AGAIN";
        toggle.onclick=async()=>{toggle.disabled=true;const result=await heavensSupabase.from("ione_bookshops").update({is_active:!shop.is_active,updated_at:new Date().toISOString()}).eq("id",shop.id).eq("book_id",bookId);if(result.error){status.textContent="Could not update this shop.";toggle.disabled=false;return;}await refresh();window.ioneBookshopsRefresh?.();};
        row.append(name,detail,stockRow,toggle);list.append(row);
      });
    }
    await refresh();
  }

  function observeAuthorStudio() {
    const observer = new MutationObserver(records => {
      records.forEach(record => record.addedNodes.forEach(node => {
        if (!(node instanceof Element)) return;
        if (node.id === "bookToPdfPanel") enhancePublishPanel(node);
        node.querySelectorAll?.("#bookToPdfPanel").forEach(enhancePublishPanel);
        if (node.id === "ioneMyPublishedBooks") {
          node.querySelectorAll("[data-book-id]").forEach(card => enhanceManagerCard(card));
          const list = node.querySelector("#ioneBooksManagerList");
          if (list && !list.dataset.bookshopsObserver) {
            list.dataset.bookshopsObserver = "1";
            new MutationObserver(changes => changes.forEach(change => change.addedNodes.forEach(card => {
              if (card instanceof Element && card.matches("[data-book-id]")) enhanceManagerCard(card);
            }))).observe(list, { childList: true });
          }
        }
      }));
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  function observeStorefront() {
    const observer = new MutationObserver(records => {
      const relevant = records.some(record => Array.from(record.addedNodes).some(node =>
        node instanceof Element && (node.matches(".hb-card") || node.querySelector?.(".hb-card"))
      ));
      if (relevant) scheduleScan();
    });
    const attach = () => {
      const grid = document.querySelector("#heavensBookstore .hb-grid");
      if (grid && !grid.dataset.bookshopsObserver) {
        grid.dataset.bookshopsObserver = "1";
        observer.observe(grid, { childList: true, subtree: true });
        scheduleScan();
      } else if (!grid) setTimeout(attach, 500);
    };
    attach();
    const bodyObserver = new MutationObserver(attach);
    bodyObserver.observe(document.body, { childList: true, subtree: true });
  }
  function boot() {
    waitForClient(() => {
      observeAuthorStudio();
      observeStorefront();
      document.getElementById("bookToPdfPanel") && enhancePublishPanel(document.getElementById("bookToPdfPanel"));
      document.querySelectorAll("#ioneMyPublishedBooks [data-book-id]").forEach(enhanceManagerCard);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
