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
        const choose = document.createElement("small"); choose.textContent = "Select this bookshop →";
        b.append(name, contact, choose); b.onclick = () => renderForm(shop);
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
        input("Phone Number / Namba ya simu", "customer_phone", "07XXXXXXXX", 20, "tel"),
        input("Region / Mkoa", "region", "Your region", 100),
        input("City or Town / Mji", "city", "Your city or town", 100),
        input("Area or Street / Eneo au Mtaa", "area", "Your area or street", 160),
        input("House Number / Namba ya nyumba", "house_number", "House number", 80),
        input("Additional Note (optional) / Maelezo ya ziada", "delivery_note", "Delivery or collection note", 300, "textarea")
      ];
      fields.forEach(f => form.appendChild(f.wrap));
      const submit = document.createElement("button"); submit.type = "submit"; submit.className = "ibm-submit"; submit.textContent = "SUBMIT REQUEST";
      form.appendChild(submit);
      form.onsubmit = async event => {
        event.preventDefault(); status.classList.remove("error"); status.textContent = "Submitting your request securely…"; submit.disabled = true;
        try {
          await ensureHeavensAnonymousSession();
          const values = Object.fromEntries(fields.map(f => [f.el.name, f.el.value]));
          if (!phoneValid(values.customer_phone)) throw new Error("Enter a valid Tanzanian phone number.");
          const result = await heavensSupabase.functions.invoke("bookshop-requests", { body: {
            action: "submit", request_token: requestToken, book_id: String(book.supabaseId), bookshop_id: String(shop.id),
            customer_name: clean(values.customer_name, 120), customer_phone: clean(values.customer_phone, 20),
            region: clean(values.region, 100), city: clean(values.city, 100), area: clean(values.area, 160),
            house_number: clean(values.house_number, 80), delivery_note: clean(values.delivery_note, 300)
          }});
          if (result.error || !result.data?.success) throw new Error(result.data?.error || result.error?.message || "Could not submit your request.");
          form.remove(); shopList.replaceChildren();
          const success = document.createElement("div"); success.className = "ibm-shop";
          const successTitle = document.createElement("strong"); successTitle.textContent = "Request received";
          const successText = document.createElement("small"); successText.textContent = result.data.message || "Your request has been saved in I|ONE.";
          const shopContact = document.createElement("small"); shopContact.textContent = "Bookshop: " + shop.shop_name + " • " + shop.phone_number;
          success.append(successTitle, successText, shopContact); shopList.appendChild(success);
          status.textContent = result.data.sms?.shop === "queued" ? "Your request is recorded. The bookshop SMS notification has been queued." : "Your request is recorded in I|ONE. Please contact the shop directly if you need an immediate response.";
          const done = document.createElement("button"); done.type = "button"; done.className = "ibm-submit"; done.textContent = "DONE"; done.onclick = closeModal; shopList.appendChild(done);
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
    renderShops(); document.body.appendChild(modal);
  }

  let lastSignature = "";
  let cachedShops = new Map();
  let shopLoadError = "";
  let scanTimer = 0;
  async function scanStorefront() {
    const grid = document.querySelector("#heavensBookstore .hb-grid");
    if (!grid || !heavensSupabase) return;
    const cards = Array.from(grid.querySelectorAll(".hb-card"));
    const ids = cards.map(card => String(card.__ioneBook?.supabaseId || "")).filter(Boolean);
    const signature = ids.join("|");
    if (signature && signature !== lastSignature) {
      lastSignature = signature;
      try {
        await ensureHeavensAnonymousSession();
        const { data, error } = await heavensSupabase.from("ione_bookshops")
          .select("id,book_id,shop_name,phone_number,region,city,address,directions")
          .eq("is_active", true).in("book_id", [...new Set(ids)]);
        if (error) throw error;
        cachedShops = new Map();
        shopLoadError = "";
        (data || []).forEach(shop => { const list = cachedShops.get(String(shop.book_id)) || []; list.push(shop); cachedShops.set(String(shop.book_id), list); });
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
      button.disabled = !!book?._metadataOnly || !id;
      button.onclick = event => {
        event.preventDefault(); event.stopPropagation();
        if (button.disabled) return;
        showModal(book, cachedShops.get(id) || [], shopLoadError);
      };
    });
  }
  function scheduleScan() { clearTimeout(scanTimer); scanTimer = setTimeout(scanStorefront, 180); }
  window.ioneBookshopsRefresh = () => { lastSignature = ""; scheduleScan(); };

  function authorShopFields(row) {
    const definitions = [
      ["shop_name","Shop name / Jina la duka","e.g. Bora Books"],
      ["phone_number","Shop phone / Namba ya duka","07XXXXXXXX"],
      ["region","Region / Mkoa","e.g. Dar es Salaam"],
      ["city","City or town / Mji","e.g. Dar es Salaam"],
      ["address","Shop address / Anwani ya duka","Street, building or market"],
      ["directions","Directions (optional) / Maelekezo","Nearby landmark"]
    ];
    const values = {};
    definitions.forEach(([key,label,placeholder]) => {
      const field = document.createElement("div"); field.style.cssText = "display:grid;gap:4px";
      const l = document.createElement("label"); l.textContent = label; l.style.cssText = "font-size:10px;color:#b9d7cc;font-weight:800";
      const el = document.createElement("input"); el.name = key; el.placeholder = placeholder; el.maxLength = key === "directions" ? 300 : key === "address" ? 220 : key === "shop_name" ? 140 : 100;
      el.required = key !== "directions"; field.append(l, el); row.appendChild(field); values[key] = el;
    });
    return values;
  }
  function addPublishShopRow(host) {
    const row = document.createElement("div"); row.className = "ione-b2p-shop-row";
    const values = authorShopFields(row);
    const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "REMOVE THIS SHOP";
    remove.style.cssText = "justify-self:start;border:1px solid #8a5555;border-radius:8px;padding:7px 10px;background:#321515;color:#ffe4e4;font-size:10px;font-weight:800";
    remove.onclick = () => row.remove(); row.appendChild(remove);
    row.__shopValues = values; host.appendChild(row);
  }
  function enhancePublishPanel(panel) {
    if (panel.dataset.bookshopsEnhanced) return;
    const publish = panel.querySelector("#b2pPublish"), status = panel.querySelector("#b2pStatus");
    if (!publish || !status) return;
    panel.dataset.bookshopsEnhanced = "1";
    const section = document.createElement("section"); section.className = "ione-b2p-shop-section";
    const heading = document.createElement("strong"); heading.textContent = "REQUEST A HARD COPY • BOOKSHOPS (OPTIONAL)";
    heading.style.cssText = "display:block;color:#bfffe8;font-size:12px;margin-bottom:6px";
    const note = document.createElement("div"); note.textContent = "Add shops that physically stock this book. Leave this section empty if the book has no hard copies available.";
    note.style.cssText = "font-size:11px;line-height:1.45;color:#9dbdaf;margin-bottom:9px";
    const rows = document.createElement("div"); rows.id = "ioneB2pBookshopRows";
    const add = document.createElement("button"); add.type = "button"; add.textContent = "+ ADD ANOTHER BOOKSHOP";
    add.style.cssText = "width:100%;padding:10px;border:1px solid #2a6b54;border-radius:9px;background:#102a20;color:#bffff0;font-weight:900;font-size:11px";
    add.onclick = () => addPublishShopRow(rows);
    section.append(heading, note, rows, add);
    publish.parentNode.insertBefore(section, status);
    addPublishShopRow(rows);
    publish.addEventListener("click", event => {
      const shops = Array.from(rows.querySelectorAll(".ione-b2p-shop-row")).map(row => {
        const v = row.__shopValues || {};
        return Object.fromEntries(Object.entries(v).map(([k,el]) => [k, clean(el.value, k === "directions" ? 300 : 220)]));
      }).filter(shop => Object.values(shop).some(Boolean));
      for (const shop of shops) {
        if (!shop.shop_name || !phoneValid(shop.phone_number) || !shop.region || !shop.city || !shop.address) {
          event.preventDefault(); event.stopImmediatePropagation();
          status.textContent = "Complete the shop name, valid phone, region, city and address, or leave every shop field empty.";
          return;
        }
      }
      const keys = shops.map(shop => shop.shop_name.toLowerCase() + "|" + phoneDigits(shop.phone_number));
      if (new Set(keys).size !== keys.length) {
        event.preventDefault(); event.stopImmediatePropagation();
        status.textContent = "The same bookshop and phone number appear more than once. Remove the duplicate.";
      }
    }, true);
    const statusObserver = new MutationObserver(async () => {
      if (!status.textContent.includes("Published successfully.") || panel.dataset.bookshopsSaved) return;
      panel.dataset.bookshopsSaved = "1";
      const shops = Array.from(rows.querySelectorAll(".ione-b2p-shop-row")).map(row => {
        const v = row.__shopValues || {};
        return Object.fromEntries(Object.entries(v).map(([k,el]) => [k, clean(el.value, k === "directions" ? 300 : 220)]));
      }).filter(shop => Object.values(shop).some(Boolean));
      if (!shops.length) return;
      try {
        const session = await ensureHeavensAnonymousSession();
        const title = clean(panel.querySelector("#b2pTitle")?.value, 160);
        const { data: book, error: bookError } = await heavensSupabase.from("heavens_books")
          .select("id").eq("author_id", session.user.id).eq("title", title).not("pdf_path", "is", null)
          .order("created_at", { ascending: false }).limit(1).maybeSingle();
        if (bookError || !book) throw bookError || new Error("Published book could not be located.");
        const payload = shops.map(shop => ({ ...shop, book_id: book.id, author_id: session.user.id }));
        const saved = await heavensSupabase.from("ione_bookshops").insert(payload).select("id");
        if (saved.error) throw saved.error;
        status.textContent += " Added " + saved.data.length + " bookshop(s) to this title.";
        window.ioneBookshopsRefresh?.();
      } catch (error) {
        console.warn("Book published, but bookshop details could not be saved:", error);
        status.textContent += " Book published; shop details were not saved. Open MY BOOKS to add them.";
      }
    });
    statusObserver.observe(status, { childList: true, characterData: true, subtree: true });
  }

  async function enhanceManagerCard(card) {
    if (!card || card.dataset.bookshopsEnhanced || !card.dataset.bookId || !heavensSupabase) return;
    card.dataset.bookshopsEnhanced = "1";
    const bookId = card.dataset.bookId;
    const section = document.createElement("section"); section.className = "ione-bsh-admin";
    const heading = document.createElement("strong"); heading.textContent = "BOOKSHOP AVAILABILITY • HARD COPIES";
    const status = document.createElement("div"); status.style.cssText = "font-size:11px;color:#b9d7cc"; status.textContent = "Loading bookshops…";
    const list = document.createElement("div"); list.style.cssText = "display:grid;gap:7px";
    const form = document.createElement("form"); form.style.cssText = "display:grid;gap:7px";
    const fieldDefs = [["shop_name","Shop name"],["phone_number","Shop phone"],["region","Region"],["city","City or town"],["address","Shop address"],["directions","Directions (optional)"]];
    const fields = {};
    fieldDefs.forEach(([key,label]) => {
      const el = document.createElement("input"); el.name = key; el.placeholder = label; el.maxLength = key === "directions" ? 300 : key === "address" ? 220 : key === "shop_name" ? 140 : 100; el.required = key !== "directions"; form.appendChild(el); fields[key] = el;
    });
    const add = document.createElement("button"); add.type = "submit"; add.textContent = "ADD BOOKSHOP"; add.style.cssText = "padding:10px;border:0;border-radius:9px;background:#00c995;color:#04251b;font-weight:900";
    form.appendChild(add); section.append(heading, status, list, form); card.appendChild(section);
    async function refresh() {
      const { data, error } = await heavensSupabase.from("ione_bookshops")
        .select("id,shop_name,phone_number,region,city,address,directions,is_active")
        .eq("book_id", bookId).order("created_at", { ascending: true });
      if (error) { status.textContent = "Could not load bookshops: " + error.message; return; }
      list.replaceChildren();
      status.textContent = data.length ? data.length + " bookshop listing(s). Only active shops appear to readers." : "No physical bookshops registered. The Explore button stays hidden.";
      data.forEach(shop => {
        const row = document.createElement("div"); row.className = "ione-bsh-shop";
        const name = document.createElement("strong"); name.textContent = shop.shop_name + (shop.is_active ? " • ACTIVE" : " • HIDDEN");
        const detail = document.createElement("span"); detail.textContent = shop.phone_number + " • " + [shop.address,shop.city,shop.region,shop.directions].filter(Boolean).join(", ");
        const toggle = document.createElement("button"); toggle.type = "button"; toggle.textContent = shop.is_active ? "HIDE FROM READERS" : "PUBLISH AGAIN";
        toggle.onclick = async () => {
          toggle.disabled = true;
          const result = await heavensSupabase.from("ione_bookshops").update({ is_active: !shop.is_active, updated_at: new Date().toISOString() }).eq("id", shop.id).eq("book_id", bookId);
          if (result.error) { status.textContent = "Could not update this shop: " + result.error.message; toggle.disabled = false; return; }
          await refresh(); window.ioneBookshopsRefresh?.();
        };
        row.append(name, detail, toggle); list.appendChild(row);
      });
    }
    form.onsubmit = async event => {
      event.preventDefault(); status.textContent = "Saving bookshop…"; add.disabled = true;
      try {
        const session = await ensureHeavensAnonymousSession();
        const payload = Object.fromEntries(Object.entries(fields).map(([key,el]) => [key, clean(el.value, key === "directions" ? 300 : 220)]));
        if (!phoneValid(payload.phone_number)) throw new Error("Enter a valid shop phone number.");
        const saved = await heavensSupabase.from("ione_bookshops").insert({ ...payload, book_id: bookId, author_id: session.user.id }).select("id").single();
        if (saved.error) throw saved.error;
        form.reset(); await refresh(); window.ioneBookshopsRefresh?.();
      } catch (error) { status.textContent = error?.message || "Could not save this bookshop."; }
      finally { add.disabled = false; }
    };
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
