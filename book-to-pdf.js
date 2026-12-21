/* I|ONE Book to PDF — isolated feature module. Requires the matching Supabase migration and book-pdf-access function. */
/* PDF cover selection: prefer a detected cover page; request an uploaded cover for dense content pages. */
(function () {
  "use strict";

  let tusLibraryPromise = null;
  function loadTusLibrary() {
    if (window.tus && typeof window.tus.Upload === "function") return Promise.resolve(window.tus);
    if (tusLibraryPromise) return tusLibraryPromise;
    tusLibraryPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/tus-js-client@4.3.1/dist/tus.min.js";
      script.async = true;
      script.crossOrigin = "anonymous";
      script.onload = () => {
        if (window.tus && typeof window.tus.Upload === "function") resolve(window.tus);
        else reject(new Error("Resumable PDF upload support did not initialize. Please try again."));
      };
      script.onerror = () => reject(new Error("Could not load secure resumable upload support. Check your connection and try again."));
      document.head.appendChild(script);
    });
    return tusLibraryPromise;
  }

  async function uploadBookPdf(file, path, session, onProgress) {
    const chunkThreshold = 6 * 1024 * 1024;
    if (file.size <= chunkThreshold) {
      return await heavensSupabase.storage.from("paid-book-pdfs").upload(path, file, {
        contentType: "application/pdf",
        upsert: false
      });
    }
    const tus = await loadTusLibrary();
    return await new Promise((resolve, reject) => {
      const upload = new tus.Upload(file, {
        endpoint: "https://xbemkmvvbkxknuduthsg.storage.supabase.co/storage/v1/upload/resumable",
        retryDelays: [0, 3000, 5000, 10000, 20000],
        headers: {
          authorization: "Bearer " + session.access_token,
          apikey: HEAVENS_SUPABASE_ANON_KEY,
          "x-upsert": "false"
        },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        chunkSize: chunkThreshold,
        metadata: {
          bucketName: "paid-book-pdfs",
          objectName: path,
          contentType: "application/pdf",
          cacheControl: "3600"
        },
        onError: error => reject(error),
        onProgress: (bytesUploaded, bytesTotal) => {
          const percent = bytesTotal ? Math.min(100, Math.floor(bytesUploaded / bytesTotal * 100)) : 0;
          if (typeof onProgress === "function") onProgress(percent, bytesUploaded, bytesTotal);
        },
        onSuccess: () => resolve({ data: { path }, error: null })
      });
      upload.start();
    });
  }

  async function compressFrontCover(file) {
    if (!file) return "";
    let bitmap;
    try {
      if (window.createImageBitmap) bitmap = await createImageBitmap(file);
      else {
        bitmap = await new Promise((resolve, reject) => {
          const image = new Image();
          const url = URL.createObjectURL(file);
          image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
          image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read cover image.")); };
          image.src = url;
        });
      }
      const maxW = 900, maxH = 1200;
      const ratio = Math.min(1, maxW / bitmap.width, maxH / bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) throw new Error("Cover image processing is unavailable.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/jpeg", 0.78);
      if (bitmap.close) bitmap.close();
      return data;
    } catch (error) {
      if (bitmap && bitmap.close) bitmap.close();
      console.warn("Front cover compression failed:", error);
      return "";
    }
  }


  window.openMyPublishedBooksPanel = function openMyPublishedBooksPanel() {
    const old = document.getElementById("ioneMyPublishedBooks");
    if (old) old.remove();
    const panel = document.createElement("div");
    panel.id = "ioneMyPublishedBooks";
    panel.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;";
    panel.innerHTML = "<section style=\"width:min(760px,100%);max-height:92dvh;overflow:auto;background:#071711;border:1px solid #2a604b;border-radius:18px;padding:16px;box-sizing:border-box;color:#eafff4;font-family:Arial,sans-serif;\"><div style=\"display:flex;align-items:center;justify-content:space-between;gap:10px;\"><div><div style=\"font-size:20px;font-weight:900;\">MY PUBLISHED BOOKS</div><div style=\"font-size:12px;color:#9dbdaf;margin-top:5px;\">Manage your books, prices and free/paid access.</div></div><button id=\"ioneBooksManagerClose\" type=\"button\" style=\"border:0;background:#173529;color:#fff;border-radius:10px;width:38px;height:38px;font-size:22px;\">×</button></div><div id=\"ioneBooksManagerStatus\" role=\"status\" style=\"font-size:13px;line-height:1.5;margin:12px 0;color:#bfe8d7;\">Loading your books and confirmed sales…</div><div id=\"ioneBooksManagerSummary\" style=\"display:none;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0 14px;\"></div><div id=\"ioneBooksManagerList\" style=\"display:grid;gap:10px;\"></div></section>";
    document.body.appendChild(panel);
    const status = panel.querySelector("#ioneBooksManagerStatus");
    const list = panel.querySelector("#ioneBooksManagerList");
    const summary = panel.querySelector("#ioneBooksManagerSummary");
    const formatTzs = value => "TSh " + Math.round(Number(value || 0)).toLocaleString("en-US");
    const close = () => panel.remove();
    panel.querySelector("#ioneBooksManagerClose").onclick = close;
    panel.addEventListener("click", event => { if (event.target === panel) close(); });

    const removeExploreCard = id => {
      const store = document.getElementById("heavensBookstore");
      if (store) store.querySelectorAll(".hb-card").forEach(card => {
        const key = String(card.dataset.bookId || "");
        if (key === String(id) || key === "HB-SERVER-" + String(id)) card.remove();
      });
      try {
        const local = JSON.parse(localStorage.getItem("savedBooks") || "[]");
        localStorage.setItem("savedBooks", JSON.stringify(local.filter(book => String(book.supabaseId || book.id) !== String(id))));
      } catch (_) {}
    };

    const createBookCard = book => {
      const card = document.createElement("article");
      card.dataset.bookId = String(book.id);
      card.style.cssText = "display:grid;grid-template-columns:76px minmax(0,1fr);gap:12px;padding:12px;border:1px solid #244b3b;border-radius:13px;background:#0b2118;min-width:0;";
      const cover = document.createElement("div");
      cover.style.cssText = "width:76px;height:100px;border-radius:7px;overflow:hidden;background:#102c22;display:flex;align-items:center;justify-content:center;color:#bfe8d7;text-align:center;font-size:11px;overflow-wrap:anywhere;";
      if (book.front_cover) {
        const img = document.createElement("img"); img.src = book.front_cover; img.alt = "Book cover";
        img.style.cssText = "width:100%;height:100%;object-fit:cover;"; cover.appendChild(img);
      } else cover.textContent = String(book.title || "BOOK");
      const details = document.createElement("div"); details.style.cssText = "min-width:0;display:grid;gap:8px;align-content:start;";
      const title = document.createElement("div"); title.textContent = String(book.title || "Untitled book");
      title.style.cssText = "font-size:15px;font-weight:900;overflow-wrap:anywhere;";
      const kind = document.createElement("div"); kind.textContent = (book.pdf_path ? "PDF book" : "Created in I|ONE") + " • " + (book.active ? "Published" : "Revoked");
      kind.style.cssText = "font-size:11px;color:#9dbdaf;";
      const sales = document.createElement("div");
      sales.style.cssText = "display:grid;gap:4px;padding:10px;border:1px solid #285342;border-radius:10px;background:#071a13;font-size:11px;line-height:1.45;color:#c8e9db;";
      const salesCount = Number(book.sales_count || 0);
      sales.innerHTML = "<strong style='font-size:12px;color:#8df2c0'>" + salesCount.toLocaleString("en-US") + " confirmed sale" + (salesCount === 1 ? "" : "s") + "</strong><span>Gross sales: " + formatTzs(book.sales_gross_tzs) + "</span><span>Author share: " + formatTzs(book.author_earnings_tzs) + "</span>";
      const authorNameInput = document.createElement("input"); authorNameInput.type = "text"; authorNameInput.maxLength = 160; authorNameInput.value = String(book.author_name || ""); authorNameInput.placeholder = "Author name";
      authorNameInput.style.cssText = "width:100%;box-sizing:border-box;padding:10px;border:1px solid #31594c;border-radius:9px;background:#07140f;color:#fff;";
      const storyInput = document.createElement("textarea"); storyInput.maxLength = 900; storyInput.rows = 4; storyInput.value = String(book.book_story || ""); storyInput.placeholder = "Homepage Book Story (optional)"; storyInput.style.cssText = "width:100%;box-sizing:border-box;padding:10px;border:1px solid #31594c;border-radius:9px;background:#07140f;color:#fff;resize:vertical;";
      const saveInsight = document.createElement("button"); saveInsight.type = "button"; saveInsight.textContent = "SAVE AUTHOR DETAILS";
      saveInsight.style.cssText = "padding:10px 12px;border:1px solid #2a6b54;border-radius:9px;background:#102a20;color:#bffff0;font-weight:900;font-size:11px;";
      saveInsight.onclick = async () => {
        const nextAuthor = authorNameInput.value.trim(), nextStory = storyInput.value.trim().slice(0,900);
        if (!nextAuthor) { status.textContent = "Enter the author's name."; authorNameInput.focus(); return; }
        saveInsight.disabled = true; saveInsight.textContent = "SAVING…";
        try {
          const session = await ensureHeavensAnonymousSession();
          if (!session?.user?.id) throw new Error("Please reconnect before saving book details.");
          const saved = await heavensSupabase.from("heavens_books").update({ author_name: nextAuthor, book_story: nextStory }).eq("id", String(book.id)).eq("author_id", String(session.user.id)).select("id").single();
          if (saved.error) throw saved.error;
          book.author_name = nextAuthor; book.book_story = nextStory;
          status.textContent = "Author name and Book Story saved for “" + String(book.title || "your book") + "”.";
          saveInsight.textContent = "SAVED";
        } catch (error) {
          status.textContent = error && error.message ? error.message : "Could not save author details.";
          saveInsight.textContent = "SAVE AUTHOR DETAILS";
        } finally { saveInsight.disabled = false; }
      };
      const controls = document.createElement("div"); controls.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;align-items:center;";
      const price = document.createElement("input"); price.type = "number"; price.min = "0"; price.step = "1"; price.inputMode = "numeric"; price.value = String(Number(book.price || 0));
      price.setAttribute("aria-label", "Price in TZS"); price.style.cssText = "width:125px;max-width:42%;padding:10px;border-radius:9px;border:1px solid #31594c;background:#07140f;color:#fff;box-sizing:border-box;";
      const priceLabel = document.createElement("span"); priceLabel.textContent = "TZS"; priceLabel.style.cssText = "font-size:11px;color:#9dbdaf;margin-left:-3px;";
      const paidLabel = document.createElement("label"); paidLabel.style.cssText = "display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800;";
      const paidToggle = document.createElement("input"); paidToggle.type = "checkbox"; paidToggle.checked = book.payment_required !== false; paidToggle.style.cssText = "width:18px;height:18px;accent-color:#00c995;";
      const paidText = document.createElement("span"); paidText.textContent = paidToggle.checked ? "PAYMENT ON" : "FREE TO READ";
      paidToggle.onchange = () => { paidText.textContent = paidToggle.checked ? "PAYMENT ON" : "FREE TO READ"; };
      paidLabel.append(paidToggle, paidText); controls.append(price, priceLabel, paidLabel);
      const actions = document.createElement("div"); actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;";
      const requestAudio = document.createElement("button"); requestAudio.type = "button"; requestAudio.textContent = "REQUEST NARRATION";
      requestAudio.style.cssText = "padding:10px 12px;border:1px solid #2a6b54;border-radius:9px;background:#102a20;color:#bffff0;font-weight:900;font-size:11px;";
      requestAudio.onclick = async () => {
        requestAudio.disabled = true; requestAudio.textContent = "SENDING…";
        try {
          const allInsights = [["INSIGHT 01",book.book_insight],["INSIGHT 02",book.book_insight_2],["INSIGHT 03",book.book_insight_3]].filter(([label,value])=>String(value||"").trim()).map(([label,value])=>label+"\n"+String(value).trim()).join("\n\n");
          const result = await heavensSupabase.functions.invoke("book-narration-manage", { body: { action: "request", book_id: String(book.id), author_name: String(book.author_name || ""), book_insight: allInsights || String(book.book_insight || "") } });
          if (result.error || !result.data || !result.data.success) throw new Error((result.data && result.data.error) || "Could not request narration.");
          requestAudio.textContent = result.data.already_requested ? "REQUEST ALREADY SENT" : "REQUEST SENT";
          status.textContent = "Narration request submitted for “" + String(book.title || "your book") + "”. Authority Press will review the author name and insight.";
        } catch (error) {
          status.textContent = error && error.message ? error.message : "Could not request narration.";
          requestAudio.disabled = false; requestAudio.textContent = "REQUEST NARRATION";
        }
      };
      const save = document.createElement("button"); save.type = "button"; save.textContent = "SAVE PRICE & ACCESS";
      save.style.cssText = "padding:10px 12px;border:0;border-radius:9px;background:#00c995;color:#05251b;font-weight:900;font-size:11px;";
      const revoke = document.createElement("button"); revoke.type = "button"; revoke.textContent = "REVOKE & DELETE";
      revoke.style.cssText = "padding:10px 12px;border:1px solid #a84444;border-radius:9px;background:#321515;color:#ffe4e4;font-weight:900;font-size:11px;";
      save.onclick = async () => {
        const nextPrice = Number(price.value);
        if (!Number.isInteger(nextPrice) || nextPrice < 0) { status.textContent = "Enter a whole-number price of 0 TZS or more."; price.focus(); return; }
        if (paidToggle.checked && nextPrice <= 0) { status.textContent = "Set a price above 0 TZS before turning payment on."; price.focus(); return; }
        save.disabled = true; save.textContent = "SAVING…";
        try {
          const result = await heavensSupabase.functions.invoke("book-library-manage", { body: { action: "update", book_id: String(book.id), price: nextPrice, payment_required: paidToggle.checked } });
          if (result.error || !result.data || !result.data.success) throw new Error((result.data && result.data.error) || "Could not save the book settings.");
          book.price = nextPrice; book.payment_required = paidToggle.checked;
          status.textContent = "Saved. Existing purchases remain saved.";
          const liveStore = document.getElementById("heavensBookstore");
          if (liveStore) {
            liveStore.querySelectorAll(".hb-card").forEach(liveCard => {
              if (String(liveCard.dataset.bookId || "") !== "HB-SERVER-" + String(book.id)) return;
              const priceNode = liveCard.querySelector(".hb-price");
              if (priceNode) priceNode.textContent = nextPrice > 0 ? "TZS " + nextPrice.toLocaleString() : "FREE";
              const lock = liveCard.querySelector(".hb-lock");
              if (lock && !paidToggle.checked) lock.textContent = "Free to read";
              const button = liveCard.querySelector(".hb-btn:not(.hb-check-payment)");
              if (button && !paidToggle.checked) { button.textContent = "READ"; button.classList.remove("pay"); button.classList.add("read"); }
            });
          }
          save.textContent = "SAVED";
        } catch (error) {
          status.textContent = error && error.message ? error.message : "Could not save this book.";
          save.textContent = "SAVE PRICE & ACCESS";
        } finally { save.disabled = false; }
      };
      revoke.onclick = async () => {
        if (!confirm("Permanently delete " + String(book.title || "this book") + " from Explore and Supabase? Payment and access records will also be deleted. This cannot be undone.")) return;
        revoke.disabled = true; revoke.textContent = "DELETING…";
        try {
          const result = await heavensSupabase.functions.invoke("book-library-manage", { body: { action: "delete", book_id: String(book.id) } });
          if (result.error || !result.data || !result.data.success) throw new Error((result.data && result.data.error) || "Could not delete this book.");
          removeExploreCard(book.id); card.remove();
          status.textContent = result.data.warning || "Book permanently deleted from the public library and database.";
          if (!list.children.length) { const empty = document.createElement("div"); empty.textContent = "You have no published books in this author account."; empty.style.color = "#9dbdaf"; list.appendChild(empty); }
        } catch (error) {
          status.textContent = error && error.message ? error.message : "Could not delete this book.";
          revoke.disabled = false; revoke.textContent = "REVOKE & DELETE";
        }
      };
      actions.append(save, revoke);
      details.append(title, kind, sales, authorNameInput, storyInput, saveInsight, controls, actions, requestAudio); card.append(cover, details);
      return card;
    };

    (async () => {
      try {
        const result = await heavensSupabase.functions.invoke("book-library-manage", { body: { action: "my_books" } });
        if (result.error || !result.data || !result.data.success) throw new Error((result.data && result.data.error) || "Could not load your published books.");
        const books = Array.isArray(result.data.books) ? result.data.books : [];
        const totals = result.data.sales_summary || {};
        const lifetimeBooks = Math.max(Number(result.data.lifetime_books_published || 0), books.length);
        summary.style.display = "grid";
        summary.innerHTML = [
          ["LIFETIME BOOKS", lifetimeBooks.toLocaleString("en-US")],
          ["CONFIRMED SALES", Number(totals.sales_count || 0).toLocaleString("en-US")],
          ["AUTHOR EARNINGS", formatTzs(totals.author_earnings_tzs)]
        ].map(([label, value]) => "<div style='min-width:0;padding:10px 8px;border:1px solid #285342;border-radius:10px;background:#0b2118;text-align:center'><div style='font-size:9px;font-weight:800;letter-spacing:.4px;color:#9dbdaf'>" + label + "</div><div style='margin-top:5px;font-size:13px;font-weight:900;color:#8df2c0;overflow-wrap:anywhere'>" + value + "</div></div>").join("");
        if (books.length) {
          try {
            const meta = await heavensSupabase.from("heavens_books").select("id,author_name,book_insight,book_insight_2,book_insight_3").in("id", books.map(book => String(book.id)));
            if (!meta.error && Array.isArray(meta.data)) {
              const byId = new Map(meta.data.map(row => [String(row.id), row]));
              books.forEach(book => { const row = byId.get(String(book.id)); if (row) { book.author_name = row.author_name || ""; book.book_insight = row.book_insight || ""; book.book_insight_2 = row.book_insight_2 || ""; book.book_insight_3 = row.book_insight_3 || ""; } });
            }
          } catch (metaError) { console.warn("Book insight metadata could not be loaded:", metaError); }
        }
        list.replaceChildren();
        if (!books.length) {
          status.textContent = lifetimeBooks
            ? "Your lifetime record shows " + lifetimeBooks + " previously published book" + (lifetimeBooks === 1 ? "" : "s") + ". No current book listings are available."
            : "No books are published under this author account yet.";
          return;
        }
        status.textContent = lifetimeBooks + " book" + (lifetimeBooks === 1 ? "" : "s") + " in your lifetime publishing record • " + Number(totals.sales_count || 0).toLocaleString("en-US") + " confirmed sales across all recorded books. Sales and earnings remain recorded across package renewals.";
        books.forEach(book => list.appendChild(createBookCard(book)));
      } catch (error) {
        status.textContent = error && error.message ? error.message : "Could not load your published books. Reopen the panel and try again.";
      }
    })();
  };

  window.openBookToPdfPanel = function openBookToPdfPanel() {
    const old = document.getElementById("bookToPdfPanel");
    if (old) { old.remove(); return; }

    const panel = document.createElement("div");
    panel.id = "bookToPdfPanel";
    panel.style.cssText = "position:fixed;inset:0;z-index:2147482500;background:rgba(0,0,0,.76);display:flex;align-items:center;justify-content:center;padding:16px;";
    panel.innerHTML = `
      <section style="width:min(100%,440px);max-height:90dvh;overflow:auto;background:#0b1714;color:#f2fff9;border:1px solid #285447;border-radius:18px;padding:20px;box-shadow:0 20px 70px #0009;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px;"><div style="font-size:20px;font-weight:800;">Book to PDF</div><button type="button" onclick="openMyPublishedBooksPanel()" style="border:1px solid #31594c;background:#173529;color:#eafff8;border-radius:9px;padding:8px;font-size:11px;font-weight:800;">MY BOOKS</button><button type="button" id="b2pClose" aria-label="Close" style="border:0;background:#19342c;color:#fff;border-radius:10px;width:36px;height:36px;font-size:22px;">×</button></div>
        <p style="margin:0 0 16px;color:#a9c9bd;font-size:13px;line-height:1.5;">Publish a finished PDF in the existing Explore bookstore. The PDF is stored privately.</p>
        <label style="display:block;font-size:12px;color:#b9d7cc;margin:12px 0 6px;">BOOK TITLE</label><input id="b2pTitle" maxlength="160" placeholder="Enter book title" style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #31594c;background:#10231d;color:#fff;">
        <label style="display:block;font-size:12px;color:#b9d7cc;margin:12px 0 6px;">AUTHOR NAME</label><input id="b2pAuthorName" maxlength="160" placeholder="Name of the person who wrote this book" style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #31594c;background:#10231d;color:#fff;">

        <label style="display:block;font-size:12px;color:#e2c27e;font-weight:800;margin:12px 0 6px;">BOOK STORY • HOMEPAGE BILLBOARD (OPTIONAL)</label><textarea id="b2pStory" maxlength="900" rows="4" placeholder="Short story about this book. Rotates silently on the homepage every 15 seconds; touch the frame to read." style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #8b7044;background:#10231d;color:#fff;resize:vertical;"></textarea>
        <label style="display:block;font-size:12px;color:#b9d7cc;margin:12px 0 6px;">CATEGORY</label><select id="b2pCategory" style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #31594c;background:#10231d;color:#fff;"><option>SERMONS</option><option>BIBLE</option><option>PRAYER</option><option>TEACHING</option><option>WORSHIP</option><option>PROPHECY</option><option>SPIRITUAL GROWTH</option></select>
        <label style="display:block;font-size:12px;color:#b9d7cc;margin:12px 0 6px;">PRICE (TZS)</label><input id="b2pPrice" type="number" min="1" step="1" inputmode="numeric" placeholder="e.g. 2500" style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #31594c;background:#10231d;color:#fff;">
        <label style="display:block;font-size:12px;color:#b9d7cc;margin:12px 0 6px;">FRONT COVER IMAGE (OPTIONAL)</label><input id="b2pCover" type="file" accept="image/*" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px dashed #31594c;background:#10231d;color:#d9eee5;"><div id="b2pCoverPreview" style="display:none;margin-top:9px;max-width:150px;aspect-ratio:3/4;overflow:hidden;border-radius:10px;border:1px solid #31594c;"></div><div style="margin-top:15px;padding:12px;border:1px solid #31594c;border-radius:12px;background:#0e211b;"><label style="display:block;font-size:12px;color:#b9d7cc;margin:0 0 7px;">UPDATE COVER FOR AN EXISTING PDF BOOK</label><select id="b2pExistingBook" style="width:100%;box-sizing:border-box;padding:11px;border-radius:9px;border:1px solid #31594c;background:#10231d;color:#fff;"><option value="">Loading your published PDF books…</option></select><button id="b2pUpdateCover" type="button" style="width:100%;margin-top:9px;padding:11px;border:1px solid #2a6b54;border-radius:9px;background:#163c2f;color:#dffff2;font-weight:800;">UPDATE COVER ONLY</button><div style="font-size:11px;color:#9dbdaf;line-height:1.45;margin-top:7px;">Choose a book you already published and upload its new front cover above. Its PDF, title, price, and payment records will stay unchanged.</div></div><label style="display:block;font-size:12px;color:#b9d7cc;margin:12px 0 6px;">PDF FILE (MAX 50 MB)</label><input id="b2pFile" type="file" accept="application/pdf,.pdf" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px dashed #31594c;background:#10231d;color:#d9eee5;">
        <div id="b2pFileInfo" style="font-size:12px;color:#a9c9bd;min-height:18px;margin-top:7px;">Choose a finished PDF from your device.</div><div id="b2pStatus" role="status" style="font-size:13px;color:#bfe8d7;margin-top:12px;line-height:1.5;"></div>
        <button id="b2pPublish" type="button" style="width:100%;margin-top:16px;padding:13px;border:0;border-radius:11px;background:#00c995;color:#04251b;font-weight:800;font-size:15px;">PUBLISH BOOK</button>
      </section>`;
    document.body.appendChild(panel);

    const close = () => panel.remove();
    panel.querySelector("#b2pClose").onclick = close;
    panel.addEventListener("click", e => { if (e.target === panel) close(); });
    const fileInput = panel.querySelector("#b2pFile");
    const coverInput = panel.querySelector("#b2pCover");
    const coverPreview = panel.querySelector("#b2pCoverPreview");
    const existingBookSelect = panel.querySelector("#b2pExistingBook");
    const updateCoverButton = panel.querySelector("#b2pUpdateCover");
    const info = panel.querySelector("#b2pFileInfo");
    const status = panel.querySelector("#b2pStatus");
    const publish = panel.querySelector("#b2pPublish");
    let pendingPdfUpload = null;

    (async () => {
      try {
        const session = await ensureHeavensAnonymousSession();
        if (!session || !session.user) throw new Error("Please reconnect to load your published books.");
        const { data, error } = await heavensSupabase
          .from("heavens_books")
          .select("id,title,pdf_path,created_at,author_id")
          .eq("active", true)
          .not("pdf_path", "is", null)
          .order("created_at", { ascending: false });
        if (error) throw error;
        existingBookSelect.innerHTML = '<option value="">Choose an existing PDF book…</option>';
        (data || []).forEach(item => {
          const option = document.createElement("option");
          option.value = String(item.id);
          option.textContent = String(item.title || "Untitled PDF book") + (item.author_id === session.user.id ? " — YOUR BOOK" : "");
          if (item.author_id !== session.user.id) option.disabled = true;
          existingBookSelect.appendChild(option);
        });
        if (!data || !data.length) {
          existingBookSelect.innerHTML = '<option value="">No published PDF books found</option>';
        }
      } catch (error) {
        console.warn("Could not load existing PDF books for cover updates:", error);
        existingBookSelect.innerHTML = '<option value="">Could not load existing PDF books</option>';
      }
    })();

    updateCoverButton.onclick = async () => {
      const bookId = existingBookSelect.value;
      const coverFile = coverInput.files && coverInput.files[0];
      if (!bookId) { status.textContent = "Choose one of your existing PDF books first."; return; }
      if (!coverFile) { status.textContent = "Upload the new front cover image above first."; coverInput.focus(); return; }
      if (!coverFile.type || !coverFile.type.startsWith("image/")) { status.textContent = "Please choose a valid front cover image."; return; }
      if (coverFile.size > 15 * 1024 * 1024) { status.textContent = "The cover image must be 15 MB or smaller."; return; }
      updateCoverButton.disabled = true;
      updateCoverButton.style.opacity = ".65";
      try {
        status.textContent = "Preparing the new cover…";
        const frontCover = await compressFrontCover(coverFile);
        if (!frontCover) throw new Error("Could not process the cover image. Please choose another image.");
        const session = await ensureHeavensAnonymousSession();
        if (!session || !session.user) throw new Error("Please reconnect before updating the cover.");
        status.textContent = "Updating the existing book cover…";
        const { data, error } = await heavensSupabase
          .from("heavens_books")
          .update({ front_cover: frontCover })
          .eq("id", bookId)
          .eq("author_id", session.user.id)
          .not("pdf_path", "is", null)
          .select("id")
          .single();
        if (error) throw error;
        if (!data) throw new Error("No matching book was updated. Please choose one of your own PDF books.");
        status.textContent = "Front cover updated. The book's PDF, price, and payment records are unchanged.";
        updateCoverButton.textContent = "COVER UPDATED";
      } catch (error) {
        console.error("Existing PDF cover update failed:", error);
        status.textContent = error && error.message ? error.message : "Could not update this cover. Please try again.";
        updateCoverButton.disabled = false;
        updateCoverButton.style.opacity = "1";
      }
    };

    coverInput.onchange = () => {
      const cover = coverInput.files && coverInput.files[0];
      coverPreview.innerHTML = "";
      coverPreview.style.display = cover ? "block" : "none";
      if (!cover) return;
      if (!cover.type || !cover.type.startsWith("image/")) {
        status.textContent = "Please choose a valid image for the front cover.";
        coverInput.value = "";
        coverPreview.style.display = "none";
        return;
      }
      if (cover.size > 15 * 1024 * 1024) {
        status.textContent = "The cover image must be 15 MB or smaller.";
        coverInput.value = "";
        coverPreview.style.display = "none";
        return;
      }
      const img = document.createElement("img");
      img.alt = "Front cover preview";
      img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;";
      img.src = URL.createObjectURL(cover);
      img.onload = () => URL.revokeObjectURL(img.src);
      coverPreview.appendChild(img);
      status.textContent = "";
    };

    fileInput.onchange = () => {
      const file = fileInput.files && fileInput.files[0];
      info.textContent = file ? file.name + " • " + (file.size / 1048576).toFixed(2) + " MB" : "Choose a finished PDF from your device.";
      if (file && (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf"))) status.textContent = "Please choose a valid PDF file.";
      else if (file && file.size > 50 * 1024 * 1024) status.textContent = "This file is over the 50 MB limit.";
      else status.textContent = "";
    };

    publish.onclick = async () => {
      const title = panel.querySelector("#b2pTitle").value.trim();
      const category = panel.querySelector("#b2pCategory").value;
      const authorName = panel.querySelector("#b2pAuthorName").value.trim();
      const bookStory = panel.querySelector("#b2pStory").value.trim().slice(0,900);
      const price = Number(panel.querySelector("#b2pPrice").value.trim());
      const file = fileInput.files && fileInput.files[0];
      const coverFile = coverInput.files && coverInput.files[0];
      if (!authorName) { status.textContent = "Enter the author's name."; panel.querySelector("#b2pAuthorName").focus(); return; }
      if (!title) { status.textContent = "Enter the book title."; panel.querySelector("#b2pTitle").focus(); return; }
      if (!Number.isInteger(price) || price <= 0) { status.textContent = "Enter a whole-number price in TZS."; panel.querySelector("#b2pPrice").focus(); return; }
      if (coverFile && (!coverFile.type || !coverFile.type.startsWith("image/"))) { status.textContent = "Please choose a valid front cover image."; return; }
      if (coverFile && coverFile.size > 15 * 1024 * 1024) { status.textContent = "The cover image must be 15 MB or smaller."; return; }
      if (!file) { status.textContent = "Choose a PDF file first."; return; }
      if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) { status.textContent = "Only PDF files are accepted."; return; }
      if (file.size > 50 * 1024 * 1024) { status.textContent = "This PDF is over the 50 MB limit."; return; }

      publish.disabled = true; publish.style.opacity = ".65"; status.textContent = coverFile ? "Preparing the front cover…" : "Using the first page of your PDF as the book cover…";
      let path = "";
      let frontCover = "";
      let pdfCoverPage = false;
      let published = false;
      try {
        frontCover = coverFile ? await compressFrontCover(coverFile) : await coverFromPdfFirstPage(file);
        pdfCoverPage = !coverFile && !!frontCover;
        if (!frontCover) throw new Error("A separate front-cover image is needed because the first PDF page does not look like a cover. Upload the cover image and publish again.");
        status.textContent = "Preparing secure upload…";
        const session = await ensureHeavensAnonymousSession();
        if (!session || !session.user || !session.user.id) throw new Error("Please reconnect before publishing.");
        const random = window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2);
        if (pendingPdfUpload && pendingPdfUpload.file === file && pendingPdfUpload.ownerId === session.user.id) {
          path = pendingPdfUpload.path;
          status.textContent = "PDF already uploaded securely. Completing your book listing…";
        } else {
          path = session.user.id + "/" + random + ".pdf";
          status.textContent = file.size > 6 * 1024 * 1024 ? "Starting resumable secure upload…" : "Uploading PDF securely…";
          const uploaded = await uploadBookPdf(file, path, session, (percent, bytesUploaded, bytesTotal) => {
            const doneMb = (bytesUploaded / 1048576).toFixed(1);
            const totalMb = (bytesTotal / 1048576).toFixed(1);
            status.textContent = "Uploading PDF securely… " + percent + "% (" + doneMb + " / " + totalMb + " MB)";
          });
          if (uploaded.error) throw uploaded.error;
          pendingPdfUpload = { file, path, ownerId: session.user.id };
        }

        status.textContent = "PDF uploaded securely. Saving the book listing…";
        const publishResult = await heavensSupabase.functions.invoke("book-library-manage", { body: {
          action: "publish", title, category, price, author_name: authorName,
          book_story: bookStory, front_cover: frontCover, pdf_path: path, pdf_cover_page: pdfCoverPage,
          bookshop_ids: Array.isArray(window.__ioneSelectedBookshopIds) ? window.__ioneSelectedBookshopIds : [],
          hardcover_price_tzs: Number(window.__ioneHardcoverConfig?.price || 0),
          hardcover_shops: window.__ioneHardcoverConfig?.shops || {}
        }});
        if (publishResult.error || !publishResult.data || !publishResult.data.success || !publishResult.data.book) {
          throw new Error((publishResult.data && publishResult.data.error) || (publishResult.error && publishResult.error.message) || "The PDF uploaded, but the book listing could not be saved. Please retry Publish Book.");
        }
        published = true;
        pendingPdfUpload = null;

        const row = publishResult.data.book;
        const book = {
          id: "HB-SERVER-" + row.id, supabaseId: row.id, title: row.title,
          category: row.category, price: Number(row.price), currency: row.currency || "TZS",
          contents: "", authorName: row.author_name || authorName, bookInsight: row.book_insight || bookInsight, bookInsight2: row.book_insight_2 || bookInsight2, bookInsight3: row.book_insight_3 || bookInsight3, bookStory: row.book_story || bookStory, narrationPath: "", frontCover: row.front_cover || frontCover, backCover: "", pdfPath: row.pdf_path,
          pdfCoverPage: row.pdf_cover_page === true, chapters: [], paymentRequired: row.payment_required !== false, isAuthor: true,
          date: row.created_at ? new Date(row.created_at).toLocaleDateString() : ""
        };
        status.textContent = "Published successfully. Your PDF is now listed in Explore.";
        publish.textContent = "PUBLISHED";
        setTimeout(close, 1200);
      } catch (error) {
        console.error("Book to PDF publish failed:", error);
        if (path && !published && !pendingPdfUpload) {
          try { await heavensSupabase.storage.from("paid-book-pdfs").remove([path]); }
          catch (cleanupError) { console.warn("Could not clean up incomplete PDF upload:", cleanupError); }
        }
        status.textContent = error && error.message ? error.message : "Could not publish this PDF. Please try again.";
        publish.disabled = false; publish.style.opacity = "1";
      }
    };
  };


  async function coverFromPdfFirstPage(file) {
    const pdfjs = await loadPdfJs();
    const buffer = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
    try {
      const page = await doc.getPage(1);
      const textContent = await page.getTextContent();
      const textItems = Array.isArray(textContent.items) ? textContent.items : [];
      const characterCount = textItems.reduce((sum, item) => sum + String(item.str || "").trim().length, 0);
      const operators = await page.getOperatorList();
      const imageOps = new Set([
        pdfjs.OPS.paintImageXObject,
        pdfjs.OPS.paintInlineImageXObject,
        pdfjs.OPS.paintJpegXObject,
        pdfjs.OPS.paintImageMaskXObject,
        pdfjs.OPS.paintImageMaskXObjectGroup
      ].filter(value => value !== undefined));
      const hasImage = Array.isArray(operators.fnArray) && operators.fnArray.some(op => imageOps.has(op));
      // A cover usually has a sparse title/layout or a large image. Dense first pages are treated as body text.
      const likelyCover = (textItems.length <= 28 && characterCount > 0 && characterCount <= 520)
        || (hasImage && textItems.length <= 55 && characterCount <= 900);
      if (!likelyCover) return "";
      const original = page.getViewport({ scale: 1 });
      const scale = Math.min(1.25, 900 / Math.max(1, original.width));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) throw new Error("Cover image processing is unavailable.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      return canvas.toDataURL("image/jpeg", 0.82);
    } finally {
      try { await doc.destroy(); } catch (_) {}
    }
  }

  let pdfJsLoadPromise = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfJsLoadPromise) return pdfJsLoadPromise;
    pdfJsLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      script.crossOrigin = "anonymous";
      script.async = true;
      script.onload = () => {
        if (!window.pdfjsLib) return reject(new Error("The book reader library did not load."));
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        resolve(window.pdfjsLib);
      };
      script.onerror = () => reject(new Error("Could not load the interactive book reader. Check your internet connection and try again."));
      document.head.appendChild(script);
    });
    return pdfJsLoadPromise;
  }

  window.openPaidPdfReader = async function openPaidPdfReader(book) {
    const existing = document.getElementById("heavensReader");
    if (existing) existing.remove();
    let reader = null;
    let resizeHandler = null;
    let closed = false;
    let pdfSource = null;
    let bookId = "";
    try {
      bookId = String(book.supabaseId || book.id || "");
      if (!bookId) throw new Error("This book is missing its library ID.");

      // Keep READ visibly responsive while secure access and PDF.js load.
      reader = document.createElement("div");
      reader.id = "heavensReader";
      reader.style.cssText = "position:fixed;inset:0;z-index:2147482999;background:#070a0c;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;font:700 15px Arial,sans-serif;text-align:center;";
      reader.innerHTML = '<div style="display:grid;gap:18px;justify-items:center;"><div id="ionePdfOpeningStatus"></div><button id="ionePdfOpeningClose" type="button" style="padding:11px 24px;border:1px solid #00eaff;border-radius:10px;background:#102027;color:#eaffff;font-weight:900;">CLOSE</button></div>';
      reader.querySelector("#ionePdfOpeningStatus").textContent = "Opening “" + String(book.title || "your book") + "”…";
      reader.querySelector("#ionePdfOpeningClose").onclick = () => {
        closed = true; reader.remove(); document.body.style.overflow = "";
        if (typeof heavensNormalizeViewport === "function") heavensNormalizeViewport();
      };
      document.body.appendChild(reader);
      document.body.style.overflow = "hidden";
      if (typeof heavensNormalizeViewport === "function") heavensNormalizeViewport();

      if (book.offlineSaved || !navigator.onLine) {
        const savedBook = window.IoneOfflineBooks && await window.IoneOfflineBooks.get(bookId);
        if (!savedBook || !savedBook.blob) {
          throw new Error("This book is not saved for offline reading yet. Connect to the internet and open it once to save it.");
        }
        if (savedBook.frontCover) book.frontCover = savedBook.frontCover;
        if (savedBook.pdfCoverPage) book.pdfCoverPage = true;
        pdfSource = { blob: savedBook.blob, offline: true };
      } else {
        const session = await ensureHeavensAnonymousSession();
        if (!session || !session.access_token) throw new Error("Please reconnect before opening this book.");
        const result = await heavensSupabase.functions.invoke("book-pdf-access", {
          body: { book_id: bookId }
        });
        if (result.error || !result.data || !result.data.success || !result.data.url) {
          console.error("Protected PDF access failed:", result.error || result.data);
          throw new Error((result.data && result.data.error) || "Payment must be confirmed by the server before this book can open.");
        }
        pdfSource = { url: result.data.url, offline: false };
        if (window.IoneOfflineBooks && typeof window.IoneOfflineBooks.saveFromUrl === "function") {
          window.IoneOfflineBooks.saveFromUrl(bookId, result.data.url, { title: book.title, frontCover: book.frontCover || "", pdfCoverPage: book.pdfCoverPage === true })
            .then(saved => console.info("I|ONE book saved for offline reading:", saved.title))
            .catch(error => console.warn("I|ONE could not save this book offline yet; it can retry the next time it is opened online.", error));
        }
      }

      const pdfjs = await loadPdfJs();
      if (closed) return;
      reader.innerHTML = `
        <div class="hr-head">
          <button class="hr-back" type="button" aria-label="Close book">×</button>
          <div class="hr-name"></div>
          <div class="hr-counter" id="hrTopCount">1 / 1</div>
        </div>
      <div id="hrVoicePanel" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:7px;padding:8px 10px;background:#0b171b;border-bottom:1px solid #29454a;color:#eafff7;font:700 11px Arial,sans-serif;">
        <button id="hrVoicePlay" type="button" style="border:1px solid #53c9b4;border-radius:9px;background:#123c36;color:#eafff7;padding:9px 12px;font-weight:900;">▶ CONTROL VOICE</button>
        <button id="hrVoiceBack" type="button" aria-label="Back 15 seconds" style="border:1px solid #45615d;border-radius:8px;background:#142421;color:#fff;padding:8px 10px;">−15s</button>
        <button id="hrVoiceForward" type="button" aria-label="Forward 15 seconds" style="border:1px solid #45615d;border-radius:8px;background:#142421;color:#fff;padding:8px 10px;">+15s</button>
        <button id="hrVoiceStop" type="button" style="border:1px solid #45615d;border-radius:8px;background:#142421;color:#fff;padding:8px 10px;">STOP</button>
        <select id="hrVoiceSpeed" aria-label="Voice playback speed" style="border:1px solid #45615d;border-radius:8px;background:#142421;color:#fff;padding:8px;"><option value="0.8">0.8×</option><option value="1" selected>1×</option><option value="1.15">1.15×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="1.75">1.75×</option><option value="2">2×</option></select>
        <span id="hrVoiceStatus" role="status" aria-live="polite" style="flex:1 1 100%;min-width:0;text-align:center;color:#a9c9c0;font-size:10px;">AI narration is ready when you press play.</span>
        <div style="display:flex;align-items:center;gap:8px;width:min(520px,100%);"><span id="hrVoiceTime" style="white-space:nowrap;font-variant-numeric:tabular-nums;">0:00 / 0:00</span><input id="hrVoiceSeek" type="range" min="0" max="0" value="0" step="0.1" aria-label="Seek narration" style="flex:1;min-width:60px;accent-color:#4ed8bb;"></div>
        <audio id="hrVoiceAudio" preload="none" style="display:none;"></audio>
      </div>
        <div class="hr-stage" id="hrStage">
          <div class="hr-reading-size" role="group" aria-label="Reading size controls"><button type="button" id="hrTextSmaller">A−</button><span id="hrTextSizeLabel">100%</span><button type="button" id="hrTextLarger">A+</button><button type="button" id="hrTextReset">RESET</button></div>
          <div class="hr-book" id="hrBook"></div>
          <div class="hr-controls">
            <button class="hr-nav" id="hrPrev" type="button" aria-label="Previous page">‹</button>
            <div class="hr-page-count" id="hrPageCount">1 / 1</div>
            <button class="hr-nav" id="hrNext" type="button" aria-label="Next page">›</button>
          </div>
        </div>`;
      // The temporary opening screen is centered with padding. Reset the live
      // reader to a true edge-to-edge column before the book layout is measured.
      reader.style.cssText = "position:fixed;inset:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;box-sizing:border-box;z-index:2147482999;background:radial-gradient(circle at 50% 42%,#263237 0,#101518 48%,#070a0c 100%);color:#171717;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;overflow:hidden;padding:0;margin:0;";
      reader.querySelector(".hr-name").textContent = String(book.title || "Untitled Book");
      document.body.style.overflow = "hidden";
      if (typeof heavensNormalizeViewport === "function") heavensNormalizeViewport();

      const bookEl = reader.querySelector("#hrBook");
      const stage = reader.querySelector("#hrStage");
      const pages = [];
      const rendered = new Map();
      let currentPage = 0, turning = false, turnTimer = null, pdfDocument = null;
      const readerZoomKey = "ione-book-reader-zoom:" + bookId;
      let readerZoom = 1;
      try { const savedZoom = Number(localStorage.getItem(readerZoomKey)); if (Number.isFinite(savedZoom) && savedZoom > 0) readerZoom = Math.max(0.8, Math.min(1.8, savedZoom)); } catch (_) {}
      const zoomLabel = reader.querySelector("#hrTextSizeLabel");
      function updateZoomLabel(){ if(zoomLabel) zoomLabel.textContent=Math.round(readerZoom*100)+"%"; }
      function rerenderCurrentPdfPage(){
        const item=pages[currentPage]; if(!item||item.kind!=="pdf")return;
        rendered.delete(item.pdfPage);
        const canvas=item.element.querySelector("canvas"),inner=item.element.querySelector(".hr-page-inner");
        if(canvas){canvas.width=1;canvas.height=1;canvas.style.width="1px";canvas.style.height="1px";}
        if(inner&&!inner.querySelector(".hr-pdf-loading")){const loading=document.createElement("div");loading.className="hr-pdf-loading";loading.textContent="Adjusting reading size…";inner.appendChild(loading);}
        renderCurrentPdfPage();
      }
      function setReaderZoom(value){
        readerZoom=Math.max(0.8,Math.min(1.8,Math.round(value*20)/20));
        try{localStorage.setItem(readerZoomKey,String(readerZoom));}catch(_){}
        updateZoomLabel();rerenderCurrentPdfPage();
      }
      reader.querySelector("#hrTextSmaller").addEventListener("click",()=>setReaderZoom(readerZoom-0.1));
      reader.querySelector("#hrTextLarger").addEventListener("click",()=>setReaderZoom(readerZoom+0.1));
      reader.querySelector("#hrTextReset").addEventListener("click",()=>setReaderZoom(1));
      updateZoomLabel();

      function addCoverPage() {
        const page = document.createElement("article");
        page.className = "hr-page hr-page-cover-wrap";
        page.style.display = "none";
        page.innerHTML = '<div class="hr-page-inner hr-cover-inner"></div>';
        const inner = page.querySelector(".hr-page-inner");
        const img = document.createElement("img");
        img.className = "hr-page-cover";
        img.alt = "Front cover";
        img.src = String(book.frontCover || "");
        img.onerror = () => {
          inner.innerHTML = "";
          inner.classList.add("hr-cover-fallback");
          const title = document.createElement("div");
          title.className = "hr-cover-fallback-title";
          title.textContent = String(book.title || "Untitled Book");
          inner.appendChild(title);
        };
        inner.appendChild(img);
        bookEl.appendChild(page);
        pages.push({ element: page, kind: "cover", pdfPage: null });
      }

      function addPdfPage(number) {
        const page = document.createElement("article");
        page.className = "hr-page hr-pdf-page";
        page.style.display = "none";
        page.innerHTML = '<div class="hr-page-inner"><canvas aria-label="Book page ' + number + '"></canvas><div class="hr-pdf-loading">Loading page…</div></div>';
        bookEl.appendChild(page);
        pages.push({ element: page, kind: "pdf", pdfPage: number });
      }

      function updateReader() {
        pages.forEach((item, index) => {
          item.element.style.display = index === currentPage ? "block" : "none";
          item.element.style.visibility = "visible";
          item.element.style.zIndex = index === currentPage ? "20" : "1";
          item.element.classList.remove("is-turning-next", "is-turning-prev");
        });
        const label = (currentPage + 1) + " / " + pages.length;
        reader.querySelector("#hrPageCount").textContent = label;
        reader.querySelector("#hrTopCount").textContent = label;
        reader.querySelector("#hrPrev").disabled = currentPage === 0;
        reader.querySelector("#hrNext").disabled = currentPage === pages.length - 1;
        renderCurrentPdfPage();
      }

      async function renderCurrentPdfPage() {
        const item = pages[currentPage];
        if (!item || item.kind !== "pdf" || rendered.has(item.pdfPage) || !pdfDocument) return;
        const pageEl = item.element;
        const canvas = pageEl.querySelector("canvas");
        const loading = pageEl.querySelector(".hr-pdf-loading");
        try {
          const pdfPage = await pdfDocument.getPage(item.pdfPage);
          if (closed || !pageEl.isConnected) return;
          const base = pdfPage.getViewport({ scale: 1 });
          const availableWidth = Math.max(1, bookEl.clientWidth - 12);
          const availableHeight = Math.max(1, bookEl.clientHeight - 12);
          const fitScale = Math.min(availableWidth / base.width, availableHeight / base.height);
          const outputScale = Math.min(window.devicePixelRatio || 1, 2);
          const viewport = pdfPage.getViewport({ scale: Math.max(0.35, fitScale * outputScale * readerZoom) });
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          canvas.style.width = Math.max(1, Math.round(viewport.width / outputScale)) + "px";
          canvas.style.height = Math.max(1, Math.round(viewport.height / outputScale)) + "px";
          await pdfPage.render({ canvasContext: canvas.getContext("2d", { alpha: false }), viewport }).promise;
          if (loading) loading.remove();
          rendered.set(item.pdfPage, true);
        } catch (error) {
          console.error("PDF page render failed:", error);
          if (loading) loading.textContent = "This page could not be rendered. Try turning away and back.";
        }
      }

      // Control Voice: generate one PDF page at a time, cache it privately, and
      // advance the visible reader in sync with the narration.
      const voicePanel = reader.querySelector("#hrVoicePanel");
      const voicePlayButton = reader.querySelector("#hrVoicePlay");
      const voiceStatus = reader.querySelector("#hrVoiceStatus");
      const voiceAudio = reader.querySelector("#hrVoiceAudio");
      const voiceSeek = reader.querySelector("#hrVoiceSeek");
      const voiceTime = reader.querySelector("#hrVoiceTime");
      let voiceSessionActive = false;
      let voicePageIndex = -1;
      let voiceLoading = false;
      let voiceRequestSerial = 0;
      const voiceFormatTime = value => {
        const seconds = Math.max(0, Math.floor(Number(value) || 0));
        return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
      };
      const voiceSetStatus = value => { if (voiceStatus) voiceStatus.textContent = value; };
      const voiceUpdateSeek = () => {
        if (!voiceAudio || !voiceSeek) return;
        const duration = Number.isFinite(voiceAudio.duration) ? voiceAudio.duration : 0;
        voiceSeek.max = String(duration);
        voiceSeek.value = String(Math.min(duration, voiceAudio.currentTime || 0));
        if (voiceTime) voiceTime.textContent = voiceFormatTime(voiceAudio.currentTime) + " / " + voiceFormatTime(duration);
      };
      function stopControlVoice(resetAudio) {
        voiceSessionActive = false;
        voiceLoading = false;
        voiceRequestSerial++;
        if (resetAudio) clearVoiceWordHighlight();
        if (voiceAudio) {
          voiceAudio.pause();
          if (resetAudio) { voiceAudio.removeAttribute("src"); voiceAudio.load(); }
        }
        if (voicePlayButton) voicePlayButton.textContent = "▶ CONTROL VOICE";
        if (resetAudio) voiceSetStatus("Narration stopped.");
      }
      function findNextVoicePage(fromIndex) {
        for (let i = Math.max(0, fromIndex); i < pages.length; i++) if (pages[i] && pages[i].kind === "pdf") return i;
        return -1;
      }
      let voicePageChunks = [];
      let voiceChunkIndex = 0;
      // Word-level reading guide. PDF text geometry is mapped over the rendered
      // page; playback progress advances the current word and preserves read words.
      let voiceWordMarkers = [];
      let voiceWordAlignment = null;
      let voiceActiveWord = -1;
      let voiceHighlightOverlay = null;
      function clearVoiceWordHighlight() {
        voiceWordMarkers = [];
        voiceWordAlignment = null;
        voiceActiveWord = -1;
        if (voiceHighlightOverlay) voiceHighlightOverlay.remove();
        voiceHighlightOverlay = null;
      }
      function buildVoiceWordHighlight(pdfPage, textContent, pageEl, pageText) {
        clearVoiceWordHighlight();
        const canvas = pageEl && pageEl.querySelector("canvas");
        const inner = pageEl && pageEl.querySelector(".hr-page-inner");
        if (!canvas || !inner || !canvas.clientWidth || !canvas.width) return;
        const base = pdfPage.getViewport({ scale: 1 });
        const availableWidth = Math.max(1, bookEl.clientWidth - 12);
        const availableHeight = Math.max(1, bookEl.clientHeight - 12);
        const fitScale = Math.min(availableWidth / base.width, availableHeight / base.height);
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale: Math.max(0.35, fitScale * outputScale * readerZoom) });
        const cssScaleX = canvas.clientWidth / Math.max(1, canvas.width);
        const cssScaleY = canvas.clientHeight / Math.max(1, canvas.height);
        const overlay = document.createElement("div");
        overlay.setAttribute("aria-hidden", "true");
        overlay.style.cssText = "position:absolute;pointer-events:none;z-index:4;left:" + canvas.offsetLeft + "px;top:" + canvas.offsetTop + "px;width:" + canvas.clientWidth + "px;height:" + canvas.clientHeight + "px;overflow:hidden;";
        inner.style.position = "relative";
        const items = (textContent.items || []).filter(item => item && typeof item.str === "string" && item.str.trim());
        let pageSearchFrom = 0;
        items.forEach(item => {
          const raw = item.str || "";
          const words = raw.match(/\S+/g) || [];
          if (!words.length) return;
          const tx = item.transform || [];
          const point = viewport.convertToViewportPoint(Number(tx[4] || 0), Number(tx[5] || 0));
          const totalWidth = Math.max(0, Number(item.width || 0) * viewport.scale * cssScaleX);
          const fontHeight = Math.max(8, Math.abs(Number(tx[3] || tx[0] || 10) * viewport.scale * cssScaleY));
          const measured = words.map(word => Math.max(1, word.length));
          const totalChars = measured.reduce((a,b)=>a+b,0) + Math.max(0, words.length-1);
          let cursor = 0;
          words.forEach(word => {
            const leftFraction = cursor / Math.max(1,totalChars);
            cursor += word.length;
            const rightFraction = cursor / Math.max(1,totalChars);
            const marker = document.createElement("span");
            marker.textContent = word;
            let pageWordStart = String(pageText || "").indexOf(word, pageSearchFrom);
            if (pageWordStart < 0) pageWordStart = String(pageText || "").indexOf(word);
            if (pageWordStart >= 0) { marker.dataset.pageStart = String(pageWordStart); marker.dataset.pageEnd = String(pageWordStart + word.length); pageSearchFrom = pageWordStart + word.length; }
            marker.style.cssText = "position:absolute;display:block;box-sizing:border-box;white-space:nowrap;overflow:hidden;border-radius:2px;background:transparent;color:transparent;left:" + (point[0]*cssScaleX + totalWidth*leftFraction) + "px;top:" + (point[1]*cssScaleY-fontHeight*0.88) + "px;width:" + Math.max(2,totalWidth*(rightFraction-leftFraction)) + "px;height:" + Math.max(8,fontHeight*1.12) + "px;";
            overlay.appendChild(marker);
            voiceWordMarkers.push(marker);
            cursor += 1;
          });
        });
        if (voiceWordMarkers.length) {
          inner.appendChild(overlay);
          voiceHighlightOverlay = overlay;
        }
      }
      function updateVoiceWordHighlight() {
        if (!voiceAudio || !voiceWordMarkers.length || !voiceWordAlignment || !Number.isFinite(voiceAudio.currentTime)) return;
        const chunkOffset = voicePageChunks.slice(0, voiceChunkIndex).reduce((sum, chunk) => sum + chunk.length + 1, 0);
        const chars = Array.isArray(voiceWordAlignment.characters) ? voiceWordAlignment.characters : [];
        const starts = Array.isArray(voiceWordAlignment.character_start_times_seconds) ? voiceWordAlignment.character_start_times_seconds : [];
        const ends = Array.isArray(voiceWordAlignment.character_end_times_seconds) ? voiceWordAlignment.character_end_times_seconds : [];
        if (!chars.length || starts.length !== chars.length || ends.length !== chars.length) return;
        const timedWords = voiceWordMarkers.map(marker => {
          const pageStart = Number(marker.dataset.pageStart), pageEnd = Number(marker.dataset.pageEnd);
          if (!Number.isFinite(pageStart) || !Number.isFinite(pageEnd)) return null;
          const localStart = pageStart - chunkOffset, localEnd = pageEnd - chunkOffset;
          if (localEnd <= 0 || localStart >= chars.length) return null;
          let first = -1, last = -1;
          for (let i = Math.max(0, localStart); i < Math.min(chars.length, localEnd); i++) {
            if (!/\s/.test(chars[i])) { if (first < 0) first = i; last = i; }
          }
          return first < 0 ? null : { start: Number(starts[first]), end: Number(ends[last]) };
        });
        let active = -1;
        for (let i = 0; i < timedWords.length; i++) {
          const timing = timedWords[i];
          if (timing && voiceAudio.currentTime >= timing.start && voiceAudio.currentTime <= timing.end + 0.04) { active = i; break; }
        }
        if (active < 0) for (let i = timedWords.length - 1; i >= 0; i--) {
          if (timedWords[i] && voiceAudio.currentTime > timedWords[i].end) { active = i; break; }
        }
        if (active === voiceActiveWord) return;
        voiceActiveWord = active;
        voiceWordMarkers.forEach((marker, i) => {
          const timing = timedWords[i];
          const completedEarlierChunk = Number(marker.dataset.pageEnd) <= chunkOffset;
          const isRead = completedEarlierChunk || (!!timing && active >= 0 && i < active);
          const isCurrent = !!timing && i === active;
          marker.style.background = isRead ? "rgba(43,205,143,.48)" : isCurrent ? "rgba(255,211,64,.88)" : "transparent";
          marker.style.outline = isCurrent ? "1px solid rgba(255,235,140,.95)" : "none";
        });
      }
      function splitVoiceText(text, maxLength) {
        const words = String(text || "").trim().split(/\s+/);
        const chunks = [];
        let current = "";
        for (const word of words) {
          if (!word) continue;
          if (word.length > maxLength) {
            if (current) { chunks.push(current); current = ""; }
            for (let offset = 0; offset < word.length; offset += maxLength) chunks.push(word.slice(offset, offset + maxLength));
          } else if (!current) current = word;
          else if ((current + " " + word).length <= maxLength) current += " " + word;
          else { chunks.push(current); current = word; }
        }
        if (current) chunks.push(current);
        return chunks;
      }
      async function playControlVoiceChunk(requestSerial) {
        if (!voiceSessionActive || requestSerial !== voiceRequestSerial || closed) return;
        const pageNumber = pages[voicePageIndex].pdfPage;
        const chunkText = voicePageChunks[voiceChunkIndex];
        voiceLoading = true;
        voiceSetStatus("Preparing narration for page " + pageNumber + " • part " + (voiceChunkIndex + 1) + " of " + voicePageChunks.length + "…");
        let result;
        for (let attempt = 0; attempt < 12; attempt++) {
          if (!voiceSessionActive || requestSerial !== voiceRequestSerial || closed) return;
          result = await heavensSupabase.functions.invoke("book-control-voice", {
            body: { book_id: bookId, page_number: pageNumber, text: chunkText }
          });
          if (result.error || !result.data) throw new Error((result.data && result.data.error) || (result.error && result.error.message) || "Could not prepare Control Voice.");
          if (!result.data.pending) break;
          voiceSetStatus("Preparing narration for page " + pageNumber + " • part " + (voiceChunkIndex + 1) + "…");
          await new Promise(resolve => setTimeout(resolve, 1200));
        }
        if (!result || !result.data || result.data.pending || !result.data.url) throw new Error("Narration is taking longer than expected. Press play to try again.");
        if (!voiceSessionActive || requestSerial !== voiceRequestSerial || closed) return;
        voiceAudio.pause();
        voiceAudio.src = result.data.url;
        voiceWordAlignment = result.data.alignment || null;
        voiceActiveWord = -1;
        voiceAudio.playbackRate = Number(reader.querySelector("#hrVoiceSpeed").value || 1);
        voiceAudio.load();
        await voiceAudio.play();
        voiceLoading = false;
        voicePlayButton.textContent = "Ⅱ PAUSE";
        voiceSetStatus((result.data.cached ? "Saved narration" : "Narration ready") + " • " + (result.data.language === "sw" ? "Kiswahili" : "English") + " • Page " + pageNumber + (voicePageChunks.length > 1 ? " • Part " + (voiceChunkIndex + 1) + "/" + voicePageChunks.length : ""));
      }
      async function playControlVoicePage(pageIndex, requestSerial) {
        if (!voiceSessionActive || requestSerial !== voiceRequestSerial || closed) return;
        const nextIndex = findNextVoicePage(pageIndex);
        if (nextIndex < 0) {
          stopControlVoice(false);
          voiceSetStatus("You have reached the end of this book.");
          return;
        }
        voicePageIndex = nextIndex;
        currentPage = nextIndex;
        updateReader();
        const pageNumber = pages[nextIndex].pdfPage;
        voiceLoading = true;
        voiceSetStatus("Preparing narration for page " + pageNumber + "…");
        try {
          const pdfPage = await pdfDocument.getPage(pageNumber);
          const content = await pdfPage.getTextContent();
          const pageText = (content.items || []).map(item => String(item.str || "")).filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
          const pageCanvas = pages[nextIndex].element.querySelector("canvas");
          // Canvas has a default intrinsic width before PDF.js finishes rendering.
          // Wait for the actual render record and visible CSS dimensions, not canvas.width alone.
          for (let wait = 0; pageCanvas && (!rendered.has(pageNumber) || !pageCanvas.clientWidth || !pageCanvas.clientHeight) && wait < 100; wait++) {
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          if (pageCanvas && rendered.has(pageNumber) && pageCanvas.clientWidth && pageCanvas.clientHeight) {
            buildVoiceWordHighlight(pdfPage, content, pages[nextIndex].element, pageText);
          } else {
            voiceSetStatus("The page is still rendering. Please wait a moment and press play again.");
            voiceLoading = false;
            return;
          }
          if (pageText.length < 20) {
            voiceSetStatus("Page " + pageNumber + " has no selectable text. Skipping to the next page…");
            voiceLoading = false;
            setTimeout(() => playControlVoicePage(nextIndex + 1, requestSerial), 250);
            return;
          }
          voicePageChunks = splitVoiceText(pageText, 2600);
          voiceChunkIndex = 0;
          await playControlVoiceChunk(requestSerial);
        } catch (error) {
          voiceLoading = false;
          stopControlVoice(false);
          voiceSetStatus(error && error.message ? error.message : "Control Voice could not play this page.");
        }
      }
      async function startControlVoice() {
        if (!pdfDocument || !pages.length) { voiceSetStatus("The book is still opening. Please wait."); return; }
        if (voiceAudio && voiceAudio.src && voiceAudio.paused && !voiceAudio.ended && !voiceLoading) {
          voiceSessionActive = true;
          try { await voiceAudio.play(); voicePlayButton.textContent = "Ⅱ PAUSE"; }
          catch (_) { voiceSetStatus("Tap play again to resume narration."); }
          return;
        }
        stopControlVoice(false);
        voiceSessionActive = true;
        const serial = ++voiceRequestSerial;
        const startIndex = findNextVoicePage(currentPage);
        if (startIndex < 0) { voiceSetStatus("No readable PDF text was found in this book."); voiceSessionActive = false; return; }
        playControlVoicePage(startIndex, serial);
      }
      voicePlayButton.onclick = () => {
        if (voiceSessionActive && voiceLoading) { stopControlVoice(false); voiceSetStatus("Narration request cancelled."); return; }
        if (voiceAudio && !voiceAudio.paused) {
          voiceAudio.pause();
          voicePlayButton.textContent = "▶ RESUME";
          voiceSetStatus("Narration paused.");
          return;
        }
        if (voiceSessionActive && voiceLoading) return;
        startControlVoice();
      };
      reader.querySelector("#hrVoiceBack").onclick = () => { if (voiceAudio && voiceAudio.src) voiceAudio.currentTime = Math.max(0, voiceAudio.currentTime - 15); };
      reader.querySelector("#hrVoiceForward").onclick = () => { if (voiceAudio && voiceAudio.src && Number.isFinite(voiceAudio.duration)) voiceAudio.currentTime = Math.min(voiceAudio.duration, voiceAudio.currentTime + 15); };
      reader.querySelector("#hrVoiceStop").onclick = () => stopControlVoice(true);
      reader.querySelector("#hrVoiceSpeed").onchange = event => { if (voiceAudio) voiceAudio.playbackRate = Number(event.target.value || 1); };
      voiceSeek.oninput = () => { if (voiceAudio && Number.isFinite(voiceAudio.duration)) voiceAudio.currentTime = Number(voiceSeek.value); };
      voiceAudio.ontimeupdate = () => { voiceUpdateSeek(); updateVoiceWordHighlight(); };
      voiceAudio.onloadedmetadata = () => { voiceUpdateSeek(); updateVoiceWordHighlight(); };
      voiceAudio.onended = () => {
        if (!voiceSessionActive) return;
        if (voiceChunkIndex + 1 < voicePageChunks.length) {
          voiceChunkIndex++;
          playControlVoiceChunk(voiceRequestSerial).catch(error => {
            voiceLoading = false;
            stopControlVoice(false);
            voiceSetStatus(error && error.message ? error.message : "Control Voice could not continue this page.");
          });
          return;
        }
        voicePlayButton.textContent = "Ⅱ PLAYING";
        voiceSetStatus("Moving to the next page…");
        setTimeout(() => playControlVoicePage(voicePageIndex + 1, voiceRequestSerial), 180);
      };
      voiceAudio.onerror = () => {
        if (voiceSessionActive) { stopControlVoice(false); voiceSetStatus("Audio could not be loaded. Check your connection and press play to retry."); }
      };
      if (book.offlineSaved || !navigator.onLine) {
        voicePlayButton.disabled = true;
        voicePlayButton.style.opacity = ".45";
        voiceSetStatus("Connect to the internet to use Control Voice.");
      }

      function turnTo(nextPage, direction) {
        if (turning || nextPage < 0 || nextPage >= pages.length || nextPage === currentPage) return;
        turning = true;
        const old = pages[currentPage].element, next = pages[nextPage].element;
        next.style.display = "block"; next.style.zIndex = "19"; old.style.zIndex = "20";
        old.classList.add(direction > 0 ? "is-turning-next" : "is-turning-prev");
        clearTimeout(turnTimer);
        turnTimer = setTimeout(() => { currentPage = nextPage; turning = false; updateReader(); }, 560);
      }
      const nextPage = () => turnTo(currentPage + 1, 1);
      const prevPage = () => turnTo(currentPage - 1, -1);
      reader.querySelector("#hrNext").onclick = event => { event.stopPropagation(); stopControlVoice(true); nextPage(); };
      reader.querySelector("#hrPrev").onclick = event => { event.stopPropagation(); stopControlVoice(true); prevPage(); };

      const closeReader = () => {
        closed = true;
        stopControlVoice(true);
        clearTimeout(turnTimer);
        if (resizeHandler) window.removeEventListener("resize", resizeHandler);
        if (resizeHandler && window.visualViewport) window.visualViewport.removeEventListener("resize", resizeHandler);
        if (pdfDocument) { try { pdfDocument.destroy(); } catch (_) {} }
        if (reader) reader.remove();
        document.body.style.overflow = "";
        if (typeof heavensNormalizeViewport === "function") heavensNormalizeViewport();
      };
      reader.querySelector(".hr-back").onclick = event => { event.stopPropagation(); closeReader(); };
      reader.tabIndex = 0;
      reader.focus();
      // Keyboard and screen gestures never change PDF pages. Only the visible
      // bottom Previous/Next controls below are allowed to call turnTo().
      reader.addEventListener("keydown", event => {
        if (event.key === "Escape") { event.preventDefault(); closeReader(); }
      });
      // Keep normal scrolling and native pinch zoom available on the page.
      stage.style.touchAction = "pan-x pan-y pinch-zoom";
      bookEl.style.touchAction = "pan-x pan-y pinch-zoom";
      reader.querySelectorAll(".hr-pdf-page .hr-page-inner").forEach(inner => {
        inner.style.touchAction = "pan-x pan-y pinch-zoom";
        inner.style.overflow = "auto";
        inner.style.webkitOverflowScrolling = "touch";
      });
      reader.addEventListener("contextmenu", event => event.preventDefault());
      reader.addEventListener("copy", event => event.preventDefault());
      reader.addEventListener("cut", event => event.preventDefault());
      reader.addEventListener("dragstart", event => event.preventDefault());
      resizeHandler = () => {
        rendered.clear();
        pages.forEach(item => {
          if (item.kind === "pdf") {
            const canvas = item.element.querySelector("canvas");
            if (canvas) { canvas.width = 0; canvas.height = 0; }
            const loading = item.element.querySelector(".hr-pdf-loading");
            if (loading && !loading.isConnected) item.element.querySelector(".hr-page-inner").appendChild(loading);
          }
        });
        renderCurrentPdfPage();
      };
      window.addEventListener("resize", resizeHandler);
      if (window.visualViewport) window.visualViewport.addEventListener("resize", resizeHandler);

      const loadingPage = document.createElement("div");
      loadingPage.className = "hr-pdf-loading";
      loadingPage.textContent = "Opening your book…";
      bookEl.appendChild(loadingPage);
      try {
        const task = pdfSource.blob
          ? pdfjs.getDocument({ data: await pdfSource.blob.arrayBuffer() })
          : pdfjs.getDocument({ url: pdfSource.url, withCredentials: false });
        pdfDocument = await task.promise;
      } finally {
        loadingPage.remove();
      }
      if (closed) return;
      if (book.frontCover) addCoverPage();
      else {
        const titlePage = document.createElement("article");
        titlePage.className = "hr-page";
        titlePage.style.display = "none";
        titlePage.innerHTML = '<div class="hr-page-inner"><div class="hr-page-subtitle">I|ONE LIBRARY</div><h1 class="hr-page-title"></h1><div class="hr-page-rule"></div></div>';
        titlePage.querySelector(".hr-page-title").textContent = String(book.title || "Untitled Book");
        bookEl.appendChild(titlePage);
        pages.push({ element: titlePage, kind: "cover", pdfPage: null });
      }
      const firstPdfPageIsCover = book.pdfCoverPage === true;
      for (let number = firstPdfPageIsCover ? 2 : 1; number <= pdfDocument.numPages; number++) addPdfPage(number);
      updateReader();
    } catch (error) {
      console.error("Could not open interactive PDF book:", error);
      if (reader) reader.remove();
      document.body.style.overflow = "";
      if (typeof heavensNormalizeViewport === "function") heavensNormalizeViewport();
      alert(error && error.message ? error.message : "Could not open this book. Please try again.");
    }
  };
})();