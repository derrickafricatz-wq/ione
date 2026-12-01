(() => {
  "use strict";
  const $ = (id, root = document) => root.querySelector("#" + id);
  const text = (value) => String(value == null ? "" : value);
  const esc = (value) => text(value);
  const style = document.createElement("style");
  style.textContent = `
    #ioneExpertOverlay{position:fixed;inset:0;z-index:100900;display:none;overflow:auto;background:#f7fbf6;color:#243b2d;padding:14px;box-sizing:border-box;font-family:Arial,sans-serif}
    #ioneExpertOverlay *{box-sizing:border-box}
    #ioneExpertOverlay .iex-shell{width:min(940px,100%);margin:0 auto;background:#fff;border:1px solid #d9e7d8;border-radius:22px;padding:clamp(16px,4vw,30px);box-shadow:0 12px 42px rgba(30,70,40,.12)}
    #ioneExpertOverlay.iex-registration-only .iex-shell>section:not(#ioneExpertRegistration){display:none!important}
    #ioneExpertOverlay.iex-registration-only .iex-top{justify-content:flex-end;border-bottom:0;padding-bottom:0;margin-bottom:8px}
    #ioneExpertOverlay.iex-registration-only .iex-top>div{display:none!important}
    #ioneExpertOverlay.iex-registration-only #ioneExpertRegistration{display:block!important;margin:0}
    #ioneExpertOverlay.iex-registration-only #ioneExpertRegistration>p{display:none!important}
    #ioneExpertOverlay .iex-top{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid #e5eee4;padding-bottom:14px;margin-bottom:16px}
    #ioneExpertOverlay .iex-kicker{font-size:11px;letter-spacing:2px;font-weight:900;color:#59805b}
    #ioneExpertOverlay h1{font-size:clamp(28px,6vw,42px);margin:10px 0;color:#23472c}
    #ioneExpertOverlay h2{font-size:19px;color:#315c39;margin:20px 0 10px}
    #ioneExpertOverlay p,#ioneExpertOverlay small{line-height:1.55;color:#607466}
    #ioneExpertOverlay .iex-card{background:#fbfdf9;border:1px solid #e0eadc;border-radius:15px;padding:14px;margin:12px 0}
    #ioneExpertOverlay .iex-form{display:grid;gap:10px}
    #ioneExpertOverlay label{display:block;font-size:12px;font-weight:800;color:#3b5a43;margin-bottom:5px}
    #ioneExpertOverlay input,#ioneExpertOverlay textarea,#ioneExpertOverlay select{width:100%;padding:11px 12px;border:1px solid #cbdcc8;border-radius:10px;background:#fff;color:#213b29;font:inherit}
    #ioneExpertOverlay textarea{min-height:90px;resize:vertical}
    #ioneExpertOverlay button,#ioneExpertOverlay .iex-button{border:1px solid #c5dcbf;border-radius:11px;background:#eaf4e4;color:#315b38;padding:11px 14px;min-height:42px;font-weight:800;cursor:pointer}
    #ioneExpertOverlay button.primary{background:#e58b55;border-color:#e58b55;color:white}
    #ioneExpertOverlay button:disabled{opacity:.55;cursor:wait}
    #ioneExpertOverlay .iex-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    #ioneExpertOverlay .iex-status{font-size:13px;color:#315b38;margin:8px 0}
    #ioneExpertOverlay .iex-status.error{color:#a12d25}
    #ioneExpertOverlay .iex-reply{border-left:3px solid #d1e6c9;padding:8px 10px;margin:8px 0;background:#f3f8f0;border-radius:0 9px 9px 0}
    #ioneExpertOverlay .iex-advice{border-left:4px solid #e6a26e}
    #ioneExpertOverlay .iex-muted{font-size:12px;color:#708173}
    #ioneExpertAuthority .iex-admin-card{border:1px solid #dce7d8;background:#fff;border-radius:12px;padding:12px;margin:10px 0}
    #ioneExpertAuthority input,#ioneExpertAuthority textarea{width:100%;padding:10px;border:1px solid #d4e1d0;border-radius:8px;margin:5px 0}
    #ioneExpertAuthority button{border:1px solid #c7dbbf;border-radius:9px;padding:9px 12px;background:#eaf4e4;color:#315b38;font-weight:800;margin:4px 4px 4px 0}
    #ioneExpertAuthority button.danger{background:#fff0ec;color:#9c332a;border-color:#e6c2ba}
    #ioneExpertAuthority,#ioneExpertAuthority *{box-sizing:border-box;min-width:0;max-width:100%}
    #ioneExpertAuthority .iex-admin-card{overflow-wrap:anywhere;word-break:break-word;color:#23372a}
    #ioneExpertAuthority .iex-admin-card p,#ioneExpertAuthority .iex-admin-replies,#ioneExpertAuthority .iex-admin-reply,#ioneExpertAuthority .iex-admin-reply div{color:#23372a!important}
    #ioneExpertAuthority .iex-admin-reply{min-height:0!important;height:auto!important;max-height:none!important;white-space:pre-wrap;overflow-wrap:anywhere;padding:12px!important}
    #ioneExpertAuthority .iex-admin-reply:empty{display:none!important}
    #ioneExpertAuthority .iex-question-details{color:#243b2d!important}
    #ioneExpertAuthority .iex-app-name{display:block;color:#173e24!important;font-size:17px;margin-bottom:8px}
    #ioneExpertAuthority .iex-app-experience{white-space:pre-wrap;line-height:1.55}
    #ioneExpertAuthority .iex-app-status{font-weight:800}
    #ioneExpertAuthority .iex-credential-preview{box-sizing:border-box;max-width:100%}
    #ioneExpertAuthority .iex-credential-link{display:inline-block;margin:8px 0;color:#174b2d!important;text-decoration:underline;overflow-wrap:anywhere}
    #ioneExpertAuthority .iex-community-question{display:block!important;visibility:visible!important;opacity:1!important;background:#fff!important;border:1px solid #b9d4b2!important;padding:16px!important}
    #ioneExpertAuthority .iex-question-label{display:block!important;font-size:11px;font-weight:900;letter-spacing:1px;color:#315b38;margin-bottom:8px}
    #ioneExpertAuthority .iex-question-title{display:block!important;visibility:visible!important;opacity:1!important;font-size:18px;line-height:1.4;font-weight:900;color:#183d22;margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere}
    #ioneExpertAuthority .iex-question-meta{display:block!important;font-size:12px;color:#526a57;margin:6px 0 12px;overflow-wrap:anywhere}
    #ioneExpertAuthority .iex-question-details{display:block!important;visibility:visible!important;opacity:1!important;color:#243b2d;background:#f5faf2;border:1px solid #dce9d6;border-radius:8px;padding:12px;margin:8px 0 14px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;min-height:36px}
    #ioneExpertAuthority input,#ioneExpertAuthority textarea,#ioneExpertAuthority select{display:block;width:100%;max-width:100%;min-width:0;box-sizing:border-box}
    #ioneExpertAuthority textarea{resize:vertical;white-space:pre-wrap;overflow-wrap:anywhere}
    #ioneExpertAuthority a{overflow-wrap:anywhere;word-break:break-word}
    #ioneExpertAuthority .iex-admin-replies{margin:10px 0;padding:10px;border:1px solid #e0eadc;border-radius:9px;background:#f7fbf6}
    #ioneExpertAuthority .iex-admin-reply{margin:7px 0;padding:8px 10px;border-left:3px solid #8ebd87;background:#fff;border-radius:0 7px 7px 0;white-space:pre-wrap;overflow-wrap:anywhere}
    #ioneExpertAuthority .iex-admin-reply strong{display:block;margin-bottom:4px;color:#315b38;font-size:12px}
  `;
  document.head.appendChild(style);

  let root;
  let expertStatus = { is_expert: false };
  let registrationOnly = false;
  function ensureOverlay() {
    if (root) return root;
    root = document.createElement("div");
    root.id = "ioneExpertOverlay";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = `
      <main class="iex-shell" role="dialog" aria-modal="true" aria-labelledby="ioneExpertTitle">
        <header class="iex-top"><div><div class="iex-kicker">I|ONE • KNOWLEDGE COMMUNITY</div><strong>Verified experts. Practical answers.</strong></div><button type="button" id="ioneExpertClose">CLOSE</button></header>
        <section><h1 id="ioneExpertTitle">I|ONE Expert</h1><p>Ask a technical question, compare practical answers from several Authority-approved experts, and read official guidance from Authority Press. Experts are verified before they can reply.</p><div id="ioneExpertStatus" class="iex-status" role="status" aria-live="polite">Loading…</div></section>
        <section class="iex-card"><h2>Ask the community</h2><form id="ioneExpertAskForm" class="iex-form">
          <div><label for="ioneExpertDisplayName">Your name / Jina lako</label><input id="ioneExpertDisplayName" maxlength="120" required placeholder="Your name / Jina lako"></div>
          <div><label for="ioneExpertCategory">Topic / Mada</label><select id="ioneExpertCategory"><option>Technical support / Usaidizi wa kiufundi</option><option>Phones and computers / Simu na kompyuta</option><option>Internet and networking / Intaneti na mitandao</option><option>Software and apps / Programu na programu tumizi</option><option>Business technology / Teknolojia ya biashara</option><option>Electrical and devices / Umeme na vifaa</option><option>General / Jumla</option></select></div>
          <div><label for="ioneExpertArea">Area (optional) / Eneo (hiari)</label><input id="ioneExpertArea" maxlength="160" placeholder="Neighbourhood or town / Jirani au mji; no exact address needed / usiweke anwani kamili"></div>
          <div><label for="ioneExpertQuestionTitle">Question title / Kichwa cha swali</label><input id="ioneExpertQuestionTitle" maxlength="180" required placeholder="Briefly describe the issue / Eleza swali kwa kifupi"></div>
          <div><label for="ioneExpertQuestionDetails">Explain what happened / Eleza kilichotokea</label><textarea id="ioneExpertQuestionDetails" maxlength="5000" required placeholder="Device, error message, what you have tried, and the result / Kifaa, ujumbe wa hitilafu, ulichojaribu na matokeo"></textarea></div>
          <button class="primary" id="ioneExpertAskSubmit" type="submit">Publish question / Tuma swali</button>
        </form></section>
        <section class="iex-card" id="ioneExpertRegistration" style="display:none"><h2>Become a verified expert</h2><p>Send your specialty and a credential or work sample. Authority Press reviews each application; only approved experts can post expert answers.</p>
          <form id="ioneExpertApplyForm" class="iex-form">
            <div><label for="ioneExpertFullName">Full name</label><input id="ioneExpertFullName" maxlength="120" required></div>
            <div><label for="ioneExpertPhone">Phone number</label><input id="ioneExpertPhone" type="tel" maxlength="20" required placeholder="07XXXXXXXX"></div>
            <div><label for="ioneExpertSpecialty">Specialty</label><input id="ioneExpertSpecialty" maxlength="100" required placeholder="e.g. phone repair, networking, software"></div>
            <div><label for="ioneExpertExperience">Experience and skills</label><textarea id="ioneExpertExperience" maxlength="1200" required placeholder="Describe your experience and the kind of questions you can answer"></textarea></div>
            <div><label for="ioneExpertCredential">Credential or work sample (PDF/JPG/PNG/WEBP, max 5 MB)</label><input id="ioneExpertCredential" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required></div>
            <button id="ioneExpertApplySubmit" type="submit">Submit for Authority verification</button>
          </form><div id="ioneExpertApplicationStatus" class="iex-status" role="status" aria-live="polite"></div>
        </section>
        <section><div class="iex-row"><h2 style="flex:1">Community questions</h2><button id="ioneExpertRefresh" type="button">Refresh</button></div><div id="ioneExpertQuestions"></div></section>
        <section><h2>Official advice from Authority Press</h2><div id="ioneExpertAdvice"></div></section>
        <section><h2>Verified experts</h2><div id="ioneExpertPeople" class="iex-row"></div></section>
      </main>`;
    document.body.appendChild(root);
    $("ioneExpertClose", root).addEventListener("click", close);
    $("ioneExpertRefresh", root).addEventListener("click", refresh);
    $("ioneExpertAskForm", root).addEventListener("submit", ask);
    $("ioneExpertApplyForm", root).addEventListener("submit", apply);
    return root;
  }
  function status(id, message, error = false) {
    const el = $(id, ensureOverlay());
    if (el) { el.textContent = message || ""; el.classList.toggle("error", !!error); }
  }
  function close() { if (root) { root.style.display = "none"; root.setAttribute("aria-hidden", "true"); } document.body.style.overflow = ""; }
  function showBooksFocusMessage() {
    let panel = document.getElementById("ioneExpertBooksFocusNotice");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "ioneExpertBooksFocusNotice";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      panel.setAttribute("aria-labelledby", "ioneExpertBooksFocusTitle");
      panel.style.cssText = "position:fixed;inset:0;z-index:2147482500;display:flex;align-items:center;justify-content:center;padding:22px;background:rgba(3,13,15,.78);backdrop-filter:blur(7px);font-family:Arial,sans-serif";
      panel.innerHTML = '<section style="width:min(420px,100%);box-sizing:border-box;padding:27px 22px;border:1px solid rgba(24,182,164,.5);border-radius:22px;background:linear-gradient(145deg,#103b38,#071c20);color:#effffb;text-align:center;box-shadow:0 18px 55px rgba(0,0,0,.38)"><div style="font-size:10px;font-weight:900;letter-spacing:2.4px;color:#8ce7d5">I|ONE • A LITTLE NOTE</div><h2 id="ioneExpertBooksFocusTitle" style="margin:13px 0 10px;font-size:25px;line-height:1.2;color:#fff">Books are taking the spotlight.</h2><p style="margin:0 0 21px;font-size:14px;line-height:1.7;color:#c8e5df">For now, explore the I1 Shelf, discover something inspiring, and enjoy the books. I|ONE Expert Services will be back soon.</p><button type="button" id="ioneExpertBooksFocusClose" style="width:100%;min-height:46px;border:0;border-radius:12px;background:linear-gradient(135deg,#a6f0df,#43d6bd);color:#073e3c;font-weight:900;letter-spacing:.7px">GOT IT — ENJOY THE BOOKS</button></section>';
      document.body.appendChild(panel);
      panel.querySelector("#ioneExpertBooksFocusClose").addEventListener("click", () => panel.remove());
      panel.addEventListener("click", event => { if (event.target === panel) panel.remove(); });
    }
    return panel;
  }
  async function open() {
    try {
      ensureOverlay();
      registrationOnly = false;
      root.classList.remove("iex-registration-only");
      const registration = $("ioneExpertRegistration", root);
      if (registration) registration.style.display = "none";
      root.style.display = "block";
      root.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      await refresh();
    } catch (error) {
      console.error("I|ONE Expert could not open:", error);
      ensureOverlay();
      root.style.display = "block";
      root.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      const message = $("ioneExpertStatus", root) || $("ioneExpertPublicStatus", root);
      if (message) message.textContent = "I|ONE Expert is open, but its latest information could not load. Please try again.";
    }
  }
  async function openRegistration() {
    try {
      if (!heavensSupabase) throw new Error("I|ONE connection is not ready.");
      const access = await heavensSupabase.functions.invoke("ione-expert", { body: { action: "expert_access_status" } });
      if (access.error || !access.data?.success) throw new Error(access.data?.error || "Could not check Expert Services availability.");
      if (access.data.is_locked) { showBooksFocusMessage(); return; }
    } catch (_) {
      const notice = showBooksFocusMessage();
      const paragraph = notice.querySelector("p");
      if (paragraph) paragraph.textContent = "I|ONE Expert Services availability could not be checked right now. Please try again shortly, and enjoy exploring the I1 Shelf in the meantime.";
      return;
    }
    ensureOverlay(); registrationOnly = true; root.classList.add("iex-registration-only"); root.style.display = "block"; root.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; const registration = $("ioneExpertRegistration", root); if (registration) registration.style.display = expertStatus.is_expert ? "none" : "block"; const message = $("ioneExpertApplicationStatus", root); if (message) message.textContent = expertStatus.is_expert ? "Your I|ONE Expert account is already verified." : "";
  }
  async function invoke(action, extra = {}) {
    if (!heavensSupabase) throw new Error("I|ONE connection is not ready. Reload and try again.");
    const payload = { action, ...extra };
    if (String(action).startsWith("authority_")) { try { payload.authority_session = sessionStorage.getItem("ioneAuthoritySession") || ""; } catch (_) {} }
    const result = await heavensSupabase.functions.invoke("ione-expert", { body: payload });
    if (result.error) {
      let message = result.data?.error || result.error.message || "Request failed.";
      try { const payload = await result.error.context?.clone?.().json(); message = payload?.error || payload?.message || message; } catch (_) {}
      throw new Error(message);
    }
    if (!result.data?.success) throw new Error(result.data?.error || "Request failed.");
    return result.data;
  }
  async function refresh() {
    status("ioneExpertStatus", "Loading questions and advice…");
    try {
      const [state, feed] = await Promise.all([invoke("my_status"), invoke("list_feed")]);
      expertStatus = { ...state, is_expert: !!feed.is_expert };
      status("ioneExpertStatus", state.expert ? "Verified expert access: " + state.expert.specialty : state.application ? "Expert application: " + state.application.status + (state.application.admin_note ? " • " + state.application.admin_note : "") : "Ask the community, explore answers and read official advice.");
      if (state.expert) { $("ioneExpertApplyForm", root).style.display = "none"; const registration = $("ioneExpertRegistration", root); if (registration) registration.style.display = "none"; }
      renderFeed(feed);
    } catch (error) { status("ioneExpertStatus", error.message || "I|ONE Expert could not load.", true); }
  }
  async function ask(event) {
    event.preventDefault();
    const button = $("ioneExpertAskSubmit", root); button.disabled = true;
    try {
      const result = await invoke("ask", {
        display_name: $("ioneExpertDisplayName", root).value.trim(),
        category: $("ioneExpertCategory", root).value,
        area_name: $("ioneExpertArea", root).value.trim(),
        title: $("ioneExpertQuestionTitle", root).value.trim(),
        details: $("ioneExpertQuestionDetails", root).value.trim()
      });
      status("ioneExpertStatus", result.message); $("ioneExpertAskForm", root).reset(); await refresh();
    } catch (error) { status("ioneExpertStatus", error.message, true); }
    finally { button.disabled = false; }
  }
  async function apply(event) {
    event.preventDefault();
    const button = $("ioneExpertApplySubmit", root), file = $("ioneExpertCredential", root).files?.[0];
    button.disabled = true; status("ioneExpertApplicationStatus", "Uploading private verification document…");
    let path = "";
    try {
      if (!file) throw new Error("Choose a credential or work sample.");
      if (file.size > 5 * 1024 * 1024) throw new Error("File must be 5 MB or smaller.");
      const allowed = ["image/jpeg","image/png","image/webp","application/pdf"];
      if (!allowed.includes(file.type)) throw new Error("Use PDF, JPG, PNG or WEBP.");
      const session = await heavensSupabase.auth.getSession();
      const userId = session.data?.session?.user?.id;
      if (!userId) throw new Error("Sign in again before applying.");
      const ext = ({ "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp", "application/pdf":"pdf" })[file.type];
      path = userId + "/" + ((crypto.randomUUID && crypto.randomUUID()) || (Date.now() + "-" + Math.random().toString(36).slice(2))) + "." + ext;
      const upload = await heavensSupabase.storage.from("ione-expert-credentials").upload(path, file, { contentType: file.type, upsert: false });
      if (upload.error) throw new Error("Private credential upload failed. Please retry.");
      const result = await invoke("apply", {
        full_name: $("ioneExpertFullName", root).value.trim(),
        phone_number: $("ioneExpertPhone", root).value.trim(),
        specialty: $("ioneExpertSpecialty", root).value.trim(),
        experience: $("ioneExpertExperience", root).value.trim(),
        credential_path: path
      });
      if (result.already_pending && path) {
        await heavensSupabase.storage.from("ione-expert-credentials").remove([path]);
        path = "";
      }
      status("ioneExpertApplicationStatus", result.message || "Application sent."); $("ioneExpertApplyForm", root).reset(); if (!registrationOnly) await refresh();
    } catch (error) {
      if (path) try { await heavensSupabase.storage.from("ione-expert-credentials").remove([path]); } catch (_) {}
      status("ioneExpertApplicationStatus", error.message || "Application failed.", true);
    } finally { button.disabled = false; }
  }
  function renderFeed(feed) {
    const questions = $("ioneExpertQuestions", root); questions.replaceChildren();
    (feed.questions || []).forEach((q) => {
      const card = document.createElement("article"); card.className = "iex-card";
      const title = document.createElement("h2"); title.textContent = q.title;
      const meta = document.createElement("small"); meta.className = "iex-muted"; meta.textContent = q.category + " • " + q.display_name + (q.area_name ? " • " + q.area_name : "") + " • " + new Date(q.created_at).toLocaleString();
      const details = document.createElement("p"); details.textContent = q.details;
      card.append(title, meta, details);
      (q.replies || []).forEach((r) => {
        const reply = document.createElement("div"); reply.className = "iex-reply";
        const who = document.createElement("strong"); who.textContent = (r.role === "authority" ? "Authority Press" : r.display_name) + (r.role === "expert" ? " • Verified expert" : "");
        const body = document.createElement("p"); body.textContent = r.body;
        reply.append(who, body); card.appendChild(reply);
      });
      if (feed.is_expert && q.status !== "closed") {
        const form = document.createElement("form"); form.className = "iex-form";
        const answer = document.createElement("textarea"); answer.maxLength = 5000; answer.required = true; answer.placeholder = "Share a clear, practical answer";
        const button = document.createElement("button"); button.type = "submit"; button.textContent = "Reply as verified expert";
        form.append(answer, button);
        form.addEventListener("submit", async (event) => {
          event.preventDefault(); button.disabled = true;
          try { const result = await invoke("reply", { question_id: q.id, body: answer.value.trim() }); status("ioneExpertStatus", result.message); await refresh(); }
          catch (error) { status("ioneExpertStatus", error.message, true); button.disabled = false; }
        });
        card.appendChild(form);
      }
      questions.appendChild(card);
    });
    if (!(feed.questions || []).length) { const p = document.createElement("p"); p.className = "iex-muted"; p.textContent = "No questions yet. Start the first discussion."; questions.appendChild(p); }
    const advice = $("ioneExpertAdvice", root); advice.replaceChildren();
    (feed.advice || []).forEach((item) => {
      const card = document.createElement("article"); card.className = "iex-card iex-advice";
      const title = document.createElement("h3"); title.textContent = item.title;
      const meta = document.createElement("small"); meta.textContent = item.category + " • " + item.created_by;
      const body = document.createElement("p"); body.textContent = item.body;
      card.append(title, meta, body); advice.appendChild(card);
    });
    const people = $("ioneExpertPeople", root); people.replaceChildren();
    (feed.experts || []).forEach((person) => {
      const chip = document.createElement("span"); chip.className = "iex-card"; chip.style.margin = "0"; chip.textContent = person.full_name + " • " + person.specialty; people.appendChild(chip);
    });
  }

  function ensureAuthorityPanel() {
    const host = document.querySelector("#authorityPressPanel .authority-panel-inner");
    if (!host || $("ioneExpertAuthority")) return;
    if (!$("ioneExpertAccessAuthority")) {
      const accessSection = document.createElement("section");
      accessSection.id = "ioneExpertAccessAuthority";
      accessSection.className = "authority-panel-section";
      accessSection.innerHTML = `<div class="authority-section-kicker">I|ONE • HOMEPAGE CONTROL</div>
        <div class="iex-access-control" style="margin:10px 0 4px;padding:14px;border:1px solid rgba(75,190,255,.45);border-radius:13px;background:linear-gradient(145deg,#102f54,#071b36);color:#eef8ff">
          <h3 style="margin:0 0 7px;color:#d9f1ff">EXPLORE I|ONE SERVICES ACCESS</h3>
          <p id="ioneExpertAccessState" style="margin:0 0 9px;color:#c5e2f5">Checking access setting…</p>
          <button type="button" id="ioneExpertAccessToggle" class="authority-save-button" style="background:linear-gradient(135deg,#36c8ff,#1479d4 60%,#164c9b);color:#fff;border:1px solid #83dcff">LOADING…</button>
        </div>`;
      const head = host.querySelector(".authority-panel-head");
      if (head) head.insertAdjacentElement("afterend", accessSection);
      else host.insertBefore(accessSection, host.firstChild);
    }
    const section = document.createElement("section");
    section.id = "ioneExpertAuthority"; section.className = "authority-panel-section";
    section.innerHTML = `<div class="authority-section-kicker">I|ONE EXPERT • AUTHORITY ONLY</div>
      
      <h3>VERIFY EXPERTS & PUBLISH OFFICIAL ADVICE</h3>
      <p class="authority-section-note">Review credentials before enabling expert replies. Official advice is displayed to I|ONE Expert users.</p>
      <button type="button" id="ioneExpertAuthorityRefresh">REFRESH EXPERT CONTROLS</button>
      <div id="ioneExpertAuthorityStatus" role="status" aria-live="polite"></div>
      <h3>EXPERT APPLICATIONS WAITING FOR REVIEW</h3><div id="ioneExpertAuthorityApplications"></div>
      <h3>QUESTIONS • OFFICIAL RESPONSE</h3><div id="ioneExpertAuthorityQuestions"></div>
      <h3>PUBLISH OFFICIAL ADVICE</h3><form id="ioneExpertAdviceForm">
        <input id="ioneExpertAdviceTitle" maxlength="180" required placeholder="Advice title">
        <input id="ioneExpertAdviceCategory" maxlength="80" placeholder="Category (optional)">
        <textarea id="ioneExpertAdviceBody" maxlength="5000" required placeholder="Clear practical advice"></textarea>
        <button type="submit">PUBLISH ADVICE</button></form><div id="ioneExpertAuthorityAdvice"></div>`;
    host.appendChild(section);
    $("ioneExpertAuthorityRefresh").addEventListener("click", loadAuthority);
    $("ioneExpertAccessToggle").addEventListener("click", async () => {
      const button = $("ioneExpertAccessToggle"), state = $("ioneExpertAccessState");
      const currentlyLocked = button.dataset.locked === "true";
      button.disabled = true; button.textContent = "SAVING…";
      try {
        const saved = await invoke("authority_set_access", { is_locked: !currentlyLocked });
        state.textContent = saved.is_locked ? "LOCKED — Explore services menu is closed on the homepage." : "UNLOCKED — Explore services menu is available.";
        button.dataset.locked = String(!!saved.is_locked);
        button.textContent = saved.is_locked ? "UNLOCK EXPLORE SERVICES" : "LOCK EXPLORE SERVICES";
        button.style.background = saved.is_locked ? "#fff0ec" : "#eaf4e4";
        button.style.color = saved.is_locked ? "#9c332a" : "#315b38";
      } catch (error) {
        state.textContent = error.message || "Could not save the access setting.";
        button.textContent = currentlyLocked ? "UNLOCK EXPLORE SERVICES" : "LOCK EXPLORE SERVICES";
      } finally { button.disabled = false; }
    });
    $("ioneExpertAdviceForm").addEventListener("submit", async (event) => {
      event.preventDefault(); const button = event.currentTarget.querySelector("button"); button.disabled = true;
      try {
        const result = await invoke("publish_advice", { title: $("ioneExpertAdviceTitle").value.trim(), category: $("ioneExpertAdviceCategory").value.trim() || "Official advice", body: $("ioneExpertAdviceBody").value.trim() });
        $("ioneExpertAuthorityStatus").textContent = result.message; event.currentTarget.reset(); await loadAuthority();
      } catch (error) { $("ioneExpertAuthorityStatus").textContent = error.message; }
      finally { button.disabled = false; }
    });
  }
  async function loadAuthority() {
    ensureAuthorityPanel();
    const status = $("ioneExpertAuthorityStatus"); if (!status) return;
    status.textContent = "Loading expert records…";
    try {
      const data = await invoke("authority_dashboard");
      status.textContent = "Expert controls loaded.";
      const accessState = $("ioneExpertAccessState"), accessButton = $("ioneExpertAccessToggle");
      const isLocked = data.access_control?.is_locked !== false;
      if (accessState && accessButton) {
        accessState.textContent = isLocked ? "LOCKED — Explore services menu is closed on the homepage." : "UNLOCKED — Explore services menu is available.";
        accessButton.dataset.locked = String(isLocked);
        accessButton.textContent = isLocked ? "UNLOCK EXPLORE SERVICES" : "LOCK EXPLORE SERVICES";
        accessButton.style.background = isLocked ? "#fff0ec" : "#eaf4e4";
        accessButton.style.color = isLocked ? "#9c332a" : "#315b38";
      }
      const apps = $("ioneExpertAuthorityApplications"); apps.replaceChildren();
      (data.applications || []).forEach((app) => {
        const card = document.createElement("article"); card.className = "iex-admin-card";
        const name = document.createElement("strong"); name.className = "iex-app-name"; name.textContent = app.full_name || "Expert applicant";
        const specialty = document.createElement("p"); specialty.className = "iex-app-specialty"; specialty.textContent = "Specialty: " + (app.specialty || "Not provided");
        const phone = document.createElement("p"); phone.textContent = "Phone: " + (app.phone_number || "Not provided");
        const experience = document.createElement("p"); experience.className = "iex-app-experience"; experience.textContent = "Experience: " + (app.experience || "Not provided");
        const state = document.createElement("p"); state.className = "iex-app-status"; state.textContent = "Status: " + String(app.status || "pending").toUpperCase() + (app.created_at ? " • Submitted " + new Date(app.created_at).toLocaleString() : "");
        card.append(name, specialty, phone, experience, state);
        if (app.credential_url) {
          const isPdf = /\.pdf(?:$|[?#])/i.test(String(app.credential_path || ""));
          const previewButton = document.createElement("button"); previewButton.type = "button";
          previewButton.className = "iex-credential-link"; previewButton.textContent = isPdf ? "VIEW CREDENTIAL PDF HERE" : "VIEW CREDENTIAL HERE";
          previewButton.addEventListener("click", () => {
            const prior = card.querySelector(".iex-credential-preview-wrap");
            if (prior) { prior.remove(); previewButton.textContent = isPdf ? "VIEW CREDENTIAL PDF HERE" : "VIEW CREDENTIAL HERE"; return; }
            const wrap = document.createElement("div"); wrap.className = "iex-credential-preview-wrap";
            wrap.style.cssText = "display:block;width:100%;margin-top:10px;overflow:hidden";
            if (isPdf) {
              const preview = document.createElement("iframe"); preview.className = "iex-credential-preview"; preview.title = "Expert credential PDF";
              preview.setAttribute("referrerpolicy", "no-referrer"); preview.src = app.credential_url;
              preview.style.cssText = "display:block;width:100%;height:65vh;max-width:100%;border:1px solid #ccd9ce;border-radius:10px;background:#fff";
              wrap.appendChild(preview);
            } else {
              const preview = document.createElement("img"); preview.className = "iex-credential-preview"; preview.alt = "Expert credential image";
              preview.src = app.credential_url; preview.style.cssText = "display:block;width:100%;height:auto;max-height:65vh;object-fit:contain;border:1px solid #ccd9ce;border-radius:10px;background:#fff";
              wrap.appendChild(preview);
            }
            card.appendChild(wrap); previewButton.textContent = "HIDE CREDENTIAL";
          });
          card.appendChild(previewButton);
        } else { const missing = document.createElement("p"); missing.className = "iex-muted"; missing.textContent = "Credential preview is unavailable. Check the private upload record."; card.appendChild(missing); }
        if (app.status === "pending") {
          const note = document.createElement("input"); note.maxLength = 500; note.placeholder = "Authority review note (optional)";
          const approve = document.createElement("button"); approve.textContent = "VERIFY & ENABLE";
          const reject = document.createElement("button"); reject.className = "danger"; reject.textContent = "REJECT";
          approve.addEventListener("click", () => reviewApplication(app.id, "approve_expert", note.value, approve));
          reject.addEventListener("click", () => reviewApplication(app.id, "reject_expert", note.value, reject));
          card.append(note, approve, reject);
        }
        apps.appendChild(card);
      });
      if (!(data.applications || []).length) apps.textContent = "No expert applications waiting.";
      const qs = $("ioneExpertAuthorityQuestions"); qs.replaceChildren();
      (data.questions || []).forEach((q) => {
        const card = document.createElement("article"); card.className = "iex-admin-card iex-community-question";
        const label = document.createElement("div"); label.className = "iex-question-label"; label.textContent = "PUBLISHED COMMUNITY QUESTION";
        const title = document.createElement("h4"); title.className = "iex-question-title"; title.textContent = String(q.title || "Community question");
        const meta = document.createElement("div"); meta.className = "iex-question-meta";
        meta.textContent = [q.category || "General", q.display_name || "Community member", q.status || "open", q.created_at ? new Date(q.created_at).toLocaleString() : ""].filter(Boolean).join(" • ");
        const body = document.createElement("div"); body.className = "iex-question-details";
        body.textContent = String(q.details || q.question || q.question_text || "The question was received, but its detail text is empty in the saved record.");
        card.append(label, title, meta, body);
        const thread = document.createElement("div"); thread.className = "iex-admin-replies";
        const threadTitle = document.createElement("strong"); threadTitle.textContent = "Question conversation";
        thread.appendChild(threadTitle);
        // Authority Press displays its own official responses only; expert replies remain on the public I|ONE Expert question thread.
        const replies = Array.isArray(q.replies) ? q.replies.filter(reply => reply.role === "authority") : [];
        if (!replies.length) {
          const empty = document.createElement("p"); empty.className = "iex-muted"; empty.textContent = "No replies have been published yet.";
          thread.appendChild(empty);
        } else {
          replies.forEach((reply) => {
            const item = document.createElement("div"); item.className = "iex-admin-reply";
            const who = document.createElement("strong"); who.textContent = (reply.display_name || (reply.role === "authority" ? "Authority Press" : "Expert")) + (reply.role === "authority" ? " • OFFICIAL RESPONSE" : " • EXPERT");
            const message = document.createElement("div"); message.textContent = reply.body || "";
            item.append(who, message); thread.appendChild(item);
          });
        }
        const answer = document.createElement("textarea"); answer.maxLength = 5000; answer.rows = 4; answer.placeholder = "Write an official response for the client and community";
        const send = document.createElement("button"); send.textContent = "PUBLISH OFFICIAL RESPONSE";
        send.addEventListener("click", async () => {
          const responseText = answer.value.trim();
          if (responseText.length < 5) { status.textContent = "Write an official response first."; answer.focus(); return; }
          send.disabled = true;
          try {
            const result = await invoke("authority_reply", { question_id: q.id, body: responseText });
            status.textContent = result.message;
            await loadAuthority();
          } catch (error) { status.textContent = error.message; send.disabled = false; }
        });
        card.append(thread, answer, send); qs.appendChild(card);
      });
      const advice = $("ioneExpertAuthorityAdvice"); advice.replaceChildren();
      (data.advice || []).filter(item => item.published).forEach((item) => {
        const row = document.createElement("div"); row.className = "iex-admin-card";
        const title = document.createElement("strong"); title.textContent = item.title + (item.published ? "" : " • UNPUBLISHED");
        row.appendChild(title);
        if (item.published) { const unpublish = document.createElement("button"); unpublish.className = "danger"; unpublish.textContent = "UNPUBLISH"; unpublish.addEventListener("click", async () => { try { await invoke("delete_advice", { advice_id: item.id }); await loadAuthority(); } catch (error) { status.textContent = error.message; } }); row.appendChild(unpublish); }
        advice.appendChild(row);
      });
    } catch (error) { status.textContent = error.message || "Could not load Authority Expert controls."; }
  }
  async function reviewApplication(id, action, note, button) {
    button.disabled = true;
    try { const result = await invoke(action, { application_id: id, note }); $("ioneExpertAuthorityStatus").textContent = result.message; await loadAuthority(); }
    catch (error) { $("ioneExpertAuthorityStatus").textContent = error.message; button.disabled = false; }
  }
  function bind() {
    const launch = $("openIoneExpert");
    if (launch && !launch.dataset.ioneExpertBound) { launch.dataset.ioneExpertBound = "1"; launch.addEventListener("click", open); }
    const panel = $("authorityPressPanel");
    if (panel && !panel.dataset.ioneExpertObserver) {
      panel.dataset.ioneExpertObserver = "1";
      const observer = new MutationObserver(() => {
        if (panel.getAttribute("aria-hidden") === "false" || getComputedStyle(panel).display !== "none") {
          ensureAuthorityPanel();
          loadAuthority();
        }
      });
      observer.observe(panel, { attributes: true, attributeFilter: ["aria-hidden", "style"] });
      const unlock = $("authorityPasswordUnlock");
      if (unlock) unlock.addEventListener("click", () => setTimeout(() => {
        if (panel.getAttribute("aria-hidden") === "false" || getComputedStyle(panel).display !== "none") loadAuthority();
      }, 100));
      const close = $("authorityPressClose");
      if (close) close.addEventListener("click", () => { const section = $("ioneExpertAuthority"); if (section) section.remove(); const accessSection = $("ioneExpertAccessAuthority"); if (accessSection) accessSection.remove(); });
    }
  }
  async function checkExploreAccess() { const result = await invoke("expert_access_status"); return result.is_locked === true; }
  function showBooksFocusMessage() {
    let dialog = $("ioneBooksFocusNotice");
    if (!dialog) {
      dialog = document.createElement("div"); dialog.id = "ioneBooksFocusNotice";
      dialog.style.cssText = "position:fixed;inset:0;z-index:101500;display:grid;place-items:center;padding:22px;background:rgba(2,10,18,.78);backdrop-filter:blur(5px);font-family:Arial,sans-serif;";
      dialog.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="ioneBooksFocusTitle" style="width:min(390px,100%);padding:25px 22px;border:1px solid rgba(95,218,255,.5);border-radius:22px;background:linear-gradient(150deg,#102b43,#071722);color:#f3fbff;text-align:center"><div style="font-size:11px;font-weight:900;letter-spacing:2px;color:#7fe4ff">I|ONE • BOOKS FIRST</div><h2 id="ioneBooksFocusTitle" style="margin:13px 0 9px;font-size:23px;color:#fff">Books are taking the spotlight.</h2><p style="margin:0 0 20px;color:#c6dce8;font-size:14px;line-height:1.6">For now, discover something inspiring on the I1 Shelf and enjoy the books. More I|ONE services will return soon.</p><button type="button" id="ioneBooksFocusOk" style="width:100%;min-height:46px;border:0;border-radius:12px;background:linear-gradient(135deg,#36c8ff,#1479d4);color:#fff;font-weight:900">GOT IT — ENJOY THE BOOKS</button></div>';
      document.body.appendChild(dialog); $("ioneBooksFocusOk").addEventListener("click", () => dialog.remove());
      dialog.addEventListener("click", event => { if (event.target === dialog) dialog.remove(); });
    } return dialog;
  }
  window.IoneExpert = Object.freeze({ open, close, openRegistration, refresh, checkExploreAccess, showBooksFocusMessage });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind, { once: true }); else bind();
  window.addEventListener("load", bind, { once: true });
})();
