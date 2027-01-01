/* I|ONE Sokoni — isolated Swahili-first vendor onboarding and market entry.
   Vendor access is granted only by the protected ione-sokoni Edge Function. */
(function () {
  "use strict";
  if (window.__ioneSokoniBooted) return;
  window.__ioneSokoniBooted = true;

  const css = `
  #openSokoni.ione-sokoni-tile{background:#153d31!important;border:1px solid #48765a!important;color:#f3fff8!important}\n  #openSokoni.ione-sokoni-tile .smart-icon{color:#b6e7c3!important}\n  #ioneSokoniOverlay{position:fixed;inset:0;z-index:100050;display:none;background:#071713;color:#f3fff8;font-family:Arial,sans-serif;overflow:auto;overscroll-behavior:contain}
  #ioneSokoniOverlay *{box-sizing:border-box}
  .is-shell{width:min(980px,100%);min-height:100%;margin:0 auto;padding:clamp(14px,4vw,28px)}
  .is-top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:22px}
  .is-brand{font-size:11px;letter-spacing:3px;font-weight:900;color:#a9dfbf}
  .is-close,.is-button{border:1px solid #477d61;border-radius:12px;background:#10271c;color:#effff4;font-weight:800;padding:12px 15px;min-height:44px;cursor:pointer}
  .is-close{padding:9px 13px}
  .is-hero{padding:clamp(22px,5vw,42px);border:1px solid #2e6447;border-radius:22px;background:#10271c;margin-bottom:16px}
  .is-kicker{font-size:10px;letter-spacing:2.5px;color:#a6d9b5;font-weight:900}
  .is-hero h1{font-size:clamp(32px,8vw,56px);line-height:1.03;margin:12px 0;font-weight:900;letter-spacing:-1.3px}
  .is-hero p{max-width:650px;color:#c5ded0;line-height:1.65;margin:0}
  .is-card{padding:20px;border:1px solid #294d39;border-radius:18px;background:#0c1e16;margin-top:14px;box-shadow:0 7px 20px rgba(39,65,45,.055)}
  .is-card h2{font-size:20px;margin:0 0 9px}
  /* Clear visual zones only; existing forms, IDs, actions and data flow stay untouched. */
  #ioneSokoniOverlay .is-card:has(#isVendorForm){border:2px solid #b7d6a1;background:#fbfff7}
  #ioneSokoniOverlay .is-card:has(#isSellerTools),#ioneSokoniOverlay .is-card:has(#isProductForm){border:2px solid #b7d6a1;background:#fbfff7}
  #ioneSokoniOverlay .is-card:has(#isProductCatalog),#ioneSokoniOverlay .is-card:has(#isOrderForm),#ioneSokoniOverlay .is-card:has(#isBuyerOrders){border:2px solid #efc28e;background:#fffaf2}
  #ioneSokoniOverlay .is-card:has(#isRefreshRiders){border:2px solid #c8b4e8;background:#fcf9ff}
  #ioneSokoniOverlay .is-card:has(#isVendorForm)>h2:before,
  #ioneSokoniOverlay .is-card:has(#isSellerTools)>h2:before{content:"MUUZAJI • ";display:block;margin-bottom:7px;color:#42753a;font-size:10px;letter-spacing:1.6px}
  #ioneSokoniOverlay .is-card:has(#isProductCatalog)>h2:before,
  #ioneSokoniOverlay .is-card:has(#isOrderForm)>h2:before,
  #ioneSokoniOverlay .is-card:has(#isBuyerOrders)>h2:before{content:"MNUNUZI • ";display:block;margin-bottom:7px;color:#a85d22;font-size:10px;letter-spacing:1.6px}
  #ioneSokoniOverlay .is-card:has(#isRefreshRiders)>h2:before{content:"BODA YANGU • ";display:block;margin-bottom:7px;color:#77539e;font-size:10px;letter-spacing:1.6px}
  .is-muted{color:#b7d1c0;font-size:13px;line-height:1.65}
  .is-form{display:grid;gap:11px;margin-top:15px}
  .is-form label{font-size:12px;font-weight:800;color:#cde6d5}
  .is-form input{width:100%;min-height:48px;padding:13px;border:1px solid #3b654a;border-radius:11px;background:#07140e;color:#f3fff8;font-size:16px;outline:none}
  .is-form input:focus{border-color:#9cddb0}
  .is-button.primary{background:#b6e7c3;color:#0a2414;border-color:#b6e7c3}
  .is-status{min-height:22px;margin-top:10px;font-size:13px;line-height:1.5;color:#d6f5df;overflow-wrap:anywhere}
  .is-status.error{color:#ffb9b9}
  .is-payment{display:none;padding:15px;margin-top:13px;border:1px solid #507a58;border-radius:12px;background:#142b1b;line-height:1.7;font-size:14px}
  .is-payment strong{color:#d7f8df}
  .is-vendors{display:grid;gap:8px;margin-top:12px}
  /* Incoming customer requests stay in one horizontal, right-to-left rail. */
  .is-vendors.is-order-track{display:flex;flex-flow:row nowrap;direction:rtl;gap:12px;width:100%;max-width:100%;min-width:0;overflow-x:auto;overflow-y:hidden;padding:4px 2px 12px;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;scroll-snap-type:x proximity;scrollbar-width:thin}
  .is-vendors.is-order-track>.is-vendor{direction:ltr;flex:0 0 min(320px,84vw);width:min(320px,84vw);min-width:0;box-sizing:border-box;scroll-snap-align:start;white-space:normal;overflow-wrap:anywhere}
  .is-vendors.is-order-track>.is-vendor .is-product-actions{display:flex;gap:7px;flex-wrap:wrap}
  .is-vendors.is-order-track>.is-vendor .is-product-actions button{flex:1 1 110px;min-width:0}
  .is-vendor{padding:12px;border:1px solid #274d36;border-radius:11px;background:#091a11}
  .is-product{display:grid;grid-template-columns:82px minmax(0,1fr);gap:12px;align-items:start;padding:12px;border:1px solid #274d36;border-radius:12px;background:#091a11}
  .is-product img{width:82px;height:82px;object-fit:cover;border-radius:9px;background:#183323}
  .is-product strong{display:block;overflow-wrap:anywhere}
  .is-product p{font-size:12px;color:#b7d1c0;line-height:1.5;margin:5px 0}
  .is-department-filters{display:flex;gap:8px;overflow-x:auto;padding:12px 0 6px;margin-bottom:6px;scrollbar-width:thin}
  .is-department-filters button{flex:0 0 auto;border:1px solid #d9c4ac;border-radius:999px;padding:9px 14px;background:#fff;color:#62442e;font-weight:800}
  .is-department-filters button[aria-pressed="true"]{background:#31583a;border-color:#31583a;color:#fff}
  .is-shop-heading{display:flex;align-items:center;justify-content:space-between;gap:10px}
  .is-shop-heading h2{margin:5px 0 8px}
  .is-unified-shop .is-product-actions button{background:#31583a;color:#fff;border-color:#31583a}
  .is-unified-shop .is-product p{color:#725b4b}
  .is-vendor-market{position:relative;width:100%;max-width:100%;min-width:0;box-sizing:border-box;overflow:hidden;border:1px solid #315740;border-radius:14px;padding:12px;margin:10px 0;background:#0a1c12}
  .is-vendor-market-head{display:flex;align-items:center;gap:10px;min-width:0;max-width:100%;margin-bottom:10px}
  .is-vendor-market-head>div{min-width:0;overflow-wrap:anywhere}
  .is-vendor-avatar{width:44px;height:44px;border-radius:50%;object-fit:cover;background:#183323;border:1px solid #477d61;flex:0 0 44px}
  .is-vendor-market-head small{display:block;color:#c5ded0;margin-top:4px}
  .is-vendor-catalogue-track{display:flex;flex-flow:row nowrap;gap:12px;width:100%;max-width:100%;min-width:0;box-sizing:border-box;overflow-x:auto;overflow-y:hidden;padding:4px 2px 12px;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;scroll-snap-type:x mandatory;scrollbar-width:thin}
  .is-vendor-catalogue-track>[data-catalog-item-id]{flex:0 0 min(190px,64vw);width:min(190px,64vw);min-width:0;scroll-snap-align:start}
  /* Keep horizontal product swipes inside this seller's row on touch screens. */
  .is-product-track{direction:rtl;display:flex;gap:10px;width:100%;max-width:100%;min-width:0;box-sizing:border-box;overflow-x:auto;overflow-y:hidden;padding:2px 2px 10px;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;scrollbar-width:thin;scroll-snap-type:x proximity}
  .is-product-track.is-single-product{direction:ltr;justify-content:flex-start}
  .is-product-track>.is-product{direction:ltr;flex:0 0 min(245px,78vw);width:min(245px,78vw);max-width:100%;min-width:0;box-sizing:border-box;display:block;overflow:hidden;scroll-snap-align:start}
  .is-product-track>.is-product img{display:block;width:100%;max-width:100%;height:125px;object-fit:cover;margin-bottom:8px}
  .is-cart-line{display:grid;grid-template-columns:minmax(0,1fr) 86px 80px;gap:8px;align-items:center;border-bottom:1px solid #274d36;padding:10px 0}
  .is-cart-line input{min-height:40px;min-width:0;width:100%}
  .is-cart-line button{min-height:38px;padding:7px}
  .is-cart-total{font-weight:900;font-size:18px;text-align:right;margin:12px 0}
  .is-product-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:8px}
  .is-product-actions button{border:1px solid #477d61;border-radius:8px;background:#10271c;color:#effff4;padding:8px 10px;font-weight:800}
  .is-trip-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid #274d36}
  .is-trip-actions .is-button{display:inline-flex;align-items:center;justify-content:center;flex:1 1 150px;min-width:0;text-align:center;margin:0;white-space:normal;line-height:1.3}
  .is-trip-actions .is-button.primary{background:#245b3b;border-color:#5e9a70}
  .is-vendor strong{display:block}
  .is-vendor small{color:#b7d1c0}
  .is-footer{font-size:11px;color:#91b39d;text-align:center;margin:24px 0 8px;line-height:1.6}
  .is-metrics{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:14px 0}
  .is-metric{padding:12px 10px;border:1px solid #345b42;border-radius:12px;background:#0a1b11;min-width:0}
  .is-metric span{display:block;color:#b7d1c0;font-size:10px;line-height:1.35}
  .is-metric b{display:block;font-size:19px;margin-top:7px;overflow-wrap:anywhere}
  .is-admin-request{padding:14px;border:1px solid #2c5038;border-radius:12px;margin-top:10px;background:#0a1a11}
  .is-admin-request p{margin:5px 0;color:#c2ddcb;font-size:12px;line-height:1.5;overflow-wrap:anywhere}
  .is-admin-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
  .is-admin-actions button{border:1px solid #4b805b;border-radius:9px;padding:10px 12px;background:#183723;color:#effff4;font-weight:800}
  .is-admin-actions .reject{border-color:#764b4b;background:#301b1b}
  .is-boda-panel{padding:16px;border:1px solid #efcfad;border-radius:18px;background:#fffdf8;margin:16px 0;box-shadow:0 7px 20px rgba(115,77,37,.06)}
  .is-boda-board{border-color:#e8bd8e;background:linear-gradient(150deg,#fffaf2,#fffdf9)}
  .is-boda-passenger{border-color:#edc69c;background:#fffaf3}
  .is-boda-register{border-color:#c8dcb8;background:#fbfff7}
  .is-boda-dashboard{border-color:#a8c99c;background:#f5fff2}
  .is-boda-heading{display:flex;gap:12px;align-items:center;margin-bottom:10px}
  .is-boda-heading>span{display:grid;place-items:center;width:46px;height:46px;flex:0 0 46px;border-radius:14px;background:#f6e0c5;font-size:24px}
  .is-boda-heading h2{margin:0 0 5px!important;font-size:21px}
  .is-boda-heading p{margin:0;color:#725b4b;font-size:12px;line-height:1.55}
  .is-boda-title{margin:0 0 10px;font-size:19px;color:#68452c}
  .is-boda-panel .is-payment{margin:12px 0}
  .is-boda-panel .is-muted{line-height:1.6}
  @media(max-width:620px){.is-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.is-hero{padding:22px}.is-admin-actions button{flex:1}}
  /* Warm, friendly Sokoni market palette and a tidy nine-tile home arrangement. */
    #ioneSokoniOverlay{background:#fff7ec!important;color:#3d2b20!important}
    #ioneSokoniOverlay .is-hero{background:#ffefd8;border-color:#f0c99d;color:#3d2b20}
    #ioneSokoniOverlay .is-hero p,#ioneSokoniOverlay .is-muted{color:#725b4b}
    #ioneSokoniOverlay .is-brand,#ioneSokoniOverlay .is-kicker{color:#a54d2b}
    #ioneSokoniOverlay .is-card,#ioneSokoniOverlay .is-vendor,#ioneSokoniOverlay .is-product,#ioneSokoniOverlay .is-admin-request,#ioneSokoniOverlay .is-metric{background:#fffdfa;border-color:#f0d5b7;color:#3d2b20}
    #ioneSokoniOverlay .is-form label{color:#654a38}
    #ioneSokoniOverlay .is-form input,#ioneSokoniOverlay .is-form select{background:#fffdfa;color:#3d2b20;border-color:#e5c5a4}
    #ioneSokoniOverlay .is-button,#ioneSokoniOverlay .is-close{background:#e7f2d9;color:#31583a;border-color:#b9d4a3}
    #ioneSokoniOverlay .is-button.primary{background:#ef8b5b;color:#fff;border-color:#ef8b5b}
    #ioneSokoniOverlay .is-payment{background:#fff2d7;border-color:#edce88;color:#604323}
    #ioneSokoniOverlay .is-payment strong{color:#604323}
    #ioneSokoniOverlay .is-status{color:#426c43}
    #ioneSokoniOverlay .is-status.error{color:#a32222}
    #ioneSokoniOverlay .is-vendor small,#ioneSokoniOverlay .is-product p,#ioneSokoniOverlay .is-admin-request p,#ioneSokoniOverlay .is-metric span{color:#725b4b}
    #ioneSokoniOverlay .is-admin-actions button{background:#e7f2d9;color:#31583a;border-color:#b9d4a3}
    #ioneSokoniOverlay .is-admin-actions .reject{background:#fff0ec;color:#a32222;border-color:#e9b7ab}
    .smart-grid #openSokoni{order:1}
    .smart-grid #openAfrilink{order:2}
    .smart-grid #openTranscript{order:3}
    .smart-grid #openHealth{order:4}
    .smart-grid #openAuthority{order:5}
    .smart-grid #openIoneGift{order:6}
    .smart-grid #openIoneSupport{order:7}
    .smart-grid #openBusBooking{order:8}
    .smart-grid #openFlightBooking{order:9}
    @media(min-width:760px){.smart-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px!important}}
    @media(max-width:759px){.smart-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important}}
  `;
  const style = document.createElement("style");
  style.id = "ioneSokoniStyles";
  style.textContent = css;
  document.head.appendChild(style);
  const registrationStyle = document.createElement("style");
  registrationStyle.textContent = `
    #ioneSokoniOverlay.is-register-vendor .is-shell > *:not(.is-top):not(#isVendorRegistration):not(#isVendorStatusSection){display:none!important}
    #ioneSokoniOverlay.is-register-rider .is-shell > *:not(.is-top):not(.is-boda-section){display:none!important}
    #ioneSokoniOverlay.is-register-rider .is-boda-section > *:not(#isRiderRegistration){display:none!important}
    #ioneSokoniOverlay.is-register-vendor #isVendorRegistration{display:block!important}
    #ioneSokoniOverlay.is-register-rider #isRiderRegistration{display:block!important}
    #ioneSokoniOverlay:not(.is-ride-hailing):not(.is-register-rider) .is-boda-section{display:none!important}
    #ioneSokoniOverlay.is-ride-hailing .is-shell > *:not(.is-top):not(.is-boda-section){display:none!important}
    #ioneSokoniOverlay.is-ride-hailing .is-boda-section{display:block!important}
  `;
  document.head.appendChild(registrationStyle);

  const overlay = document.createElement("div");
  overlay.id = "ioneSokoniOverlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
    <main class="is-shell" role="dialog" aria-modal="true" aria-labelledby="isTitle">
      <div class="is-top"><div class="is-brand">I|ONE • SOKONI</div><button class="is-close" id="isClose" type="button">Funga</button></div>
      <section class="is-hero">
        <div class="is-kicker">SOKO LA KARIBU • I|ONE</div>
        <h1 id="isTitle">Karibu Sokoni.</h1>
        <p>Nunua na uza karibu nawe. Pata mboga, matunda, mavazi, viatu na bidhaa nyingine katika soko moja. Chagua bidhaa, linganisha bei na tuma oda kwa urahisi.</p>
      </section>
      <section class="is-card" id="isVendorRegistration" style="display:none">
        <h2 id="isVendorRegistrationTitle">Jiunge kama muuzaji</h2>
        <p class="is-muted" id="isVendorRegistrationIntro">Jaza jina na namba yako ya simu. Ada ni TZS 1,000 kwa siku 30 kwa malipo ya mkono. Authority Press itathibitisha kabla ya kufungua ruhusa ya kuuza.</p>
        <form class="is-form" id="isVendorForm">
          <div><label for="isVendorName">Jina lako</label><input id="isVendorName" name="vendor_name" autocomplete="name" maxlength="120" required placeholder="Andika jina lako"></div>
          <div><label for="isVendorPhone">Namba ya simu</label><input id="isVendorPhone" name="phone_number" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required placeholder="Mfano: 07XXXXXXXX"></div>
          <button class="is-button primary" type="submit" id="isSubmit">Tuma ombi la kujiunga</button>
        </form>
        <div class="is-status" id="isSubmitStatus" role="status" aria-live="polite"></div>
        <div class="is-payment" id="isPaymentInstructions">
          <strong>Maelekezo ya malipo ya mkono</strong><br>
          Mtandao: <strong><span class="ione-halopesa-provider"><span class="ione-halopesa-mark" aria-hidden="true">HP</span>HaloPesa</span></strong><br>
          Jina la mfanyabiashara: <strong>DERRICK KIPAJI OF AFRIKA &amp; CO</strong><br>
          Namba ya malipo: <strong>23544652</strong><br>
          Kiasi: <strong>TZS 1,000</strong><br>
          <span class="is-muted">Haya ni malipo ya mkono. Authority Press itakagua mwenyewe rekodi za malipo na kuthibitisha kupokea TZS 1,000. Hakuna uthibitisho wa kiotomatiki. Usitumie huduma ya kuuza kabla ruhusa haijafunguliwa.</span>
        </div>
      </section>
      <section class="is-card" id="isVendorStatusSection" style="display:none">
        <h2>Hali ya ombi langu</h2>
        <p class="is-muted">Angalia kama ombi lako bado linasubiri, limekubaliwa, au kama muda wako wa kutumia Sokoni umeisha.</p>
        <button class="is-button" type="button" id="isCheckStatus">Angalia hali yangu</button>
        <div class="is-status" id="isMyStatus" role="status" aria-live="polite"></div>
      </section>
      <section class="is-card" id="isSellerTools" style="display:none">
        <h2>Bidhaa zangu</h2>
        <div class="is-vendor-market">
          <strong>Wasifu wa Mama Sokoni</strong>
          <p class="is-muted">Weka picha yako na sasisha hali yako ya sokoni ili wanunuzi wajue kama upo.</p>
          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0">
            <img id="isVendorProfilePreview" class="is-vendor-avatar" alt="Picha ya wasifu wa muuzaji" style="width:64px;height:64px;flex-basis:64px">
            <div style="flex:1;min-width:180px"><label for="isVendorProfileFile">Picha ya wasifu (JPG, PNG au WebP, hadi 2 MB)</label><input id="isVendorProfileFile" type="file" accept="image/jpeg,image/png,image/webp"></div>
            <button class="is-button" type="button" id="isSaveVendorProfile">Hifadhi picha</button>
          </div>
          <div class="is-status" id="isVendorProfileStatus" role="status" aria-live="polite"></div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
            <strong id="isVendorPresenceLabel">Hali ya sokoni haijachaguliwa</strong>
            <button class="is-button" type="button" id="isVendorPresenceToggle">Weka: Nipo sokoni</button>
          </div>
        </div>
        <p class="is-muted">Weka bei, kipimo na kiasi cha bidhaa unazochagua kwenye katalogi kuu ya I|ONE hapa chini. Picha na majina ya bidhaa yanasimamiwa na Authority Press.</p>
        <section class="is-vendor-market" id="isVendorCentralCatalogue" style="margin:14px 0;padding:14px;border:1px solid #7a9e69;border-radius:14px;background:#f7fff1;color:#17351e">
          <h3 style="margin:0 0 6px;color:#17351e">KATALOGI KUU YA BIDHAA • I|ONE</h3>
          <p class="is-muted" style="color:#45634a">Chagua bidhaa unazouza, weka bei yako, kipimo na stock yako, kisha bonyeza APPLY. Picha na majina yanatoka Authority Press.</p>
          <button class="is-button" type="button" id="isRefreshVendorCatalogue">SASISHA KATALOGI</button>
          <div id="isVendorCatalogueList" class="is-vendors"><p class="is-muted" style="color:#45634a">Inapakia katalogi…</p></div>
          <button class="is-button primary" type="button" id="isApplyVendorCatalogue" style="margin-top:12px">APPLY • HIFADHI BIDHAA ZANGU</button>
          <div class="is-status" id="isVendorCatalogueStatus" role="status" aria-live="polite" style="color:#21462b"></div>
        </section>
        <h3>TAARIFA ZA SOKO LAKO</h3>
        <p class="is-muted">Andika jina la sokoni na mkoa. Huhitaji GPS.</p>
        <form class="is-form" id="isPickupForm">
          <div><label for="isMarketName">Jina la sokoni</label><input id="isMarketName" maxlength="120" required placeholder="Mfano: Kariakoo, Soko la Mabibo"></div>
          <div><label for="isMarketRegion">Mkoa</label><input id="isMarketRegion" maxlength="80" required placeholder="Mfano: Dar es Salaam"></div>
          <button class="is-button primary" type="submit">HIFADHI TAARIFA ZA SOKO</button>
        </form>
        <div class="is-status" id="isPickupStatus" role="status" aria-live="polite"></div>
        <form class="is-form" id="isProductForm" style="display:none">
          <p class="is-muted">Hii ni sehemu ya kuhariri matangazo ya zamani tu. Bidhaa mpya huchaguliwa kutoka Katalogi Kuu ya I|ONE.</p>
          <div id="isProductRows"></div>
          <button class="is-button" type="button" id="isAddProductRow">+ Ongeza bidhaa nyingine</button>
          <div><label for="isProductPhoto">Picha ya pamoja ya bidhaa (JPG, PNG au WebP; hadi MB 5)</label><input id="isProductPhoto" type="file" accept="image/jpeg,image/png,image/webp"></div>
          <button class="is-button primary" type="submit" id="isProductSave">Hifadhi bidhaa zote</button>
          <button class="is-button" type="button" id="isProductCancel" style="display:none">Ghairi uhariri</button>
        </form>
        <div class="is-status" id="isProductStatus" role="status" aria-live="polite"></div>
        <h2 style="margin-top:22px">Maombi ya wanunuzi</h2>
        <p class="is-muted">Kubali ombi tu ikiwa bidhaa ipo. Kiasi cha bidhaa kitapunguzwa baada ya kukubali oda.</p>
        <button class="is-button" type="button" id="isRefreshSellerOrders">Sasisha maombi</button>
        <div class="is-vendors is-order-track" id="isSellerOrders"><p class="is-muted">Maombi ya wanunuzi yataonekana hapa.</p></div>
      </section>
      <section class="is-card is-unified-shop" id="isUnifiedShop">
        <div class="is-shop-heading"><div><span class="is-kicker">SOKO MOJA • BIDHAA ZOTE</span><h2>Bidhaa zinazopatikana</h2></div><button class="is-button" type="button" id="isRefreshProducts">Sasisha</button></div>
        <input id="isProductSearch" type="search" aria-label="Tafuta bidhaa" placeholder="Tafuta mboga, matunda, nguo, viatu..." style="width:100%;min-height:48px;padding:12px 14px;border:1px solid #e5c5a4;border-radius:12px;background:#fff;color:#3d2b20;font-size:16px">
        <div id="isDepartmentFilters" class="is-department-filters" aria-label="Makundi ya bidhaa"></div>
        <div class="is-product-track" id="isProductCatalog"><p class="is-muted">Inapakia bidhaa za Sokoni...</p></div>
        <div hidden><button type="button" id="isRefreshVendors">Sasisha wauzaji</button><div id="isVendorList"></div></div>
      </section>
      <section class="is-card" id="isOrderPanel" style="display:none">
        <h2>Omba bidhaa</h2>
        <p class="is-muted" id="isOrderProductLabel">Bidhaa ulizochagua zitaonekana hapa.</p>
        <div id="isCartItems" class="is-vendor-market"></div>
        <div id="isCartTotal" class="is-cart-total">Jumla: TZS 0</div>
        <form class="is-form" id="isOrderForm">
          <div><label for="isBuyerName">Jina lako</label><input id="isBuyerName" maxlength="120" required placeholder="Andika jina lako"></div>
          <div><label for="isBuyerPhone">Namba ya simu</label><input id="isBuyerPhone" type="tel" inputmode="tel" maxlength="20" required placeholder="Mfano: 07XXXXXXXX"></div>
          <p class="is-muted">Badili kiasi cha kila bidhaa moja kwa moja ndani ya kikapu kabla ya kutuma oda.</p><input id="isOrderQuantity" type="hidden" value="1">
          <div><label for="isOrderNote">Maelezo ya ziada (si lazima)</label><input id="isOrderNote" maxlength="500" placeholder="Mfano: rangi, ukubwa au muda wa kuchukua"></div>
          <label style="display:flex;align-items:center;gap:10px"><input id="isWantsDelivery" type="checkbox" style="width:20px;min-height:20px"> Nahitaji bodaboda kuleta bidhaa</label>
          <div id="isDeliveryDestinationFields" style="display:none">
            <label for="isDeliveryAddress">Anwani ya kupeleka</label><input id="isDeliveryAddress" maxlength="240" placeholder="Mtaa, eneo na alama ya karibu">
            <button class="is-button" type="button" id="isBuyerGps">Tumia GPS yangu kwa eneo la kupeleka</button>
            <div class="is-muted" id="isBuyerCoordinates">Eneo la kupeleka halijachaguliwa.</div>
          </div>
          <button class="is-button primary" type="submit" id="isOrderSubmit">Tuma ombi kwa muuzaji</button>
          <button class="is-button" type="button" id="isOrderCancel">Ghairi</button>
        </form>
        <div class="is-status" id="isOrderStatus" role="status" aria-live="polite"></div>
      </section>
      <section class="is-card">
        <h2>Maombi yangu ya bidhaa</h2>
        <p class="is-muted">Oda ulizotuma na hali yake zitaonekana hapa.</p>
        <button class="is-button" type="button" id="isRefreshBuyerOrders">Sasisha oda zangu</button>
        <div class="is-vendors is-order-track" id="isBuyerOrders"><p class="is-muted">Oda zako zitaonekana hapa.</p></div>
      </section>
      <div class="is-boda-section">
        <div class="is-boda-panel is-boda-board">
        <div class="is-boda-heading"><span>🏍️ 🛺</span><div><h2>Boda Boda na Bajaji</h2><p>Orodha ya madereva waliothibitishwa wa pikipiki na bajaji walio tayari kupokea safari.</p></div></div>
        <p class="is-muted">Madereva wa Boda Boda na Bajaji huonekana baada ya uthibitisho wa Authority Press na ruhusa hai. Safari ya bidhaa za Sokoni inapatikana kwa Boda Boda pekee.</p>
        <button class="is-button" type="button" id="isRefreshRiders">Angalia bodaboda waliopo</button>
        <div class="is-vendors" id="isPublicRiders"><p class="is-muted">Orodha ya bodaboda itasasishwa hapa.</p></div>
        </div>
        <div class="is-boda-panel is-boda-passenger">
        <h3 class="is-boda-title">Omba safari ya abiria</h3>
        <p class="is-muted">Weka eneo la kuanzia na unakoenda. Dereva na abiria watajadiliana nauli moja kwa moja; malipo hayapiti Authority Press.</p>
        <form class="is-form" id="isPassengerTripForm">
          <div><label for="isPassengerName">Jina lako</label><input id="isPassengerName" maxlength="120" required placeholder="Jina kamili"></div>
          <div><label for="isPassengerPhone">Namba ya simu</label><input id="isPassengerPhone" type="tel" inputmode="tel" maxlength="20" required placeholder="07XXXXXXXX"></div>
          <div><label for="isPassengerPickupArea">Eneo la kuchukuliwa</label><input id="isPassengerPickupArea" maxlength="180" required placeholder="Mfano: Mlimani City, Dar es Salaam"></div>
          <button class="is-button" id="isPassengerPickupGps" type="button">Tumia GPS ya eneo la kuchukuliwa</button>
          <div class="is-status" id="isPassengerPickupStatus" role="status" aria-live="polite"></div>
          <div><label for="isPassengerDestination">Unakoenda</label><input id="isPassengerDestination" maxlength="180" required placeholder="Jina la eneo unakoenda"></div>
          <div><label for="isPassengerNote">Maelezo ya ziada (si lazima)</label><input id="isPassengerNote" maxlength="500" placeholder="Alama ya eneo au maelekezo"></div>
          <button class="is-button primary" type="submit" id="isPassengerTripSubmit">Tuma ombi la safari</button>
        </form>
        <div class="is-status" id="isPassengerTripStatus" role="status" aria-live="polite"></div>
        <h3 style="margin-top:22px">Safari za abiria nilizoomba</h3>
        <button class="is-button" type="button" id="isRefreshPassengerTrips">Sasisha safari za abiria</button>
        <div class="is-vendors" id="isPassengerTrips"><p class="is-muted">Maombi na makubaliano ya safari yataonekana hapa.</p></div>
        </div>
        <div class="is-boda-panel is-boda-register" id="isRiderRegistration" style="display:none">
        <h3 class="is-boda-title">Jiunge kama dereva wa Boda Boda au Bajaji</h3>
        <p class="is-muted">Ada ya usajili ni <strong>TZS 5,000 kwa miezi mitatu (siku 90)</strong>. Jaza taarifa zako kwanza, kisha lipa kwa kutumia maelekezo yaliyo hapa chini. Authority Press itakagua taarifa na kuthibitisha malipo kabla ya kukupa ruhusa.</p>
        <div class="is-payment" id="isRiderPaymentInstructions" style="display:block">
          <strong>MAELEKEZO YA MALIPO YA USAFIRI SOKONI</strong><br>
          Mtoa huduma / Mtandao: <strong><span class="ione-halopesa-provider"><span class="ione-halopesa-mark" aria-hidden="true">HP</span>HaloPesa</span></strong><br>
          Jina la mfanyabiashara: <strong>DERRICK KIPAJI OF AFRIKA &amp; CO</strong><br>
          Namba ya malipo: <strong>23544652</strong><br>
          Ada: <strong>TZS 5,000</strong><br>
          Muda wa ruhusa: <strong>Miezi 3 (siku 90)</strong><br>
          Baada ya kutuma maombi, lipa ada hii. Ruhusa haitafunguliwa mpaka Authority Press ithibitishe malipo kwa mkono.
        </div>
        <form class="is-form" id="isRiderForm">
          <div><label for="isRiderName">Jina kamili</label><input id="isRiderName" maxlength="120" required autocomplete="name" placeholder="Andika jina lako kamili"></div>
          <div><label for="isRiderPhone">Namba yako ya simu</label><input id="isRiderPhone" type="tel" inputmode="tel" maxlength="20" required placeholder="Mfano: 07XXXXXXXX"></div>
          <div><label for="isRiderVehicleType">Aina ya usafiri</label><select id="isRiderVehicleType" required><option value="boda">🏍️ Boda Boda</option><option value="bajaji">🛺 Bajaji</option></select></div>
          <div><label for="isRiderDocumentType">Chagua kitambulisho kimoja</label><select id="isRiderDocumentType" required><option value="">Chagua aina ya kitambulisho</option><option value="driving_license">Leseni ya udereva</option><option value="national_id">Kitambulisho cha Taifa (NIDA)</option><option value="rider_group_id">Kitambulisho cha kikundi cha bodaboda</option></select></div>
          <div><label for="isRiderProfileFile">Pakia picha yako ya wasifu</label><input id="isRiderProfileFile" type="file" accept="image/jpeg,image/png,image/webp" required><small class="is-muted">Picha itaonekana kwa watumiaji wa Sokoni. Tumia picha yako halisi, hadi MB 3.</small></div>
          <div><label for="isRiderIdentityFile">Pakia picha au PDF ya kitambulisho</label><input id="isRiderIdentityFile" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required><small class="is-muted">Faili la faragha, hadi MB 5. Litaonekana kwa Authority Press pekee.</small></div>
          <div><label for="isRiderPlate">Namba ya usajili wa chombo</label><input id="isRiderPlate" maxlength="24" required placeholder="Mfano: MC 123 ABC au namba ya bajaji"></div>
          <div id="isBodaGroupFields"><div><label for="isRiderGroup">Jina la kikundi cha bodaboda</label><input id="isRiderGroup" maxlength="140" required placeholder="Jina la kikundi chako"></div>
          <div><label for="isRiderChairmanPhone">Namba ya simu ya mwenyekiti wa kikundi</label><input id="isRiderChairmanPhone" type="tel" inputmode="tel" maxlength="20" required placeholder="Mfano: 07XXXXXXXX"></div></div>
          <button class="is-button primary" type="submit" id="isRiderSubmit">Tuma maombi ya usafiri</button>
        </form>
        <div class="is-status" id="isRiderApplyStatus" role="status" aria-live="polite"></div>
        </div>
        <div id="isRiderDashboard" class="is-boda-panel is-boda-dashboard" style="display:none;margin-top:16px">
          <h3>Eneo la dereva</h3>
          <div class="is-status" id="isRiderStatus" role="status" aria-live="polite"></div>
          <button class="is-button" type="button" id="isRiderActivate">ACTIVATE</button><button class="is-button" type="button" id="isRiderDeactivate">NOT ACTIVE</button>
          <p class="is-muted" style="margin:12px 0">Picha uliyowasilisha wakati wa usajili ndiyo picha yako ya wasifu inayoonekana kwa wateja baada ya Authority Press kuthibitisha maombi yako. Huhitaji kuipakia tena.</p>
          <button class="is-button" type="button" id="isRefreshOpenTrips">Sasisha maombi ya safari</button>
          <div class="is-vendors" id="isOpenTrips"></div>
        <h3 style="margin-top:22px">Safari zangu</h3>
        <button class="is-button" type="button" id="isRefreshDeliveries">Sasisha safari</button>
        <div class="is-vendors" id="isMyDeliveries"><p class="is-muted">Safari ulizohusika nazo zitaonekana hapa.</p></div>
        <div id="isLiveMap" style="display:none;width:100%;height:300px;border-radius:14px;overflow:hidden;margin-top:14px;background:#dce8df"></div>
        <div class="is-status" id="isMapStatus" role="status" aria-live="polite"></div>
      </div>
      <p class="is-footer">I|ONE Sokoni • Soko la karibu, kwa uwazi na uaminifu.</p>
    </main>`;
  document.body.appendChild(overlay);

  const $ = (id) => document.getElementById(id);
  const escText = (value) => String(value == null ? "" : value);
  function setStatus(id, message, error) {
    const el = $(id);
    if (!el) return;
    el.textContent = message || "";
    el.classList.toggle("error", !!error);
  }
  function open(isRideHailing) {
    overlay.classList.remove("is-registration-only", "is-register-vendor", "is-register-rider", "is-ride-hailing");
    if (isRideHailing) overlay.classList.add("is-ride-hailing");
    const brand = overlay.querySelector(".is-brand");
    if (brand) brand.textContent = isRideHailing ? "I|ONE • RIDE HAILING" : "I|ONE • SOKONI";
    overlay.style.display = "block";
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    try {
      const rawDraft = localStorage.getItem("ioneSokoniOfflineOrderDraftV1");
      const draft = rawDraft ? JSON.parse(rawDraft) : null;
      const draftAge = draft && draft.saved_at ? Date.now() - Date.parse(draft.saved_at) : Infinity;
      if (draft && draftAge >= 0 && draftAge < 7 * 24 * 60 * 60 * 1000) {
        if (!sokoniCart.length && Array.isArray(draft.items)) {
          sokoniCart = draft.items.filter((item) => item && item.product_id && Number(item.quantity) > 0).map((item) => ({
            id: String(item.product_id), product_name: String(item.product_name || "Bidhaa"),
            quantity: Number(item.quantity), unit_name: String(item.unit_name || ""),
            price_tzs: Number(item.price_tzs || 0), vendor_name: String(item.vendor_name || "Mama Sokoni")
          }));
          persistSokoniCart();
          renderSokoniCart();
        }
        if (!$("isBuyerName").value) $("isBuyerName").value = String(draft.buyer_name || "");
        if (!$("isBuyerPhone").value) $("isBuyerPhone").value = String(draft.buyer_phone || "");
        if (!$("isOrderNote").value) $("isOrderNote").value = String(draft.buyer_note || "");
        if ($("isWantsDelivery")) $("isWantsDelivery").checked = !!draft.wants_delivery;
        if (draft.wants_delivery && $("isDeliveryAddress")) $("isDeliveryAddress").value = String(draft.delivery_address || "");
        if (sokoniCart.length) {
          $("isOrderPanel").style.display = "block";
          setStatus("isOrderStatus", "Rasimu ya oda imehifadhiwa kwenye simu hii. Kagua bidhaa na taarifa, kisha bonyeza Tuma oda ukiwa na intaneti.");
        }
      } else if (rawDraft) localStorage.removeItem("ioneSokoniOfflineOrderDraftV1");
    } catch (_) {}
    loadStatus();
    loadProductCatalog();
    loadMyOrders();
    loadPublicRiders();
    loadRiderStatus();
    loadPassengerTrips();
    if (sokoniRefreshHandle) clearInterval(sokoniRefreshHandle);
    sokoniRefreshHandle = setInterval(() => { if (overlay.style.display !== "none") { loadMyOrders(); loadMyDeliveries(); loadPublicRiders(); loadPassengerTrips(); invoke("rider_heartbeat").catch(() => {}); if ($("isRiderDashboard").style.display !== "none") loadOpenTrips(); } }, 20000);
  }
  function close() {
    overlay.classList.remove("is-registration-only", "is-register-vendor", "is-register-rider", "is-ride-hailing");
    const brand = overlay.querySelector(".is-brand");
    if (brand) brand.textContent = "I|ONE • SOKONI";
    ["isVendorRegistration", "isVendorStatusSection", "isRiderRegistration"].forEach(id => { const section = $(id); if (section) section.style.display = "none"; });
    overlay.style.display = "none";
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (sokoniRefreshHandle) { clearInterval(sokoniRefreshHandle); sokoniRefreshHandle = null; }
    if (riderWatchId !== null && navigator.geolocation) { navigator.geolocation.clearWatch(riderWatchId); riderWatchId = null; }
  }
  async function readySession() {
    if (typeof heavensSupabase === "undefined") throw new Error("Huduma haijaunganishwa. Tafadhali pakia upya ukurasa.");
    let result = await heavensSupabase.auth.getSession();
    if (result.error) throw result.error;
    if (!result.data.session) {
      const signed = await heavensSupabase.auth.signInAnonymously();
      if (signed.error) throw signed.error;
    }
  }
  const sokoniTranslations = {
    "Method not allowed.":"Njia ya ombi hairuhusiwi.",
    "Server configuration is missing.":"Huduma haijasanidiwa kikamilifu. Tafadhali jaribu baadaye.",
    "Invalid request.":"Ombi si sahihi.",
    "Your session is not ready. Please reload and try again.":"Kipindi chako hakijawa tayari. Pakia ukurasa upya kisha ujaribu tena.",
    "Your session is not ready. Reload and try again.":"Kipindi chako hakijawa tayari. Pakia ukurasa upya kisha ujaribu tena.",
    "Your session is not ready. Please reload and try again.":"Kipindi chako hakijawa tayari. Pakia ukurasa upya kisha ujaribu tena.",
    "Please enter your name and a valid Tanzania phone number.":"Weka jina lako na namba sahihi ya simu ya Tanzania.",
    "Could not check your Sokoni access.":"Imeshindikana kukagua ruhusa yako ya Sokoni.",
    "Could not check your existing request.":"Imeshindikana kukagua ombi lako la awali.",
    "Your request is already waiting for Authority Press to confirm payment.":"Ombi lako tayari linasubiri Authority Press ithibitishe malipo.",
    "A request is already pending. Refresh to check its status.":"Tayari una ombi linalosubiri. Sasisha ukurasa kuangalia hali yake.",
    "We could not submit your request. Please try again.":"Imeshindikana kutuma ombi lako. Tafadhali jaribu tena.",
    "Request received. Pay TZS 1,000 using the official I|ONE manual payment instructions. Access opens only after Authority Press confirms receipt.":"Ombi limepokelewa. Lipa TZS 1,000 kwa kutumia maelekezo rasmi ya malipo ya I|ONE. Ruhusa itafunguliwa baada ya Authority Press kuthibitisha kupokea malipo.",
    "Could not load your Sokoni status.":"Imeshindikana kupakia hali yako ya Sokoni.",
    "Could not load Sokoni products.":"Imeshindikana kupakia bidhaa za Sokoni.",
    "Could not load verified sellers.":"Imeshindikana kupakia wauzaji waliothibitishwa.",
    "Could not load your product listings.":"Imeshindikana kupakia bidhaa zako.",
    "Could not verify your vendor access.":"Imeshindikana kuthibitisha ruhusa yako ya muuzaji.",
    "Your Sokoni access is not active. Contact Authority Press to renew.":"Ruhusa yako ya Sokoni haitumiki. Wasiliana na Authority Press ili kuhuisha.",
    "Enter a product name, valid price, unit and available quantity.":"Weka jina la bidhaa, bei sahihi, kipimo na kiasi kilichopo.",
    "Product not found in your own listings.":"Bidhaa haikupatikana kwenye orodha yako.",
    "Choose a JPG, PNG or WebP photo up to 5 MB.":"Chagua picha ya JPG, PNG au WebP isiyozidi MB 5.",
    "Product photos must be 5 MB or smaller.":"Picha ya bidhaa haipaswi kuzidi MB 5.",
    "Could not upload product photo. Try a smaller image.":"Imeshindikana kupakia picha. Jaribu picha ndogo zaidi.",
    "Could not save product listing.":"Imeshindikana kuhifadhi bidhaa.",
    "Product listing saved.":"Bidhaa imehifadhiwa.",
    "Could not remove product listing.":"Imeshindikana kufuta bidhaa.",
    "Product removed.":"Bidhaa imefutwa.",
    "Enter your name, valid phone number and a valid quantity.":"Weka jina, namba sahihi ya simu na kiasi sahihi.",
    "For Boda Yangu, enter the delivery address and share your current map location.":"Kwa Boda Yangu, weka anwani ya kupeleka na uchague eneo lako kwenye ramani.",
    "This product is unavailable or the requested quantity is no longer in stock.":"Bidhaa haipatikani au kiasi ulichoomba hakipo tena.",
    "You cannot order your own listing.":"Huwezi kuagiza bidhaa uliyoiorodhesha mwenyewe.",
    "This seller's Sokoni access is not currently active.":"Ruhusa ya Sokoni ya muuzaji huyu haitumiki kwa sasa.",
    "Could not send your order request. Please retry.":"Imeshindikana kutuma oda. Tafadhali jaribu tena.",
    "Ombi limetumwa kwa muuzaji. Muuzaji atapitia ombi na kuwasiliana nawe kwa namba uliyotoa.":"Ombi limetumwa kwa muuzaji. Atalipitia na kuwasiliana nawe kwa namba uliyotoa.",
    "Could not load Sokoni order requests.":"Imeshindikana kupakia oda za Sokoni.",
    "Invalid order update.":"Mabadiliko ya oda si sahihi.",
    "Active Sokoni vendor access is required.":"Unahitaji ruhusa hai ya muuzaji wa Sokoni.",
    "Order request not found in your seller account.":"Oda haikupatikana kwenye akaunti yako ya muuzaji.",
    "This order cannot be changed to that status.":"Hali hii haiwezi kutumika kwenye oda hiyo.",
    "Another action already updated this order. Refresh and retry.":"Oda imesasishwa na hatua nyingine. Sasisha kisha ujaribu tena.",
    "Not enough stock remains to accept this order.":"Bidhaa iliyobaki haitoshi kukubali oda hii.",
    "Stock changed while accepting. Refresh the order and try again.":"Kiasi cha bidhaa kimebadilika. Sasisha oda kisha ujaribu tena.",
    "Order accepted and stock updated.":"Oda imekubaliwa na kiasi cha bidhaa kimesasishwa.",
    "Order status was not saved. Refresh and try again.":"Hali ya oda haikuhifadhiwa. Sasisha kisha ujaribu tena.",
    "Enter the pickup address and share its map location.":"Weka anwani ya kuchukulia bidhaa na uchague eneo lake kwenye ramani.",
    "Could not save the pickup location.":"Imeshindikana kuhifadhi eneo la kuchukulia bidhaa.",
    "Pickup location saved for Boda Yangu requests.":"Eneo la kuchukulia bidhaa limehifadhiwa kwa maombi ya Boda Yangu.",
    "Enter your name and a valid Tanzania phone number.":"Weka jina lako na namba sahihi ya simu ya Tanzania.",
    "Your Boda Yangu rider profile already exists. Check its status below.":"Taarifa zako za dereva wa Boda Yangu tayari zipo. Angalia hali yake hapa chini.",
    "Your rider application is already waiting for Authority Press.":"Ombi lako la udereva tayari linasubiri Authority Press.",
    "Could not submit the rider application. Please retry.":"Imeshindikana kutuma ombi la udereva. Tafadhali jaribu tena.",
    "Rider application submitted. Authority Press must verify you before you can receive trips.":"Ombi la udereva limetumwa. Authority Press lazima ikuthibitishe kabla ya kupokea safari.",
    "Could not load rider status.":"Imeshindikana kupakia hali ya dereva.",
    "Only Authority Press verified riders can change availability.":"Madereva waliothibitishwa na Authority Press pekee ndio wanaoweza kuwasha upatikanaji.",
    "Complete your current trip before becoming available again.":"Kamilisha safari uliyonayo kabla ya kupokea nyingine.",
    "Could not update rider availability.":"Imeshindikana kusasisha upatikanaji wa dereva.",
    "Could not load the available rider board.":"Imeshindikana kupakia orodha ya bodaboda waliopo.",
    "This order is not available in your account.":"Oda hii haipatikani kwenye akaunti yako.",
    "This accepted order does not have a valid delivery destination.":"Oda iliyokubaliwa haina eneo sahihi la kupeleka bidhaa.",
    "The seller must save a valid pickup address and map location before requesting Boda Yangu.":"Muuzaji lazima ahifadhi anwani na eneo sahihi la kuchukulia kabla ya kuomba Boda Yangu.",
    "A Boda Yangu request already exists for this order.":"Tayari kuna ombi la Boda Yangu kwa oda hii.",
    "Could not send the delivery request.":"Imeshindikana kutuma ombi la usafirishaji.",
    "Delivery request sent to available verified riders. Delivery fee will be shown separately and must be confirmed by both sides.":"Ombi la usafirishaji limetumwa kwa madereva waliothibitishwa na walio tayari. Ada itaonyeshwa kando na lazima ikubaliwe na mnunuzi na muuzaji.",
    "Turn on your availability to see delivery requests.":"Washa upatikanaji wako ili kuona maombi ya safari.",
    "Could not load delivery requests.":"Imeshindikana kupakia maombi ya safari.",
    "Only available, verified riders with a recent heartbeat can accept trips.":"Madereva waliothibitishwa, walio tayari na waliothibitisha upatikanaji hivi karibuni pekee ndio wanaoweza kukubali safari.",
    "Finish your current trip before accepting another.":"Kamilisha safari uliyonayo kabla ya kukubali nyingine.",
    "Your rider account is already reserved for another trip. Refresh the board.":"Akaunti yako ya dereva imehifadhiwa kwa safari nyingine. Sasisha orodha.",
    "Another rider accepted this trip first. Refresh the board.":"Dereva mwingine amekubali safari hii kwanza. Sasisha orodha.",
    "Enter a valid delivery fee in TZS.":"Weka ada sahihi ya usafirishaji kwa TZS.",
    "Only the assigned rider can set the fee before pickup.":"Dereva aliyepewa safari pekee ndiye anayeweza kuweka ada kabla ya kuchukua bidhaa.",
    "Could not save the delivery fee.":"Imeshindikana kuhifadhi ada ya usafirishaji.",
    "Delivery fee proposed. Buyer and seller must both confirm it.":"Ada ya usafirishaji imependekezwa. Mnunuzi na muuzaji wote wawili lazima waikubali.",
    "A delivery fee must be proposed first, and only the buyer or seller can confirm it.":"Lazima ada ipendekezwe kwanza; mnunuzi au muuzaji pekee ndiye anayeweza kuithibitisha.",
    "Could not confirm the delivery fee.":"Imeshindikana kuthibitisha ada ya usafirishaji.",
    "Your delivery-fee confirmation has been saved.":"Uthibitisho wako wa ada ya usafirishaji umehifadhiwa.",
    "Pickup is locked until both buyer and seller confirm the delivery fee.":"Kuchukua bidhaa kumezuiwa hadi mnunuzi na muuzaji wote wakubali ada.",
    "Mark the parcel picked up before marking it delivered.":"Thibitisha kwanza kuwa bidhaa imechukuliwa kabla ya kusema imefikishwa.",
    "Invalid GPS coordinates.":"Taarifa za GPS si sahihi.",
    "Live location is available only on your assigned trip after the delivery fee is confirmed.":"Eneo la moja kwa moja linapatikana kwenye safari uliyopewa tu baada ya ada kuthibitishwa.",
    "Trip is no longer active; live location sharing has stopped.":"Safari haipo tena kwenye shughuli; kushiriki eneo kumesimama.",
    "Could not load your delivery trips.":"Imeshindikana kupakia safari zako.",
    "Only the buyer or seller can complete a delivered trip.":"Mnunuzi au muuzaji pekee ndiye anayeweza kukamilisha safari iliyofikishwa.",
    "Could not complete the delivery.":"Imeshindikana kukamilisha usafirishaji.",
    "Delivery completed. Live location sharing has stopped.":"Usafirishaji umekamilika. Kushiriki eneo la moja kwa moja kumesimama.",
    "Authority Press session expired. Unlock Authority Press again.":"Kipindi cha Authority Press kimeisha. Fungua Authority Press tena.",
    "Could not load Sokoni dashboard data.":"Imeshindikana kupakia taarifa za dashibodi ya Sokoni.",
    "Could not calculate confirmed Sokoni payments.":"Imeshindikana kuhesabu malipo yaliyothibitishwa ya Sokoni.",
    "This rider application has already been reviewed.":"Ombi hili la dereva tayari limekaguliwa.",
    "Rider application rejected.":"Ombi la dereva limekataliwa.",
    "Rider verified. They can now sign in to Boda Yangu and turn availability on.":"Dereva amethibitishwa. Sasa anaweza kuingia Boda Yangu na kuwasha upatikanaji.",
    "This request has already been reviewed. Refresh the dashboard.":"Ombi hili tayari limekaguliwa. Sasisha dashibodi.",
    "Could not save the decision. Please retry.":"Imeshindikana kuhifadhi uamuzi. Tafadhali jaribu tena.",
    "Request marked as not approved.":"Ombi limewekwa kuwa halijaidhinishwa.",
    "Could not verify vendor record.":"Imeshindikana kuthibitisha taarifa za muuzaji.",
    "Payment decision could not activate vendor access. No approval was recorded; retry safely.":"Uamuzi wa malipo haukuweza kufungua ruhusa ya muuzaji. Hakuna idhini iliyorekodiwa; kagua taarifa kisha ujaribu tena.",
    "Approval was rolled back because payment history could not be saved. Refresh and retry after checking the record.":"Idhini imerudishwa nyuma kwa sababu historia ya malipo haikuhifadhiwa. Kagua rekodi, sasisha kisha ujaribu tena.",
    "Payment confirmed and Sokoni access activated for 30 days.":"Malipo yamethibitishwa na ruhusa ya Sokoni imefunguliwa kwa siku 30.",
    "Unknown Sokoni action.":"Hatua ya Sokoni haijatambuliwa.",
    "Sokoni is temporarily unavailable. Please try again.":"Sokoni haipatikani kwa muda. Tafadhali jaribu tena."
  };
  function swahiliMessage(value) {
    const message = String(value || "");
    return sokoniTranslations[message] || message;
  }
  async function invoke(action, extra) {
    await readySession();
    const result = await heavensSupabase.functions.invoke("ione-sokoni", { body: Object.assign({ action }, extra || {}) });
    if (result.error) {
      let message = result.data?.error || "";
      const response = result.error.context;
      if (!message && response && typeof response.clone === "function") {
        try {
          const payload = await response.clone().json();
          message = payload?.error || payload?.message || "";
        } catch (_) {}
      }
      if (!message) message = result.error.message || "Ombi halikukamilika. Jaribu tena.";
      if (/edge function returned a 2xx status code/i.test(message)) {
        message = "Seva imerudisha hitilafu isiyoeleweka. Tumia akaunti tofauti na muuzaji, kisha hakikisha jina, simu, kiasi na taarifa za uwasilishaji zimejazwa.";
      }
      throw new Error(swahiliMessage(message) || "Ombi halikukamilika. Jaribu tena.");
    }
    if (!result.data || result.data.success !== true) throw new Error(swahiliMessage(result.data?.error) || "Ombi halikukamilika. Jaribu tena.");
    if (result.data.message) result.data.message = swahiliMessage(result.data.message);
    return result.data;
  }
  async function loadStatus() {
    setStatus("isMyStatus", "Inapakia hali yako…");
    try {
      const data = await invoke("my_status");
      if (data.vendor) {
        if ($("isVendorName") && data.vendor.vendor_name) $("isVendorName").value = data.vendor.vendor_name;
        if ($("isVendorPhone") && data.vendor.phone_number) $("isVendorPhone").value = data.vendor.phone_number;
        if ($("isMarketName")) $("isMarketName").value = data.vendor.market_name || "";
        if ($("isMarketRegion")) $("isMarketRegion").value = data.vendor.region || "";
        if ($("isVendorRegistrationTitle")) $("isVendorRegistrationTitle").textContent = "Huisha ruhusa ya Mama Sokoni";
        if ($("isVendorRegistrationIntro")) $("isVendorRegistrationIntro").textContent = "Duka lako tayari limesajiliwa. Lipa TZS 1,000 kwa siku 30 kwa njia ya mkono, kisha tuma ombi. Authority Press itathibitisha malipo kabla ya kurejesha ruhusa. Bidhaa, bei, stock na historia ya oda vitabaki kama vilivyo.";
        if ($("isSubmit")) $("isSubmit").textContent = "Tuma ombi la kuongeza muda";
      } else {
        if ($("isVendorRegistrationTitle")) $("isVendorRegistrationTitle").textContent = "Jiunge kama muuzaji";
        if ($("isVendorRegistrationIntro")) $("isVendorRegistrationIntro").textContent = "Jaza jina na namba yako ya simu. Ada ni TZS 1,000 kwa siku 30 kwa malipo ya mkono. Authority Press itathibitisha malipo kabla ya kufungua ruhusa.";
        if ($("isSubmit")) $("isSubmit").textContent = "Tuma ombi la kujiunga";
      }
      if (data.vendor) {
        const preview = $("isVendorProfilePreview");
        if (preview) {
          if (data.vendor.profile_photo_url) { preview.src = data.vendor.profile_photo_url; preview.style.display = "block"; }
          else { preview.removeAttribute("src"); preview.style.display = "none"; }
        }
        const presenceButton = $("isVendorPresenceToggle");
        const presenceLabel = $("isVendorPresenceLabel");
        if (presenceButton && presenceLabel) {
          presenceButton.dataset.isAtMarket = data.vendor.is_at_market ? "true" : "false";
          presenceLabel.textContent = data.vendor.is_at_market ? "🟢 Hali yako: Nipo sokoni" : "⚪ Hali yako: Sipo sokoni";
          presenceButton.textContent = data.vendor.is_at_market ? "Weka: Sipo sokoni" : "Weka: Nipo sokoni";
        }
      }
      if (data.active) {
        const date = new Date(data.vendor.paid_until).toLocaleDateString("sw-TZ", { year: "numeric", month: "long", day: "numeric" });
        setStatus("isMyStatus", "Ruhusa yako inatumika. Inaisha tarehe " + date + ". Unaweza kuendelea kwenye Sokoni.");
        $("isSellerTools").style.display = "block";
        loadMyProducts();
        loadVendorCatalogue();
      } else if (data.requests?.[0]?.status === "pending") {
        $("isSellerTools").style.display = "none";
        setStatus("isMyStatus", "Ombi lako linasubiri uthibitisho wa malipo kutoka Authority Press.");
        $("isPaymentInstructions").style.display = "block";
      } else if (data.vendor && data.vendor.status === "active" && Date.parse(data.vendor.paid_until) <= Date.now()) {
        $("isSellerTools").style.display = "none";
        const expiredDate = new Date(data.vendor.paid_until).toLocaleDateString("sw-TZ", { year: "numeric", month: "long", day: "numeric" });
        const lastRejected = data.requests?.[0]?.status === "rejected" ? " Ombi la mwisho halikuidhinishwa; unaweza kutuma ombi jipya baada ya kulipa tena au kuwasiliana na Support." : "";
        setStatus("isMyStatus", "Ruhusa yako ya Sokoni iliisha tarehe " + expiredDate + ". Bidhaa, bei, stock na historia ya oda zimehifadhiwa lakini zimefichwa kwa wanunuzi. Lipa TZS 1,000 kwa siku 30 kwa njia ya mkono, kisha tuma ombi la kuongeza muda hapa. Authority Press itathibitisha malipo kabla ya kurejesha duka." + lastRejected);
      } else {
        $("isSellerTools").style.display = "none";
        setStatus("isMyStatus", "Bado huna ruhusa inayotumika ya Sokoni. Tuma ombi la kujiunga hapo juu.");
      }
    } catch (e) {
      setStatus("isMyStatus", e.message || "Imeshindikana kupakia hali.", true);
    }
  }
  let editingProductId = null;
  function makeProductEntry(product) {
    const row=document.createElement("fieldset"); row.className="is-product-entry";
    row.style.cssText="border:1px solid #3b654a;border-radius:12px;padding:12px;margin:0 0 10px;min-width:0";
    if(product?.id) row.dataset.productId=product.id;
    const legend=document.createElement("legend"); legend.className="is-muted"; legend.textContent="Bidhaa "+($("isProductRows").children.length+1); row.appendChild(legend);
    const field=(labelText,key,placeholder,type)=>{const wrap=document.createElement("div");wrap.style.marginBottom="9px";const label=document.createElement("label");label.textContent=labelText;const input=document.createElement("input");input.dataset.field=key;input.placeholder=placeholder||"";input.required=key!=="description";input.maxLength=key==="product_name"?140:key==="description"?1200:key==="unit_name"?40:30;if(type)input.type=type;if(key==="price_tzs"){input.min="0";input.step="1";input.inputMode="numeric";}if(key==="stock_quantity"){input.min="0";input.step="0.1";input.inputMode="decimal";}if(product)input.value=product[key]==null?"":String(product[key]);wrap.append(label,input);row.appendChild(wrap);};
    field("Jina la bidhaa","product_name","Mfano: Nyanya");field("Maelezo (si lazima)","description","Maelezo mafupi");field("Bei kwa TZS","price_tzs","Bei","number");field("Kipimo","unit_name","Mfano: kilo, fungu, kreti");field("Kiasi kilichopo","stock_quantity","Mfano: 10","number");
    if($("isProductRows").children.length>0||product?.id){const remove=document.createElement("button");remove.type="button";remove.className="is-button";remove.textContent="Ondoa bidhaa hii";remove.addEventListener("click",()=>{row.remove();renumberProductEntries();});row.appendChild(remove);}
    return row;
  }
  function renumberProductEntries(){[...$("isProductRows").children].forEach((row,i)=>{const legend=row.querySelector("legend");if(legend)legend.textContent="Bidhaa "+(i+1);});}
  function addProductEntry(product){const row=makeProductEntry(product);$("isProductRows").appendChild(row);renumberProductEntries();return row;}
  function resetProductForm(){editingProductId=null;$("isProductForm").reset();$("isProductRows").replaceChildren();addProductEntry();$("isProductSave").textContent="Hifadhi mabadiliko";$("isProductCancel").style.display="none";$("isAddProductRow").style.display="none";$("isProductForm").style.display="none";setStatus("isProductStatus","");}
  function fillProductEntry(product){$("isProductRows").replaceChildren();const row=addProductEntry(product);row.dataset.productId=product.id;editingProductId=product.id;$("isProductPhoto").value="";$("isProductSave").textContent="Hifadhi mabadiliko";$("isProductCancel").style.display="inline-block";$("isAddProductRow").style.display="none";$("isProductForm").style.display="grid";}
  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const value = String(reader.result || "");
        resolve(value.includes(",") ? value.slice(value.indexOf(",") + 1) : value);
      };
      reader.onerror = () => reject(new Error("Imeshindikana kusoma picha."));
      reader.readAsDataURL(file);
    });
  }
  let sokoniDepartmentFilter = "";
  let sokoniProductSearch = "";
  let sokoniPublicProducts = [];
  function renderProductRows(container, products, own) {
    container.replaceChildren();
    if (!products.length) {
      const empty = document.createElement("p");
      empty.className = "is-muted";
      empty.textContent = own ? "Bado hujaweka bidhaa. Tumia fomu iliyo juu kuanza." : "Bado hakuna bidhaa zinazopatikana kwenye orodha.";
      container.appendChild(empty);
      return;
    }
    const matchesSearch = product => {
      const query = sokoniProductSearch.trim().toLocaleLowerCase();
      return !query || [product.product_name, product.category_name, product.vendor_name, product.description].some(value => String(value || "").toLocaleLowerCase().includes(query));
    };
    if (!own) {
      const filterBox = $("isDepartmentFilters");
      const categories = [...new Set(products.map(p => String(p.category_name || "Bidhaa nyingine")))];
      if (!categories.includes(sokoniDepartmentFilter)) sokoniDepartmentFilter = categories[0] || "";
      if (filterBox) {
        filterBox.replaceChildren();
        categories.forEach(category => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = category;
          button.setAttribute("aria-pressed", sokoniDepartmentFilter === category ? "true" : "false");
          button.addEventListener("click", () => {
            sokoniDepartmentFilter = category;
            renderProductRows(container, sokoniPublicProducts, false);
          });
          filterBox.appendChild(button);
        });
      }
    }
    const visibleProducts = own ? products : products.filter(product =>
      String(product.category_name || "Bidhaa nyingine") === sokoniDepartmentFilter && matchesSearch(product)
    );
    if (!visibleProducts.length) {
      const empty = document.createElement("p");
      empty.className = "is-muted";
      empty.textContent = "Hakuna bidhaa katika kundi hili zinazolingana na utafutaji. Chagua kundi jingine au badili neno la kutafuta.";
      container.appendChild(empty);
      return;
    }
    // Customer storefront: ONE shared product box. Category buttons filter this
    // same track; never create per-category sections or mix categories together.
    container.classList.add("is-product-track");
    container.classList.toggle("is-single-product", visibleProducts.length === 1);
    visibleProducts.forEach(product => {
      const card = document.createElement("div");
      card.className = "is-product";
      if (product.photo_url) {
        const img = document.createElement("img");
        img.src = product.photo_url; img.alt = escText(product.product_name); img.loading = "lazy";
        card.appendChild(img);
      } else {
        const placeholder = document.createElement("div");
        placeholder.style.cssText = "width:100%;height:105px;border-radius:9px;background:#f1eadf;display:grid;place-items:center;color:#80684e;font-size:22px";
        placeholder.textContent = "I|ONE"; card.appendChild(placeholder);
      }
      const detail = document.createElement("div");
      const title = document.createElement("strong"); title.textContent = escText(product.product_name);
      const clothing = /mavazi|viatu|nguo|clothing|apparel|shoes/i.test(String(product.category_name || ""));
      const price = document.createElement("p"); price.textContent = "TZS " + Number(product.price_tzs || 0).toLocaleString("en-TZ") + " / " + (clothing ? "Ukubwa: " : "Kipimo: ") + escText(product.unit_name);
      const stock = document.createElement("p"); stock.textContent = "Stock: " + escText(product.stock_quantity);
      detail.append(title, price, stock);
      if (!own) {
        const seller = document.createElement("p");
        seller.textContent = (product.vendor_name || "Muuzaji wa Sokoni") + (product.vendor_is_at_market ? " • 🟢 Yupo sokoni" : "");
        detail.appendChild(seller);
      } else if (product.description) {
        const desc = document.createElement("p"); desc.textContent = escText(product.description); detail.appendChild(desc);
      }
      if (own && product.catalog_item_id) {
        const badge = document.createElement("p"); badge.className = "is-muted"; badge.textContent = "Bidhaa hii inasimamiwa kupitia Katalogi Kuu. Badili bei, kipimo au stock kwenye katalogi."; detail.appendChild(badge);
      } else if (own) {
        const actions = document.createElement("div"); actions.className = "is-product-actions";
        const edit = document.createElement("button"); edit.type = "button"; edit.textContent = "Hariri";
        edit.addEventListener("click", () => { fillProductEntry(product); $("isProductForm").scrollIntoView({ behavior: "smooth", block: "start" }); });
        const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Futa";
        remove.addEventListener("click", async () => {
          if (!window.confirm("Unataka kufuta bidhaa hii?")) return;
          try { const result = await invoke("delete_product", { product_id: product.id }); setStatus("isProductStatus", result.message); await loadMyProducts(); await loadProductCatalog(); }
          catch (e) { setStatus("isProductStatus", e.message || "Imeshindikana kufuta bidhaa.", true); }
        });
        actions.append(edit, remove); detail.appendChild(actions);
      } else {
        const actions = document.createElement("div"); actions.className = "is-product-actions";
        const add = document.createElement("button"); add.type = "button"; add.textContent = "Ongeza kwenye kikapu";
        add.addEventListener("click", () => addProductToCart(product)); actions.appendChild(add); detail.appendChild(actions);
      }
      card.appendChild(detail); container.appendChild(card);
    });
  }
  function renderVendorCatalogue(data) {
    const box = $("isVendorCatalogueList"); if (!box) return;
    box.replaceChildren();
    const categories = data.categories || [], items = data.items || [];
    if (!items.length) { const p = document.createElement("p"); p.className = "is-muted"; p.style.color = "#45634a"; p.textContent = "Authority Press bado haijaweka bidhaa kwenye katalogi. Tafadhali angalia tena baadaye."; box.appendChild(p); return; }

    // One shared catalogue box: every category's products live in the same horizontal swipe row.
    const categoryNames = new Map(categories.map(category => [String(category.id), category.name]));
    const group = document.createElement("section");
    group.style.cssText = "margin:12px 0;padding:10px;border:1px solid #d4e4ca;border-radius:12px;background:#fff;max-width:100%;min-width:0;overflow:hidden";
    const track = document.createElement("div"); track.className = "is-vendor-catalogue-track"; track.setAttribute("aria-label", "Bidhaa za katalogi; telezesha kushoto au kulia");
    items.forEach(item => {
      const categoryName = categoryNames.get(String(item.category_id)) || "";
      const card = document.createElement("article"); card.dataset.catalogItemId = item.id;
      card.style.cssText = "display:block;padding:10px;border:1px solid #e2eadc;border-radius:11px;color:#1c3520;background:#fff;min-width:0";
      const image = document.createElement("img"); image.alt = item.product_name; image.loading = "lazy"; image.style.cssText = "display:block;width:100%;height:112px;object-fit:cover;border-radius:9px;background:#edf4e9;margin-bottom:9px";
      if (item.photo_url) image.src = item.photo_url;
      const detail = document.createElement("div");
      if (categoryName) { const badge = document.createElement("small"); badge.textContent = categoryName; badge.style.cssText = "display:inline-block;margin:0 0 7px;padding:3px 7px;border-radius:999px;background:#eef6e9;color:#45634a;font-size:10px;font-weight:800"; detail.appendChild(badge); }
      const label = document.createElement("label"); label.style.cssText = "display:flex;align-items:center;gap:8px;color:#1c3520;font-size:14px;font-weight:800";
      const check = document.createElement("input"); check.type = "checkbox"; check.dataset.catalogSelected = "true"; check.checked = item.selected === true; check.style.cssText = "width:20px;min-height:20px;flex:0 0 20px";
      const name = document.createElement("span"); name.textContent = item.product_name; label.append(check, name); detail.appendChild(label);
      if (item.description) { const desc = document.createElement("p"); desc.textContent = item.description; desc.style.cssText = "margin:4px 0 8px;color:#526b55;font-size:12px"; detail.appendChild(desc); }
      const fields = document.createElement("div"); fields.dataset.catalogFields = "true"; fields.style.cssText = "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px";
      const makeField = (caption, key, value, type, placeholder) => {
        const wrap = document.createElement("label"); wrap.style.cssText = "display:grid;gap:3px;color:#45634a;font-size:11px;font-weight:700";
        const text = document.createElement("span"); text.textContent = caption;
        const input = document.createElement("input"); input.type = type; input.dataset.catalogField = key; input.value = value === "" ? "" : String(value); input.placeholder = placeholder || ""; input.style.cssText = "width:100%;min-width:0;min-height:38px;padding:7px;border:1px solid #c5d6bd;border-radius:8px;background:#fff;color:#18321e;font-size:14px";
        if (type === "number") { input.min = key === "price_tzs" ? "1" : "0"; input.step = key === "stock_quantity" ? "any" : "1"; }
        wrap.append(text, input); fields.appendChild(wrap); return input;
      };
      makeField("Bei (TZS)", "price_tzs", item.price_tzs, "number", "Bei yako");
      makeField("Stock", "stock_quantity", item.stock_quantity ?? 0, "number", "0");
      const clothing = /mavazi|viatu|nguo|clothing|apparel|shoes/i.test(categoryName);
      makeField(clothing ? "Ukubwa / Size" : "Kipimo / Unit", "unit_name", item.unit_name || "", "text", clothing ? "Mfano: S, M, L, 42" : "Mfano: Kg, fungu, dozen");
      const sync = () => { [...fields.querySelectorAll("input")].forEach(input => { input.disabled = !check.checked; input.style.opacity = check.checked ? "1" : ".45"; }); fields.style.opacity = check.checked ? "1" : ".6"; };
      check.addEventListener("change", sync); sync();
      detail.appendChild(fields); card.append(image, detail); track.appendChild(card);
    });
    group.appendChild(track);
    box.appendChild(group);
  }
  async function loadVendorCatalogue() {
    const box = $("isVendorCatalogueList"); if (!box || $("isSellerTools").style.display === "none") return;
    box.textContent = "Inapakia katalogi kuu…";
    try { const data = await invoke("catalogue_vendor"); renderVendorCatalogue(data); }
    catch (e) { box.textContent = e.message || "Katalogi haipatikani kwa sasa."; }
  }
  async function applyVendorCatalogue() {
    const button = $("isApplyVendorCatalogue"); if (!button) return;
    const box = $("isVendorCatalogueList");
    const selected = [...box.querySelectorAll("[data-catalog-item-id]")].filter(card => card.querySelector('[data-catalog-selected="true"]')?.checked);
    const items = selected.map(card => ({
      catalog_item_id: card.dataset.catalogItemId,
      price_tzs: Number(card.querySelector('[data-catalog-field="price_tzs"]').value),
      unit_name: card.querySelector('[data-catalog-field="unit_name"]').value.trim(),
      stock_quantity: Number(card.querySelector('[data-catalog-field="stock_quantity"]').value)
    }));
    if (items.some(item => !Number.isSafeInteger(item.price_tzs) || item.price_tzs < 1 || !item.unit_name || !Number.isFinite(item.stock_quantity) || item.stock_quantity < 0)) {
      setStatus("isVendorCatalogueStatus", "Kila bidhaa uliyochagua inahitaji bei zaidi ya sifuri, kipimo na stock sahihi.", true); return;
    }
    if (!items.length && !window.confirm("Hujachagua bidhaa yoyote. APPLY itaficha bidhaa zote za katalogi kwenye duka lako bila kufuta bei, stock au historia. Unaendelea?")) return;
    button.disabled = true; setStatus("isVendorCatalogueStatus", "Inahifadhi bidhaa ulizochagua…");
    try {
      const result = await invoke("catalogue_apply", { items });
      setStatus("isVendorCatalogueStatus", result.message || "Bidhaa zimehifadhiwa.");
      await Promise.all([loadVendorCatalogue(), loadMyProducts(), loadProductCatalog()]);
    } catch (e) { setStatus("isVendorCatalogueStatus", e.message || "Imeshindikana kuhifadhi katalogi.", true); }
    finally { button.disabled = false; }
  }

  async function loadMyProducts() {
    const box = $("isMyProducts");
    if (!box || $("isSellerTools").style.display === "none") return;
    box.textContent = "Inapakia bidhaa zako…";
    try {
      const data = await invoke("my_products");
      renderProductRows(box, data.products || [], true);
    } catch (e) { box.textContent = e.message || "Bidhaa zako hazipatikani kwa sasa."; }
  }
  async function loadProductCatalog() {
    const box = $("isProductCatalog");
    if (!box) return;
    box.textContent = "Inapakia bidhaa…";
    try {
      const data = await invoke("public_products");
      const products = data.products || [];
      sokoniPublicProducts = products;
      try { localStorage.setItem("ioneSokoniCachedProductsV1", JSON.stringify({ saved_at: Date.now(), products })); } catch (_) {}
      renderProductRows(box, products, false);
    } catch (e) {
      let cached = [];
      try {
        const saved = JSON.parse(localStorage.getItem("ioneSokoniCachedProductsV1") || "{}");
        if (Array.isArray(saved.products) && Date.now() - Number(saved.saved_at || 0) < 7 * 24 * 60 * 60 * 1000) cached = saved.products;
      } catch (_) {}
      if (cached.length) {
        sokoniPublicProducts = cached;
        renderProductRows(box, cached, false);
        const note = document.createElement("p");
        note.className = "is-muted";
        note.textContent = "Unaona bidhaa zilizohifadhiwa awali. Hali ya bei, upatikanaji na muuzaji inaweza kuwa imebadilika; lazima uungane na intaneti ili kutuma oda.";
        box.prepend(note);
      } else box.textContent = e.message || "Bidhaa hazipatikani kwa sasa. Fungua Sokoni ukiwa na intaneti ili kuhifadhi bidhaa kwa matumizi ya baadaye.";
    }
  }
  async function saveProduct(event){
    event.preventDefault();const button=$("isProductSave");button.disabled=true;setStatus("isProductStatus","Inahifadhi bidhaa…");
    try{
      const rows=[...$("isProductRows").querySelectorAll(".is-product-entry")];if(!rows.length)throw new Error("Ongeza angalau bidhaa moja.");
      const entries=rows.map(row=>({product_id:row.dataset.productId||"",product_name:row.querySelector('[data-field="product_name"]').value.trim(),description:row.querySelector('[data-field="description"]').value.trim(),price_tzs:Number(row.querySelector('[data-field="price_tzs"]').value),unit_name:row.querySelector('[data-field="unit_name"]').value.trim(),stock_quantity:Number(row.querySelector('[data-field="stock_quantity"]').value)}));
      if(entries.some(x=>x.product_name.length<2||!x.unit_name||!Number.isSafeInteger(x.price_tzs)||x.price_tzs<0||!Number.isFinite(x.stock_quantity)||x.stock_quantity<0))throw new Error("Kagua jina, bei, kipimo na kiasi cha kila bidhaa.");
      if(editingProductId&&entries.length!==1)throw new Error("Hifadhi bidhaa iliyohaririwa peke yake.");
      const photo=$("isProductPhoto").files?.[0];let image_base64=null,image_mime=null;
      if(photo){if(photo.size>5*1024*1024)throw new Error("Picha lazima iwe MB 5 au chini.");if(!["image/jpeg","image/png","image/webp"].includes(photo.type))throw new Error("Tumia picha ya JPG, PNG au WebP.");image_base64=await fileToBase64(photo);image_mime=photo.type;}
      let savedCount=0;
      for(const entry of entries){const payload={product_name:entry.product_name,description:entry.description,price_tzs:entry.price_tzs,unit_name:entry.unit_name,stock_quantity:entry.stock_quantity};if(entry.product_id)payload.product_id=entry.product_id;if(image_base64){payload.image_base64=image_base64;payload.image_mime=image_mime;}await invoke("save_product",payload);savedCount++;}
      setStatus("isProductStatus",savedCount+(savedCount===1?" bidhaa imehifadhiwa.":" bidhaa zimehifadhiwa."));resetProductForm();await Promise.all([loadMyProducts(),loadProductCatalog()]);
    }catch(e){setStatus("isProductStatus",e.message||"Baadhi ya bidhaa hazikuhifadhiwa. Kagua orodha na ujaribu tena.",true);}finally{button.disabled=false;}
  }

  let selectedOrderProduct = null;
  let sokoniCart = [];
  const SOKONI_CART_KEY = "ioneSokoniCartDraftV1";
  function persistSokoniCart() {
    try { localStorage.setItem(SOKONI_CART_KEY, JSON.stringify(sokoniCart)); } catch (_) {}
  }
  try {
    const savedCart = JSON.parse(localStorage.getItem(SOKONI_CART_KEY) || "[]");
    if (Array.isArray(savedCart)) sokoniCart = savedCart.filter((item) =>
      item && typeof item.id === "string" && typeof item.product_name === "string" &&
      Number.isFinite(Number(item.quantity)) && Number(item.quantity) > 0
    ).slice(0, 100);
  } catch (_) { sokoniCart = []; }
  let buyerDropoff = null;
  let sellerPickup = null;
  let passengerPickup = null;
  let riderWatchId = null;
  let sokoniRefreshHandle = null;
  let currentRiderId = null;
  let selectedMapTripId = null;
  function addProductToCart(product) {
    const existing = sokoniCart.find((item) => item.id === product.id);
    if (existing) {
      existing.quantity = Math.round((existing.quantity + 1) * 1000) / 1000;
    } else {
      sokoniCart.push({ ...product, quantity: 1 });
    }
    persistSokoniCart();
    renderSokoniCart();
    $("isOrderPanel").style.display = "block";
    $("isOrderPanel").scrollIntoView({ behavior: "smooth", block: "start" });
    setStatus("isOrderStatus", product.product_name + " imeongezwa kwenye kikapu.");
  }
  function renderSokoniCart() {
    const box = $("isCartItems");
    if (!box) return;
    box.replaceChildren();
    if (!sokoniCart.length) {
      const empty = document.createElement("p");
      empty.className = "is-muted";
      empty.textContent = "Kikapu bado kiko tupu. Ongeza bidhaa kutoka sokoni.";
      box.appendChild(empty);
    }
    sokoniCart.forEach((item, index) => {
      const line = document.createElement("div");
      line.className = "is-cart-line";
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = item.product_name;
      const seller = document.createElement("small");
      seller.style.display = "block";
      seller.textContent = item.vendor_name + " • TZS " + Number(item.price_tzs || 0).toLocaleString("en-TZ") + " / " + item.unit_name;
      info.append(name, seller);
      const quantity = document.createElement("input");
      quantity.type = "number"; quantity.min = "0.001"; quantity.step = "0.001"; quantity.value = String(item.quantity);
      quantity.setAttribute("aria-label", "Kiasi cha " + item.product_name);
      quantity.addEventListener("input", () => {
        const next = Number(quantity.value);
        if (!Number.isFinite(next) || next <= 0 || next > 100000) return;
        item.quantity = Math.round(next * 1000) / 1000;
        persistSokoniCart();
        updateSokoniCartTotal();
      });
      quantity.addEventListener("change", () => {
        const next = Number(quantity.value);
        if (!Number.isFinite(next) || next <= 0 || next > 100000) {
          quantity.value = String(item.quantity);
          updateSokoniCartTotal();
          return;
        }
        item.quantity = Math.round(next * 1000) / 1000;
        quantity.value = String(item.quantity);
        persistSokoniCart();
        updateSokoniCartTotal();
      });
      const remove = document.createElement("button");
      remove.type = "button"; remove.textContent = "Ondoa";
      remove.addEventListener("click", () => { sokoniCart.splice(index, 1); persistSokoniCart(); renderSokoniCart(); });
      line.append(info, quantity, remove);
      box.appendChild(line);
    });
    updateSokoniCartTotal();
    $("isOrderProductLabel").textContent = sokoniCart.length + " bidhaa • " + new Set(sokoniCart.map((item) => item.vendor_id)).size + " muuzaji/wauzaji";
  }
  function updateSokoniCartTotal() {
    const total = sokoniCart.reduce((sum, item) => sum + Number(item.price_tzs || 0) * Number(item.quantity || 0), 0);
    const target = $("isCartTotal");
    if (target) target.textContent = "Jumla: TZS " + total.toLocaleString("en-TZ");
  }
  function openOrderForm(product) { addProductToCart(product); }
  async function submitOrder(event) {
    event.preventDefault();
    if (!sokoniCart.length) { setStatus("isOrderStatus", "Ongeza angalau bidhaa moja kwenye kikapu.", true); return; }
    const button = $("isOrderSubmit");
    button.disabled = true;
    setStatus("isOrderStatus", "Inatuma oda kwa wauzaji…");
    try {
      const wantsDelivery = $("isWantsDelivery").checked;
      if (!navigator.onLine) {
        try {
          localStorage.setItem("ioneSokoniOfflineOrderDraftV1", JSON.stringify({
            saved_at: new Date().toISOString(),
            buyer_name: $("isBuyerName").value.trim(),
            buyer_phone: $("isBuyerPhone").value.trim(),
            buyer_note: $("isOrderNote").value.trim(),
            wants_delivery: wantsDelivery,
            delivery_address: wantsDelivery ? $("isDeliveryAddress").value.trim() : "",
            items: sokoniCart.map((item) => ({ product_id: item.id, product_name: item.product_name, quantity: Number(item.quantity), unit_name: item.unit_name, price_tzs: Number(item.price_tzs), vendor_name: item.vendor_name }))
          }));
        } catch (_) {}
        throw new Error("Huna intaneti kwa sasa. Kikapu kimehifadhiwa kwenye simu hii; oda HAIJAtumwa kwa muuzaji. Unganisha intaneti kisha bonyeza Tuma oda tena.");
      }
      if (wantsDelivery && $("isDeliveryAddress").value.trim().length < 4) {
        throw new Error("Weka anwani ya kupeleka kabla ya kutuma oda. GPS ni hiari.");
      }
      const data = await invoke("place_order_batch", {
        items: sokoniCart.map((item) => ({ product_id: item.id, quantity: Number(item.quantity) })),
        buyer_name: $("isBuyerName").value.trim(),
        buyer_phone: $("isBuyerPhone").value.trim(),
        buyer_note: $("isOrderNote").value.trim(),
        wants_delivery: wantsDelivery,
        delivery_address: wantsDelivery ? $("isDeliveryAddress").value.trim() : "",
        dropoff_lat: wantsDelivery && buyerDropoff ? buyerDropoff.latitude : null,
        dropoff_lng: wantsDelivery && buyerDropoff ? buyerDropoff.longitude : null
      });
      setStatus("isOrderStatus", data.message || "Oda zimetumwa.");
      $("isOrderForm").reset();
      $("isOrderPanel").style.display = "none";
      sokoniCart = [];
      persistSokoniCart();
      try { localStorage.removeItem("ioneSokoniOfflineOrderDraftV1"); } catch (_) {}
      renderSokoniCart();
      await loadMyOrders();
      const buyerOrdersPanel = $("isBuyerOrders");
      if (buyerOrdersPanel) buyerOrdersPanel.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (e) { setStatus("isOrderStatus", e.message || "Oda hazikutumwa.", true); }
    finally { button.disabled = false; }
  }
  async function loadMyOrders() {
    try {
      const data = await invoke("my_orders");
      const buyerBox = $("isBuyerOrders");
      const seenOrderStatuses = window.__ioneSokoniOrderStatuses || (window.__ioneSokoniOrderStatuses = {});
      (data.buyer_orders || []).forEach((order) => {
        const previous = seenOrderStatuses[order.id];
        if (previous && previous !== order.status && typeof Notification !== "undefined" && Notification.permission === "granted") {
          try { new Notification("I|ONE Sokoni", { body: order.status === "accepted" ? "Muuzaji amekubali oda yako: " + order.product_name : order.status === "rejected" ? "Muuzaji amekataa oda yako: " + order.product_name : "Hali ya oda yako imebadilika: " + order.product_name }); } catch (_) {}
        }
        seenOrderStatuses[order.id] = order.status;
      });
      const seenSellerOrders = window.__ioneSokoniSellerOrders || (window.__ioneSokoniSellerOrders = {});
      const sellerAlertsReady = window.__ioneSokoniSellerAlertsReady === true;
      (data.seller_orders || []).forEach((order) => {
        if (sellerAlertsReady && !seenSellerOrders[order.id] && order.status === "new" && typeof Notification !== "undefined" && Notification.permission === "granted") {
          try { new Notification("I|ONE Sokoni • Oda mpya", { body: order.product_name + " • " + order.buyer_name + " ametuma ombi jipya." }); } catch (_) {}
        }
        seenSellerOrders[order.id] = order.status;
      });
      window.__ioneSokoniSellerAlertsReady = true;
      if (buyerBox) {
        buyerBox.replaceChildren();
        const buyerRows = data.buyer_orders || [];
        if (!buyerRows.length) {
          const empty = document.createElement("p");
          empty.className = "is-muted";
          empty.textContent = "Bado hujatuma oda yoyote.";
          buyerBox.appendChild(empty);
        }
        buyerRows.forEach((order) => {
          const row = document.createElement("div");
          row.className = "is-vendor";
          const title = document.createElement("strong");
          title.textContent = escText(order.product_name);
          const details = document.createElement("small");
          details.textContent = "Jumla: TZS " + Number(order.total_tzs || 0).toLocaleString("en-TZ") + " • Hali: " + orderStatusSw(order.status);
          row.append(title, details);
          if (order.items?.length) {
            const itemList = document.createElement("p");
            itemList.textContent = order.items.map((item) => item.product_name + " × " + item.quantity + " " + item.unit_name).join(" • ");
            row.appendChild(itemList);
          } else {
            const legacyItems = document.createElement("p");
            legacyItems.textContent = "Kiasi: " + order.quantity + " " + order.unit_name;
            row.appendChild(legacyItems);
          }
          if (order.seller_phone) {
            const call = document.createElement("a");
            call.className = "is-button";
            call.href = "tel:" + String(order.seller_phone).replace(/[^+0-9]/g, "");
            call.textContent = "Piga simu kwa Mama Sokoni";
            call.style.display = "inline-flex"; call.style.alignItems = "center"; call.style.justifyContent = "center"; call.style.textDecoration = "none"; call.style.marginTop = "8px";
            row.appendChild(call);
          }
buyerBox.appendChild(row);
        });
      }
      const sellerBox = $("isSellerOrders");
      if (sellerBox && $("isSellerTools").style.display !== "none") {
        sellerBox.replaceChildren();
        const sellerRows = data.seller_orders || [];
        if (!sellerRows.length) {
          const empty = document.createElement("p");
          empty.className = "is-muted";
          empty.textContent = "Bado hakuna maombi ya wanunuzi.";
          sellerBox.appendChild(empty);
        }
        sellerRows.forEach((order) => {
          const row = document.createElement("div");
          row.className = "is-vendor";
          const title = document.createElement("strong");
          title.textContent = order.items?.length > 1 ? "Oda ya bidhaa " + order.items.length : escText(order.product_name || "Oda ya Sokoni");
          const details = document.createElement("small");
          details.textContent = "Mnunuzi: " + escText(order.buyer_name) + " • " + escText(order.buyer_phone) + " • Jumla: TZS " + Number(order.total_tzs || 0).toLocaleString("en-TZ") + " • Hali: " + orderStatusSw(order.status);
          const note = document.createElement("p");
          note.textContent = order.buyer_note ? "Maelezo: " + order.buyer_note : "";
          row.append(title, details, note);
          if (order.buyer_phone) {
            const callBuyer = document.createElement("a");
            callBuyer.className = "is-button";
            callBuyer.href = "tel:" + String(order.buyer_phone).replace(/[^+0-9]/g, "");
            callBuyer.textContent = "Piga simu kwa mnunuzi";
            callBuyer.style.display = "inline-flex";
            callBuyer.style.alignItems = "center";
            callBuyer.style.justifyContent = "center";
            callBuyer.style.textDecoration = "none";
            callBuyer.style.marginTop = "8px";
            row.appendChild(callBuyer);
          }
          const orderItems = order.items?.length ? order.items : [{
            product_name: order.product_name, quantity: order.quantity, unit_name: order.unit_name,
            total_tzs: order.total_tzs
          }];
          if (orderItems.length) {
            const itemList = document.createElement("p");
            itemList.textContent = orderItems.map((item) => {
              const unit = String(item.unit_name || "").trim();
              const unitDetail = unit
                ? (/mavazi|viatu|nguo|clothing|apparel|shoes/i.test(String(item.category_name || item.department_name || item.category || "")) ? " • Ukubwa: " : " • Kipimo: ") + unit
                : "";
              return escText(item.product_name || "Bidhaa") + " • Idadi: " + Number(item.quantity || 0).toLocaleString("en-TZ") + unitDetail + " — TZS " + Number(item.total_tzs || 0).toLocaleString("en-TZ");
            }).join("  |  ");
            row.appendChild(itemList);
          }
if (order.status === "new" || order.status === "accepted") {
            const actions = document.createElement("div");
            actions.className = "is-product-actions";
            const action = (label, status) => {
              const button = document.createElement("button");
              button.type = "button";
              button.textContent = label;
              button.addEventListener("click", async () => {
                button.disabled = true;
                try {
                  const result = await invoke("update_order_status", { order_id: order.id, status });
                  setStatus("isProductStatus", result.message || "Oda imesasishwa.");
                  await Promise.all([loadMyOrders(), loadMyProducts(), loadProductCatalog()]);
                } catch (e) { setStatus("isProductStatus", e.message || "Oda haikubadilishwa.", true); button.disabled = false; }
              });
              return button;
            };
            if (order.status === "new") {
              actions.append(action("Kubali oda", "accepted"), action("Kataa", "rejected"));
            } else {
              actions.append(action("Weka imekamilika", "completed"));
            }
            row.appendChild(actions);
          }
          sellerBox.appendChild(row);
        });
      }
    } catch (e) {
      const buyerBox = $("isBuyerOrders");
      if (buyerBox) buyerBox.textContent = e.message || "Oda hazipatikani kwa sasa.";
    }
  }
  function orderStatusSw(status) {
    return ({ new: "Inasubiri", accepted: "Imekubaliwa", rejected: "Imekataliwa", completed: "Imekamilika" })[status] || status;
  }

  function captureGps(statusId, onSuccess) {
    if (!navigator.geolocation) { setStatus(statusId, "Kifaa hiki hakiungi mkono GPS.", true); return; }
    setStatus(statusId, "Inatafuta eneo lako…");
    navigator.geolocation.getCurrentPosition((position) => {
      const coords = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      onSuccess(coords);
      setStatus(statusId, "Eneo limechaguliwa. Linatafuta jina la eneo…");
      fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=" + encodeURIComponent(coords.latitude) + "&lon=" + encodeURIComponent(coords.longitude) + "&zoom=16&addressdetails=1", { headers: { "Accept": "application/json" } })
        .then((response) => response.ok ? response.json() : Promise.reject(new Error("Geocoding unavailable")))
        .then((place) => {
          const a = place.address || {};
          const area = a.neighbourhood || a.suburb || a.village || a.town || a.city_district || a.city || a.municipality || a.county || a.state;
          const passengerPickupField = document.getElementById("isPassengerPickupArea");
          if (area && passengerPickupField && !passengerPickupField.value.trim()) passengerPickupField.value = area;
          setStatus(statusId, area ? "Eneo: " + area : "Eneo limechaguliwa kwenye ramani.");
        }).catch(() => setStatus(statusId, "Eneo limechaguliwa kwenye ramani."));
    }, () => setStatus(statusId, "GPS haijapatikana. Ruhusu eneo kwenye kivinjari kisha jaribu tena.", true), { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  }
  async function loadPublicRiders() {
    const box = $("isPublicRiders");
    try {
      const data = await invoke("public_riders");
      box.replaceChildren();
      if (!data.riders?.length) {
        const empty = document.createElement("p"); empty.className = "is-muted";
        empty.textContent = "Hakuna dereva wa Boda Boda au Bajaji aliyethibitisha upatikanaji hivi sasa. Tafadhali angalia tena baadaye.";
        box.appendChild(empty); return;
      }
      data.riders.forEach((rider) => {
        const row = document.createElement("div"); row.className = "is-vendor";
        row.style.display = "flex"; row.style.alignItems = "center"; row.style.gap = "12px";
        if (rider.profile_url) {
          const photo = document.createElement("img");
          photo.src = rider.profile_url; photo.alt = "Picha ya " + rider.rider_name;
          photo.loading = "lazy"; photo.width = 64; photo.height = 64;
          photo.style.cssText = "width:64px;height:64px;object-fit:cover;border-radius:50%;border:2px solid #b9d4a3;flex:0 0 64px";
          row.appendChild(photo);
        }
        const info = document.createElement("div");
        const name = document.createElement("strong"); name.textContent = (rider.vehicle_type === "bajaji" ? "🛺 Bajaji • " : "🏍️ Boda Boda • ") + rider.rider_name;
        const status = document.createElement("small");
        status.textContent = rider.available
          ? "Amethibitishwa • yupo tayari kupokea safari"
          : "Amethibitishwa • hayupo kazini sasa";
        status.style.display = "block";
        status.style.marginTop = "4px";
        status.style.color = rider.available ? "#9bd8a6" : "#b8c4c7";
        info.append(name, status); row.appendChild(info); box.appendChild(row);
      });
    } catch (e) { box.textContent = e.message || "Orodha haipatikani."; }
  }
  async function loadRiderStatus() {
    try {
      const data = await invoke("rider_status");
      $("isRiderDashboard").style.display = data.rider ? "block" : "none";
      if (data.rider) {
        currentRiderId = data.rider.id;
        const isAvailable = data.rider.available === true;
        $("isRiderActivate").disabled = isAvailable;
        $("isRiderDeactivate").disabled = !isAvailable;
        $("isRiderActivate").textContent = isAvailable ? "ACTIVE ✓" : "ACTIVATE";
        $("isRiderDeactivate").textContent = isAvailable ? "NOT ACTIVE" : "CURRENTLY NOT ACTIVE";
        const vehicleLabel = data.rider.vehicle_type === "bajaji" ? "Bajaji" : "Boda Boda";
        setStatus("isRiderStatus", data.rider.status === "active" ? (data.rider.available ? "Umeidhinishwa (" + vehicleLabel + ") na upo tayari kupokea safari." : "Umeidhinishwa (" + vehicleLabel + "). Washa upatikanaji ukiwa tayari.") : "Akaunti yako imesimamishwa.", data.rider.status !== "active");
      } else if (data.application) {
        setStatus("isRiderApplyStatus", ({ pending: "Ombi lako linasubiri uthibitisho wa Authority Press.", processing: "Authority Press inakagua ombi lako.", rejected: "Ombi halikuidhinishwa. Wasiliana na I|ONE Support.", approved: "Umeidhinishwa." })[data.application.status] || "Hali ya ombi imepatikana.");
      }
      await loadMyDeliveries();
    } catch (e) { setStatus("isRiderApplyStatus", e.message || "Hali ya dereva haipatikani.", true); }
  }
  async function loadOpenTrips() {
    const box = $("isOpenTrips");
    try {
      const data = await invoke("rider_open_deliveries");
      const foodData = await invoke("mama_food_open_deliveries").catch(() => ({ deliveries: [] }));
      const foodDeliveries = foodData.deliveries || [];
      const deliveries = data.deliveries || [];
      const passengerTrips = data.passenger_trips || [];
      // Replace the visible board only after a successful refresh, so a temporary
      // network/heartbeat error does not make pending or active trips disappear.
      box.replaceChildren();
      const seenPassengerRequests = window.__ioneSokoniRiderPassengerRequests || (window.__ioneSokoniRiderPassengerRequests = {});
      const riderTripAlertsReady = window.__ioneSokoniRiderTripAlertsReady === true;
      passengerTrips.forEach((trip) => {
        if (riderTripAlertsReady && !seenPassengerRequests[trip.id] && typeof Notification !== "undefined" && Notification.permission === "granted") {
          const notification = { body: trip.pickup_area + " → " + trip.destination_area + ". Fungua Sokoni kuona ombi.", tag: "ione-passenger-trip-" + trip.id, renotify: false };
          if (navigator.serviceWorker && navigator.serviceWorker.ready) {
            navigator.serviceWorker.ready.then((registration) => registration.showNotification("I|ONE Sokoni • Abiria mpya", notification))
              .catch(() => { try { new Notification("I|ONE Sokoni • Abiria mpya", notification); } catch (_) {} });
          } else {
            try { new Notification("I|ONE Sokoni • Abiria mpya", notification); } catch (_) {}
          }
        }
        seenPassengerRequests[trip.id] = true;
      });
      window.__ioneSokoniRiderTripAlertsReady = true;
      if (!deliveries.length && !passengerTrips.length && !foodDeliveries.length) {
        const empty = document.createElement("p"); empty.className = "is-muted";
        empty.textContent = "Hakuna ombi jipya la uwasilishaji au abiria kwa sasa."; box.appendChild(empty); return;
      }
      deliveries.forEach((trip) => {
        const row = document.createElement("article"); row.className = "is-vendor";
        const title = document.createElement("strong"); title.textContent = (trip.product_name || "Bidhaa ya Sokoni") + " • " + (trip.quantity == null ? "" : trip.quantity + " " + (trip.unit_name || "") + " • ") + (trip.dropoff_location || "Eneo la mnunuzi");
        const details = document.createElement("p"); details.textContent = "Mama Sokoni: " + (trip.vendor_name || "Muuzaji") + " • Mnunuzi: " + (trip.buyer_name || "Mteja");
        const pickup = document.createElement("small"); pickup.textContent = "Chukua: " + (trip.pickup_location || "Thibitisha kwa simu") + " • Peleka: " + (trip.dropoff_location || "Eneo la mnunuzi");
        const date = document.createElement("small"); date.textContent = "Safari mpya • " + new Date(trip.created_at).toLocaleString("sw-TZ");
        row.append(title, details, pickup, date);
        const actions = document.createElement("div"); actions.className = "is-trip-actions";
        const addCall = (label, phone) => { if (!phone) return; const call = document.createElement("a"); call.className = "is-button"; call.href = "tel:" + String(phone).replace(/[^+0-9]/g, ""); call.textContent = label; call.style.display = "inline-flex"; call.style.textDecoration = "none"; actions.appendChild(call); };
        addCall("Piga simu kwa Mama Sokoni", trip.phone_number);
        addCall("Piga simu kwa mnunuzi", trip.buyer_phone);
        const accept = document.createElement("button"); accept.type = "button"; accept.className = "is-button primary"; accept.textContent = "Anza Safari";
        accept.addEventListener("click", async () => {
          accept.disabled = true;
          try { const result = await invoke("accept_delivery", { delivery_id: trip.id }); setStatus("isRiderStatus", result.message || "Umeanza safari."); await Promise.all([loadOpenTrips(), loadMyDeliveries(), loadRiderStatus()]); }
          catch (e) { setStatus("isRiderStatus", e.message || "Safari haikuanza.", true); accept.disabled = false; }
        });
        actions.appendChild(accept); row.appendChild(actions); box.appendChild(row);
      });
      passengerTrips.forEach((trip) => {
        const row = document.createElement("article"); row.className = "is-vendor";
        const title = document.createElement("strong"); title.textContent = trip.status === "requested" ? "Ombi jipya la abiria" : "Safari ya abiria inayoendelea";
        const route = document.createElement("p"); route.textContent = "Kutoka: " + trip.pickup_area + " • Kwenda: " + trip.destination_area;
        const passenger = document.createElement("small"); passenger.textContent = "Abiria: " + trip.passenger_name + " • " + trip.passenger_phone;
        const note = document.createElement("small"); note.textContent = trip.passenger_note || "";
        const tripStatus = document.createElement("p");
        const tripLabels = { requested: "Inasubiri dereva", accepted: "Umekubali • jadilianeni nauli", fare_proposed: "Nauli imependekezwa", fare_countered: "Nauli imejadiliwa upya", fare_agreed: "Nauli imekubaliwa • anza safari", picked_up: "Abiria amechukuliwa" };
        tripStatus.textContent = "Hali: " + (tripLabels[trip.status] || trip.status);
        row.append(title, route, passenger, note, tripStatus);
        if (trip.passenger_phone) {
          const callPassenger = document.createElement("a");
          callPassenger.className = "is-button";
          callPassenger.href = "tel:" + String(trip.passenger_phone).replace(/[^+0-9]/g, "");
          callPassenger.textContent = "Piga Abiria";
          callPassenger.style.display = "inline-flex";
          callPassenger.style.textDecoration = "none";
          row.appendChild(callPassenger);
        }
        if (Number.isFinite(Number(trip.pickup_lat)) && Number.isFinite(Number(trip.pickup_lng))) {
          const mapLink = document.createElement("a"); mapLink.href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(trip.pickup_lat + "," + trip.pickup_lng) + "&travelmode=driving";
          mapLink.target = "_blank"; mapLink.rel = "noopener noreferrer"; mapLink.className = "is-button"; mapLink.textContent = "Fungua ramani ya eneo la abiria";
          mapLink.style.display = "inline-flex"; mapLink.style.textDecoration = "none"; row.appendChild(mapLink);
        }
        if (trip.proposed_fare_tzs) {
          const fare = document.createElement("p"); fare.textContent = "Nauli iliyopendekezwa: TZS " + Number(trip.proposed_fare_tzs).toLocaleString("en-TZ") + " • " + (trip.fare_proposed_by === "passenger" ? "Abiria" : "Dereva"); row.appendChild(fare);
        }
        if (trip.status === "requested" && !trip.rider_id) {
          const accept = document.createElement("button"); accept.type = "button"; accept.className = "is-button primary"; accept.textContent = "Kubali ombi la abiria";
          accept.addEventListener("click", async () => {
            accept.disabled = true;
            try { const result = await invoke("passenger_trip_accept", { trip_id: trip.id }); setStatus("isRiderStatus", result.message || "Ombi la abiria limekubaliwa."); await Promise.all([loadOpenTrips(), loadPassengerTrips()]); }
            catch (e) { setStatus("isRiderStatus", e.message || "Ombi halikukubaliwa.", true); accept.disabled = false; }
          });
          row.appendChild(accept);
        } else if (["accepted", "fare_proposed", "fare_countered"].includes(trip.status) && !trip.fare_agreed) {
          if (trip.fare_proposed_by !== "rider" || !trip.proposed_fare_tzs) {
            const fareLabel = document.createElement("label"); fareLabel.textContent = trip.fare_proposed_by === "passenger" ? "Jibu pendekezo la abiria (TZS)" : "Pendekeza nauli yako (TZS)";
            fareLabel.style.cssText = "display:block;font-weight:800;margin-top:12px";
            const offer = document.createElement("input"); offer.type = "number"; offer.min = "100"; offer.max = "500000"; offer.step = "100"; offer.required = true; offer.inputMode = "numeric"; offer.placeholder = trip.fare_proposed_by === "passenger" ? "Andika nauli unayokubali au unayopendekeza" : "Andika nauli yako kwa TZS"; offer.style.cssText = "width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #b8cba9;margin-top:6px";
            const offerBtn = document.createElement("button"); offerBtn.type = "button"; offerBtn.className = "is-button primary"; offerBtn.textContent = trip.fare_proposed_by === "passenger" ? "Tuma jibu / pendekezo jipya" : "Tuma pendekezo la nauli";
            offerBtn.addEventListener("click", async () => {
              const fareValue = Number(offer.value);
              if (!Number.isInteger(fareValue) || fareValue < 100 || fareValue > 500000) { setStatus("isRiderStatus", "Weka nauli kati ya TZS 100 na 500,000.", true); return; }
              offerBtn.disabled = true;
              try { const result = await invoke("passenger_trip_offer_fare", { trip_id: trip.id, fare_tzs: fareValue }); setStatus("isRiderStatus", result.message || "Pendekezo la nauli limetumwa."); await loadOpenTrips(); await loadPassengerTrips(); }
              catch (e) { setStatus("isRiderStatus", e.message || "Nauli haikutumwa.", true); offerBtn.disabled = false; }
            });
            row.append(fareLabel, offer, offerBtn);
          } else {
            const waiting = document.createElement("p"); waiting.textContent = "Umetuma pendekezo lako la TZS " + Number(trip.proposed_fare_tzs).toLocaleString("en-TZ") + ". Subiri abiria akubali au atume pendekezo jingine."; row.appendChild(waiting);
          }
          if (trip.proposed_fare_tzs && trip.fare_proposed_by === "passenger") {
            const agree = document.createElement("button"); agree.type = "button"; agree.className = "is-button primary"; agree.textContent = "Kubali nauli ya abiria";
            agree.addEventListener("click", async () => { agree.disabled = true; try { const result = await invoke("passenger_trip_agree_fare", { trip_id: trip.id }); setStatus("isRiderStatus", result.message); await loadOpenTrips(); await loadPassengerTrips(); } catch (e) { setStatus("isRiderStatus", e.message || "Nauli haikukubaliwa.", true); agree.disabled = false; } });
            row.appendChild(agree);
          }
        } else if (trip.status === "fare_agreed") {
          const start = document.createElement("p"); start.textContent = "Nauli imekubaliwa. Bonyeza hapa kumjulisha abiria kuwa uko tayari kumchukua."; row.appendChild(start);
          const ready = document.createElement("button"); ready.type = "button"; ready.className = "is-button primary"; ready.textContent = "Niko tayari kumchukua abiria";
          ready.addEventListener("click", async () => { ready.disabled = true; try { const result = await invoke("passenger_trip_status", { trip_id: trip.id, status: "rider_ready" }); setStatus("isRiderStatus", result.message || "Abiria amearifiwa kuwa uko tayari."); await Promise.all([loadOpenTrips(), loadPassengerTrips()]); } catch (e) { setStatus("isRiderStatus", e.message || "Imeshindikana kumjulisha abiria.", true); ready.disabled = false; } });
          row.appendChild(ready);
        } else if (trip.status === "rider_ready") {
          const start = document.createElement("p"); start.textContent = "Abiria amearifiwa kuwa uko tayari. Ukimchukua, thibitisha hapa chini."; row.appendChild(start);
          const pickup = document.createElement("button"); pickup.type = "button"; pickup.className = "is-button primary"; pickup.textContent = "Nimemchukua abiria";
          pickup.addEventListener("click", async () => { pickup.disabled = true; try { const result = await invoke("passenger_trip_status", { trip_id: trip.id, status: "picked_up" }); setStatus("isRiderStatus", result.message); await Promise.all([loadOpenTrips(), loadPassengerTrips()]); } catch (e) { setStatus("isRiderStatus", e.message || "Hali haikubadilika.", true); pickup.disabled = false; } });
          row.appendChild(pickup);
        } else if (trip.status === "picked_up") {
          const pickedUp = document.createElement("p");
          pickedUp.textContent = "Abiria amechukuliwa. Baada ya kufikisha safari mwisho, bonyeza hapa kufunga safari na kuwasha upatikanaji wako tena.";
          row.appendChild(pickedUp);
          const complete = document.createElement("button");
          complete.type = "button";
          complete.className = "is-button primary";
          complete.textContent = "Imekamilika";
          complete.addEventListener("click", async () => {
            complete.disabled = true;
            try {
              const result = await invoke("passenger_trip_status", { trip_id: trip.id, status: "completed" });
              setStatus("isRiderStatus", result.message || "Safari imekamilika. Upatikanaji umewashwa tena.");
              await Promise.all([loadOpenTrips(), loadPassengerTrips(), loadRiderStatus()]);
            } catch (e) {
              setStatus("isRiderStatus", e.message || "Safari haikufungwa. Jaribu tena.", true);
              complete.disabled = false;
            }
          });
          row.appendChild(complete);
        }
        row.style.marginBottom = "10px"; box.appendChild(row);
      });
      foodDeliveries.forEach((trip) => {
        const row=document.createElement("article");row.className="is-vendor";
        const title=document.createElement("strong");title.textContent="Oda ya Mama Chakula • "+trip.vendor_name;
        const route=document.createElement("p");route.textContent="Chukua: "+trip.pickup_location+" • Peleka: "+trip.dropoff_location;
        const buyer=document.createElement("small");buyer.textContent="Mteja: "+trip.buyer_name+" • "+new Date(trip.created_at).toLocaleString("sw-TZ");
        const accept=document.createElement("button");accept.type="button";accept.className="is-button primary";accept.textContent="Kubali kupeleka chakula";
        accept.addEventListener("click",async()=>{accept.disabled=true;try{const out=await invoke("accept_mama_food_delivery",{delivery_id:trip.id});setStatus("isRiderStatus",out.message);await Promise.all([loadOpenTrips(),loadMyDeliveries(),loadRiderStatus()]);}catch(e){setStatus("isRiderStatus",e.message||"Oda haikukubaliwa.",true);accept.disabled=false;}});
        row.append(title,route,buyer,accept);box.appendChild(row);
      });
    } catch (e) {
      setStatus("isRiderStatus", e.message || "Maombi ya safari hayapatikani kwa muda. Jaribu kusasisha tena.", true);
      if (!box.childElementCount) {
        const error = document.createElement("p"); error.className = "is-muted";
        error.textContent = e.message || "Maombi ya safari hayapatikani kwa muda. Jaribu kusasisha tena.";
        box.appendChild(error);
      }
    }
  }

  async function loadPassengerTrips() {
    const box = $("isPassengerTrips");
    if (!box) return;
    try {
      const data = await invoke("passenger_trip_list");
      box.replaceChildren();
      // This lower panel belongs to the passenger's own trip history. Rider-side
      // negotiation is shown only in the central open-trip board above.
      const trips = (data.trips || []).filter((trip) => trip.is_passenger);
      if (!trips.length) { const empty = document.createElement("p"); empty.className = "is-muted"; empty.textContent = "Bado hakuna ombi la safari ya abiria."; box.appendChild(empty); return; }
      const labels = { requested: "Inasubiri dereva", accepted: "Dereva amepatikana • jadilianeni nauli", fare_proposed: "Nauli imependekezwa • jibu", fare_countered: "Nauli imejadiliwa upya • jibu", fare_agreed: "Nauli imekubaliwa • dereva anajiandaa", rider_ready: "Dereva yuko tayari kumchukua", picked_up: "Abiria amechukuliwa", completed: "Safari imekamilika", cancelled: "Safari imeghairiwa" };
      trips.forEach((trip) => {
        const row = document.createElement("article"); row.className = "is-vendor";
        const title = document.createElement("strong"); title.textContent = trip.pickup_area + " → " + trip.destination_area;
        const status = document.createElement("small"); status.textContent = "Hali: " + (labels[trip.status] || trip.status);
        row.append(title, status);
        if (trip.rider_name) {
          const rider = document.createElement("p"); rider.textContent = "Dereva: " + trip.rider_name; row.appendChild(rider);
          if (trip.is_passenger && trip.rider_phone && ["accepted","fare_proposed","fare_countered","fare_agreed","rider_ready","picked_up"].includes(trip.status)) {
            const call = document.createElement("a"); call.className = "is-button"; call.href = "tel:" + String(trip.rider_phone).replace(/[^+0-9]/g, ""); call.textContent = "Piga simu kwa dereva"; call.style.display = "inline-flex"; call.style.textDecoration = "none"; row.appendChild(call);
          }
        }
        if (trip.is_rider && trip.passenger_phone && ["accepted","fare_proposed","fare_countered","fare_agreed","picked_up"].includes(trip.status)) {
          const callPassenger = document.createElement("a"); callPassenger.className = "is-button"; callPassenger.href = "tel:" + String(trip.passenger_phone).replace(/[^+0-9]/g, ""); callPassenger.textContent = "Piga simu kwa abiria"; callPassenger.style.display = "inline-flex"; callPassenger.style.textDecoration = "none"; row.appendChild(callPassenger);
          if (Number.isFinite(Number(trip.pickup_lat)) && Number.isFinite(Number(trip.pickup_lng))) {
            const navigate = document.createElement("a"); navigate.className = "is-button"; navigate.href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(trip.pickup_lat + "," + trip.pickup_lng) + "&travelmode=driving";
            navigate.target = "_blank"; navigate.rel = "noopener noreferrer"; navigate.textContent = "Nenda kumchukua abiria"; navigate.style.display = "inline-flex"; navigate.style.textDecoration = "none"; row.appendChild(navigate);
          }
        }
        if (trip.proposed_fare_tzs) {
          const fare = document.createElement("p"); fare.textContent = "Nauli iliyopendekezwa: TZS " + Number(trip.proposed_fare_tzs).toLocaleString("en-TZ") + " • " + (trip.fare_proposed_by === "rider" ? "Dereva" : "Abiria"); row.appendChild(fare);
        }
        if (!trip.fare_agreed && ["accepted","fare_proposed","fare_countered"].includes(trip.status)) {
          const offer = document.createElement("input"); offer.type = "number"; offer.min = "100"; offer.max = "500000"; offer.step = "100"; offer.placeholder = "Pendekeza nauli (TZS)"; offer.style.cssText = "width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #e5c5a4;margin-top:8px";
          const offerBtn = document.createElement("button"); offerBtn.type = "button"; offerBtn.className = "is-button"; offerBtn.textContent = "Tuma pendekezo la nauli";
          offerBtn.addEventListener("click", async () => { offerBtn.disabled = true; try { const result = await invoke("passenger_trip_offer_fare", { trip_id: trip.id, fare_tzs: Number(offer.value) }); setStatus("isPassengerTripStatus", result.message); await loadPassengerTrips(); } catch (e) { setStatus("isPassengerTripStatus", e.message || "Nauli haikutumwa.", true); offerBtn.disabled = false; } });
          row.append(offer, offerBtn);
        }
        const isOtherParty = trip.is_passenger ? trip.fare_proposed_by === "rider" : trip.fare_proposed_by === "passenger";
        if (trip.proposed_fare_tzs && !trip.fare_agreed && isOtherParty && ["fare_proposed","fare_countered"].includes(trip.status)) {
          const agree = document.createElement("button"); agree.type = "button"; agree.className = "is-button primary"; agree.textContent = "Kubali nauli";
          agree.addEventListener("click", async () => { agree.disabled = true; try { const result = await invoke("passenger_trip_agree_fare", { trip_id: trip.id }); setStatus("isPassengerTripStatus", result.message); await loadPassengerTrips(); } catch (e) { setStatus("isPassengerTripStatus", e.message || "Nauli haikukubaliwa.", true); agree.disabled = false; } });
          row.appendChild(agree);
        }
        if (trip.is_rider && trip.status === "fare_agreed") {
          const ready = document.createElement("button"); ready.type = "button"; ready.className = "is-button primary"; ready.textContent = "Niko tayari kumchukua abiria";
          ready.addEventListener("click", async () => { ready.disabled = true; try { const result = await invoke("passenger_trip_status", { trip_id: trip.id, status: "rider_ready" }); setStatus("isPassengerTripStatus", result.message); await loadPassengerTrips(); } catch (e) { setStatus("isPassengerTripStatus", e.message || "Imeshindikana kumjulisha abiria.", true); ready.disabled = false; } });
          row.appendChild(ready);
        }
        if (trip.is_rider && trip.status === "rider_ready") {
          const readyNote = document.createElement("p"); readyNote.textContent = "Umekubali safari. Wasiliana na abiria na uelekee eneo la kuchukuliwa."; row.appendChild(readyNote);
          const pickup = document.createElement("button"); pickup.type = "button"; pickup.className = "is-button primary"; pickup.textContent = "Nimemchukua abiria";
          pickup.addEventListener("click", async () => { pickup.disabled = true; try { const result = await invoke("passenger_trip_status", { trip_id: trip.id, status: "picked_up" }); setStatus("isPassengerTripStatus", result.message); await loadPassengerTrips(); } catch (e) { setStatus("isPassengerTripStatus", e.message || "Hali haikubadilika.", true); pickup.disabled = false; } });
          row.appendChild(pickup);
        }
        if (trip.is_rider && trip.status === "picked_up") {
          const done = document.createElement("button"); done.type = "button"; done.className = "is-button primary"; done.textContent = "Safari imekamilika";
          done.addEventListener("click", async () => { done.disabled = true; try { const result = await invoke("passenger_trip_status", { trip_id: trip.id, status: "completed" }); setStatus("isPassengerTripStatus", result.message); await Promise.all([loadPassengerTrips(),loadRiderStatus(),loadOpenTrips()]); } catch (e) { setStatus("isPassengerTripStatus", e.message || "Safari haikukamilika.", true); done.disabled = false; } });
          row.appendChild(done);
        }
        if (trip.is_passenger && trip.status === "picked_up") { const note = document.createElement("small"); note.textContent = "Dereva amekuchukua. Atathibitisha safari ikikamilika."; row.appendChild(note); }
        box.appendChild(row);
      });
    } catch (e) { box.textContent = e.message || "Safari za abiria hazipatikani."; }
  }
  function renderDeliveryMap(trip, isRider) {
    const map = $("isLiveMap");
    if (!trip) { selectedMapTripId = null; map.style.display = "none"; map.replaceChildren(); return; }
    selectedMapTripId = trip.id;
    const validCoordinates = (latitude, longitude) =>
      latitude !== null && latitude !== undefined && String(latitude).trim() !== "" &&
      longitude !== null && longitude !== undefined && String(longitude).trim() !== "" &&
      Number.isFinite(Number(latitude)) && Number(latitude) >= -90 && Number(latitude) <= 90 &&
      Number.isFinite(Number(longitude)) && Number(longitude) >= -180 && Number(longitude) <= 180;
    const hasLive = validCoordinates(trip.rider_lat, trip.rider_lng) && !trip.location_stale;
    const fallbackLat = trip.status === "picked_up" ? trip.dropoff_lat : trip.pickup_lat;
    const fallbackLng = trip.status === "picked_up" ? trip.dropoff_lng : trip.pickup_lng;
    const lat = hasLive ? Number(trip.rider_lat) : Number(fallbackLat);
    const lng = hasLive ? Number(trip.rider_lng) : Number(fallbackLng);
    map.style.display = "block"; map.replaceChildren();
    const status = document.createElement("p"); status.className = "is-muted";
    if (!hasLive && !validCoordinates(fallbackLat, fallbackLng)) {
      status.textContent = "GPS haikutumika kwa safari hii. Tumia anwani zilizoandikwa na piga simu kuthibitisha eneo kabla ya kuanza safari.";
      map.appendChild(status);
      return;
    }
    status.textContent = hasLive ? "Eneo la bodaboda limesasishwa " + new Date(trip.location_updated_at).toLocaleTimeString("sw-TZ") : "Eneo la moja kwa moja halijapatikana au limepitwa na wakati. Ramani inaonyesha eneo la safari, si mwendo wa sasa.";
    const iframe = document.createElement("iframe");
    iframe.title = "Ramani ya safari ya Boda Yangu";
    const delta = 0.008;
    iframe.src = "https://www.openstreetmap.org/export/embed.html?bbox=" + [lng-delta,lat-delta,lng+delta,lat+delta].join("%2C") + "&layer=mapnik&marker=" + lat + "%2C" + lng;
    iframe.style.cssText = "width:100%;height:260px;border:0;border-radius:12px";
    const link = document.createElement("a"); link.href = "https://www.openstreetmap.org/?mlat="+lat+"&mlon="+lng+"#map=16/"+lat+"/"+lng;
    link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "Fungua ramani kubwa";
    map.append(status, iframe, link);
  }
  async function loadMyDeliveries() {
    const box = $("isMyDeliveries");
    if (!box) return;
    try {
      const data = await invoke("my_deliveries");
      const foodData = await invoke("mama_food_my_deliveries").catch(() => ({ deliveries: [] }));
      const foodDeliveries = foodData.deliveries || [];
      box.replaceChildren();
      const trips = data.deliveries || [];
      if (!trips.length && !foodDeliveries.length) {
        const empty = document.createElement("p"); empty.className = "is-muted";
        empty.textContent = "Bado hakuna safari zinazohusiana na akaunti yako."; box.appendChild(empty);
        renderDeliveryMap(null, false); return;
      }
      trips.forEach((trip) => {
        const row = document.createElement("article"); row.className = "is-vendor"; row.dataset.deliveryId = trip.id;
        const title = document.createElement("strong"); title.textContent = (trip.product_name || "Bidhaa ya Sokoni") + " • " + (trip.quantity == null ? "" : trip.quantity + " " + (trip.unit_name || "") + " • ") + "Boda Yangu • " + (trip.status === "accepted" ? (trip.route_accepted ? "Dereva ameanza safari" : "Inasubiri dereva") : ({requested:"Inasubiri dereva",picked_up:"Bidhaa imechukuliwa",delivered:"Imefikishwa",completed:"Safari imekamilika",cancelled:"Safari imeghairiwa"})[trip.status] || trip.status);
        const route = document.createElement("small"); route.textContent = "Chukua: " + (trip.pickup_location || "Eneo la Mama Sokoni") + " • Peleka: " + (trip.dropoff_location || "Eneo la mnunuzi");
        row.append(title, route);
        if (trip.is_rider && trip.seller_phone && ["accepted","picked_up"].includes(trip.status)) { const callSeller=document.createElement("a"); callSeller.className="is-button"; callSeller.href="tel:"+String(trip.seller_phone).replace(/[^+0-9]/g,""); callSeller.textContent="Piga simu kwa Mama Sokoni"; row.appendChild(callSeller); }
        if (trip.status === "accepted" && trip.is_rider && !trip.route_accepted) {
          const start = document.createElement("button"); start.type = "button"; start.className = "is-button primary"; start.textContent = "Anza Safari";
          start.addEventListener("click", async () => { start.disabled = true; try { const result = await invoke("accept_delivery", { delivery_id: trip.id }); setStatus("isMapStatus", result.message || "Umeanza safari."); await Promise.all([loadMyDeliveries(), loadRiderStatus(), loadOpenTrips()]); } catch (e) { setStatus("isMapStatus", e.message || "Safari haikuanza.", true); start.disabled = false; } });
          row.appendChild(start);
        }
        if (trip.status === "accepted" && trip.is_rider && trip.route_accepted) {
          const pickup=document.createElement("button");pickup.type="button";pickup.className="is-button primary";pickup.textContent="Nimechukua bidhaa";
          pickup.addEventListener("click",async()=>{pickup.disabled=true;try{await invoke("update_delivery_status",{delivery_id:trip.id,status:"picked_up"});await loadMyDeliveries();}catch(e){setStatus("isMapStatus",e.message,true);pickup.disabled=false;}});
          row.appendChild(pickup);
        }
        if (trip.status === "picked_up" && trip.is_rider) {
          const done = document.createElement("button"); done.type = "button"; done.className = "is-button primary"; done.textContent = "Kazi Imekamilika";
          done.addEventListener("click", async () => { done.disabled = true; try { const result = await invoke("complete_delivery", { delivery_id: trip.id }); setStatus("isMapStatus", result.message || "Kazi imekamilika."); await Promise.all([loadMyDeliveries(), loadRiderStatus(), loadOpenTrips()]); } catch (e) { setStatus("isMapStatus", e.message || "Safari haijafungwa.", true); done.disabled = false; } });
          row.appendChild(done);
        }
        if (trip.status === "delivered" && trip.is_rider) {
          const done=document.createElement("button");done.type="button";done.className="is-button primary";done.textContent="Safari imekamilika";
          done.addEventListener("click",async()=>{done.disabled=true;try{const result=await invoke("complete_delivery",{delivery_id:trip.id});setStatus("isMapStatus",result.message || "Safari imekamilika.");await Promise.all([loadMyDeliveries(),loadRiderStatus(),loadOpenTrips()]);}catch(e){setStatus("isMapStatus",e.message,true);done.disabled=false;}});
          row.appendChild(done);
        } else if (trip.status === "delivered" && (trip.is_buyer || trip.is_seller)) { const note=document.createElement("small");note.textContent="Bidhaa imefikishwa. Dereva anafunga safari.";row.appendChild(note); }
        const mapBtn=document.createElement("button");mapBtn.type="button";mapBtn.className="is-button";mapBtn.textContent="Angalia ramani ya safari";
        mapBtn.addEventListener("click",()=>renderDeliveryMap(trip,trip.is_rider));
        row.appendChild(mapBtn);
        if (trip.is_rider && (trip.status === "picked_up" || (trip.status === "accepted" && trip.route_accepted))) {
          const gps = document.createElement("button"); gps.type="button"; gps.className="is-button"; gps.textContent="Washa ufuatiliaji wa GPS";
          gps.addEventListener("click",()=>startRiderGps(trip)); row.appendChild(gps);
        }
        box.appendChild(row);
      });
      foodDeliveries.forEach((trip) => {
        const row=document.createElement("article");row.className="is-vendor";row.dataset.deliveryId=trip.id;
        const labels={requested:"Inasubiri dereva",accepted:"Dereva amekubali",picked_up:"Chakula kimechukuliwa",delivered:"Chakula kimefikishwa",completed:"Safari imekamilika",cancelled:"Safari imeghairiwa"};
        const title=document.createElement("strong");title.textContent="Mama Chakula • "+trip.vendor_name+" • "+(labels[trip.status]||trip.status);
        const route=document.createElement("small");route.textContent="Chukua: "+trip.pickup_location+" • Peleka: "+trip.dropoff_location;row.append(title,route);
        const addCall=(label,phone)=>{if(!phone)return;const a=document.createElement("a");a.className="is-button";a.href="tel:"+String(phone).replace(/[^+0-9]/g,"");a.textContent=label;a.style.display="inline-flex";a.style.textDecoration="none";row.appendChild(a);};
        if(trip.is_rider&&["accepted","picked_up"].includes(trip.status)){addCall("Mpigie Mama Chakula",trip.vendor_phone);addCall("Mpigie mteja",trip.buyer_phone);}
        if((trip.is_buyer||trip.is_seller)&&trip.rider_phone&&["accepted","picked_up","delivered"].includes(trip.status))addCall("Mpigie dereva",trip.rider_phone);
        if(trip.is_buyer&&trip.vendor_phone)addCall("Piga Mama Chakula",trip.vendor_phone);
        const update=(status,label,action)=>{const b=document.createElement("button");b.type="button";b.className="is-button primary";b.textContent=label;b.addEventListener("click",async()=>{b.disabled=true;try{const out=await invoke(action,{delivery_id:trip.id,...(status?{status}:{})});setStatus("isMapStatus",out.message||"Imesasishwa.");await Promise.all([loadMyDeliveries(),loadOpenTrips(),loadRiderStatus()]);}catch(e){setStatus("isMapStatus",e.message||"Imeshindikana kusasisha.",true);b.disabled=false;}});row.appendChild(b);};
        if(trip.is_rider&&trip.status==="accepted")update("picked_up","Nimechukua chakula","update_mama_food_delivery_status");
        if(trip.is_rider&&trip.status==="picked_up")update("delivered","Nimefikisha chakula","update_mama_food_delivery_status");
        if(trip.is_rider&&trip.status==="delivered")update(null,"Safari imekamilika","complete_mama_food_delivery");
        box.appendChild(row);
      });
      if (selectedMapTripId) {
        const current = trips.find((trip) => trip.id === selectedMapTripId);
        if (current) renderDeliveryMap(current, current.is_rider);
      }
    } catch (e) { box.textContent = e.message || "Safari hazipatikani."; }
  }
  function startRiderGps(trip) {
    if (!navigator.geolocation || !trip || !trip.id) return;
    if (riderWatchId !== null) navigator.geolocation.clearWatch(riderWatchId);
    setStatus("isMapStatus", "Ruhusu GPS ili wateja waone eneo lako wakati wa safari.");
    riderWatchId = navigator.geolocation.watchPosition(async (position) => {
      try {
        await invoke("update_rider_location", { delivery_id: trip.id, latitude: position.coords.latitude, longitude: position.coords.longitude });
        setStatus("isMapStatus", "Eneo la GPS limesasishwa wakati wa safari.");
        await loadMyDeliveries();
      } catch (e) { setStatus("isMapStatus", e.message || "Eneo halijasasishwa.", true); }
    }, () => setStatus("isMapStatus", "GPS haipatikani. Wateja wataona kuwa eneo la moja kwa moja halijasasishwa.", true), { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
  }
  async function loadVendors() {
    const list = $("isVendorList");
    list.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "is-muted";
    loading.textContent = "Inapakia wauzaji…";
    list.appendChild(loading);
    try {
      const data = await invoke("public_vendors");
      list.replaceChildren();
      if (!data.vendors.length) {
        const empty = document.createElement("p");
        empty.className = "is-muted";
        empty.textContent = "Bado hakuna wauzaji waliothibitishwa wanaoonekana hapa. Orodha itaonekana wanapoidhinishwa.";
        list.appendChild(empty);
        return;
      }
      data.vendors.forEach((vendor) => {
        const item = document.createElement("div");
        item.className = "is-vendor-market";
        const head = document.createElement("div");
        head.className = "is-vendor-market-head";
        if (vendor.profile_photo_url) {
          const avatar = document.createElement("img");
          avatar.className = "is-vendor-avatar";
          avatar.src = vendor.profile_photo_url;
          avatar.alt = "Picha ya " + escText(vendor.vendor_name);
          avatar.loading = "lazy";
          head.appendChild(avatar);
        }
        const identity = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = escText(vendor.vendor_name);
        const state = document.createElement("small");
        state.textContent = (vendor.is_at_market ? "🟢 Yupo sokoni" : "⚪ Hayupo sokoni") + " • Muuzaji aliyethibitishwa";
        identity.append(name, state);
        head.appendChild(identity);
        item.appendChild(head);
        list.appendChild(item);
      });
    } catch (e) {
      list.replaceChildren();
      const err = document.createElement("p");
      err.className = "is-muted";
      err.textContent = e.message || "Orodha haipatikani kwa sasa.";
      list.appendChild(err);
    }
  }
  $("isRefreshRiders").addEventListener("click", loadPublicRiders);
  $("isRiderVehicleType").addEventListener("change", () => {
    const isBoda = $("isRiderVehicleType").value === "boda";
    $("isBodaGroupFields").style.display = isBoda ? "grid" : "none";
    $("isRiderGroup").required = isBoda;
    $("isRiderChairmanPhone").required = isBoda;
    $("isRiderSubmit").textContent = isBoda ? "Tuma maombi ya bodaboda" : "Tuma maombi ya bajaji";
  });
  $("isRiderForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = $("isRiderSubmit");
    const file = $("isRiderIdentityFile").files?.[0];
    const profileFile = $("isRiderProfileFile").files?.[0];
    let uploadedPath = "";
    let profilePath = "";
    button.disabled = true;
    setStatus("isRiderApplyStatus", "Inapakia kitambulisho salama na kutuma maombi…");
    try {
      if (!file) throw new Error("Chagua picha au PDF ya kitambulisho chako.");
      if (!profileFile) throw new Error("Pakia picha yako ya wasifu kwanza.");
      if (profileFile.size > 3 * 1024 * 1024) throw new Error("Picha ya wasifu isizidi MB 3.");
      if (!["image/jpeg", "image/png", "image/webp"].includes(profileFile.type)) throw new Error("Picha ya wasifu iwe JPG, PNG au WEBP.");
      if (file.size > 5 * 1024 * 1024) throw new Error("Faili la kitambulisho lisizidi MB 5.");
      const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
      if (!allowedTypes.includes(file.type)) throw new Error("Tumia picha ya JPG, PNG, WEBP au faili la PDF.");
      await readySession();
      const sessionResult = await heavensSupabase.auth.getSession();
      if (sessionResult.error || !sessionResult.data.session?.user?.id) throw new Error("Kipindi chako hakiko tayari. Pakia ukurasa upya.");
      const userId = sessionResult.data.session.user.id;
      const profileExtension = ({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"})[profileFile.type];
      const profileRandom = (window.crypto && typeof window.crypto.randomUUID === "function") ? window.crypto.randomUUID() : (Date.now() + "-" + Math.random().toString(36).slice(2, 10));
      profilePath = userId + "/" + profileRandom + "." + profileExtension;
      const profileUpload = await heavensSupabase.storage.from("ione-sokoni-rider-profiles").upload(profilePath, profileFile, { contentType: profileFile.type, upsert: false });
      if (profileUpload.error) throw new Error("Picha ya wasifu haikupakiwa. Jaribu tena.");
      const extension = ({"image/jpeg":"jpg","image/png":"png","image/webp":"webp","application/pdf":"pdf"})[file.type];
      const randomPart = (window.crypto && typeof window.crypto.randomUUID === "function") ? window.crypto.randomUUID() : (Date.now() + "-" + Math.random().toString(36).slice(2, 10));
      uploadedPath = userId + "/" + randomPart + "." + extension;
      const upload = await heavensSupabase.storage.from("ione-sokoni-rider-documents").upload(uploadedPath, file, { contentType: file.type, upsert: false });
      if (upload.error) throw new Error("Kitambulisho hakikupakiwa. Hakikisha intaneti inafanya kazi kisha ujaribu tena.");
      const result = await invoke("rider_apply", {
        rider_name: $("isRiderName").value.trim(),
        phone_number: $("isRiderPhone").value.trim(),
        vehicle_type: $("isRiderVehicleType").value,
        identity_document_type: $("isRiderDocumentType").value,
        identity_document_path: uploadedPath,
        profile_path: profilePath,
        motorcycle_plate: $("isRiderPlate").value.trim(),
        rider_group_name: $("isRiderGroup").value.trim(),
        chairman_phone: $("isRiderChairmanPhone").value.trim()
      });
      if (result.already_pending) {
        if (uploadedPath) await heavensSupabase.storage.from("ione-sokoni-rider-documents").remove([uploadedPath]);
        if (profilePath) await heavensSupabase.storage.from("ione-sokoni-rider-profiles").remove([profilePath]);
        uploadedPath = ""; profilePath = "";
      }
      setStatus("isRiderApplyStatus", result.message || "Ombi limetumwa.");
      await loadRiderStatus();
    } catch (e) {
      if (uploadedPath && typeof heavensSupabase !== "undefined") {
        try { await heavensSupabase.storage.from("ione-sokoni-rider-documents").remove([uploadedPath]); } catch (_) {}
      }
      if (profilePath && typeof heavensSupabase !== "undefined") {
        try { await heavensSupabase.storage.from("ione-sokoni-rider-profiles").remove([profilePath]); } catch (_) {}
      }
      setStatus("isRiderApplyStatus", e.message || "Ombi halikutumwa.", true);
    } finally { button.disabled = false; }
  });
  async function setRiderAvailability(available, button) {
    if (!button || button.disabled) return;
    button.disabled = true;
    const other = $(available ? "isRiderDeactivate" : "isRiderActivate");
    if (other) other.disabled = true;
    try {
      const result = await invoke("rider_availability", { available });
      setStatus("isRiderStatus", result.message || (available ? "You are active and visible to customers." : "You are now inactive and hidden from customers."));
      await Promise.all([loadPublicRiders(), loadOpenTrips(), loadRiderStatus()]);
    } catch (e) {
      setStatus("isRiderStatus", e.message || "Could not change your availability.", true);
      if (other) other.disabled = false;
    } finally { button.disabled = false; }
  }
  $("isRiderActivate").addEventListener("click", () => setRiderAvailability(true, $("isRiderActivate")));
  $("isRiderDeactivate").addEventListener("click", () => setRiderAvailability(false, $("isRiderDeactivate")));
  $("isRefreshOpenTrips").addEventListener("click", loadOpenTrips);
  $("isRefreshDeliveries").addEventListener("click", loadMyDeliveries);
  $("isRefreshPassengerTrips").addEventListener("click", loadPassengerTrips);
  // Refresh passenger trip status immediately when a mobile client returns from the background.
  let lastPassengerReturnRefresh = 0;
  function refreshPassengerTripsOnReturn() {
    if (overlay.style.display === "none" || document.visibilityState === "hidden") return;
    const now = Date.now();
    if (now - lastPassengerReturnRefresh < 900) return;
    lastPassengerReturnRefresh = now;
    loadPassengerTrips();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshPassengerTripsOnReturn();
  });
  window.addEventListener("focus", refreshPassengerTripsOnReturn);
  window.addEventListener("pageshow", refreshPassengerTripsOnReturn);
  $("isPassengerPickupGps").addEventListener("click", () => captureGps("isPassengerPickupStatus", (pos) => { passengerPickup = pos; }));
  $("isPassengerTripForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = $("isPassengerTripSubmit");
    if (!passengerPickup) { setStatus("isPassengerTripStatus", "Tumia GPS kuchagua eneo la kuchukuliwa kwanza.", true); return; }
    button.disabled = true;
    try {
      const result = await invoke("passenger_trip_request", {
        passenger_name: $("isPassengerName").value.trim(), passenger_phone: $("isPassengerPhone").value.trim(),
        pickup_area: $("isPassengerPickupArea").value.trim(), pickup_lat: passengerPickup.latitude, pickup_lng: passengerPickup.longitude,
        destination_area: $("isPassengerDestination").value.trim(), passenger_note: $("isPassengerNote").value.trim()
      });
      setStatus("isPassengerTripStatus", result.message || "Ombi la safari limetumwa.");
      $("isPassengerTripForm").reset(); passengerPickup = null;
      await loadPassengerTrips();
    } catch (e) { setStatus("isPassengerTripStatus", e.message || "Ombi la safari halikutumwa.", true); }
    finally { button.disabled = false; }
  });
  $("isBuyerGps").addEventListener("click", () => captureGps("isBuyerCoordinates", (pos) => { buyerDropoff = pos; }));
  $("isWantsDelivery").addEventListener("change", () => {
    $("isDeliveryDestinationFields").style.display = $("isWantsDelivery").checked ? "block" : "none";
    if (!$("isWantsDelivery").checked) buyerDropoff = null;
  });
  $("isPickupForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const marketName = $("isMarketName").value.trim();
    const region = $("isMarketRegion").value.trim();
    if (marketName.length < 2 || region.length < 2) {
      setStatus("isPickupStatus", "Andika jina la sokoni na mkoa.", true);
      return;
    }
    const button = $("isPickupForm").querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const result = await invoke("save_pickup_location", { market_name: marketName, region });
      setStatus("isPickupStatus", result.message || "Eneo limehifadhiwa.");
    } catch (e) { setStatus("isPickupStatus", e.message || "Eneo halikuhifadhiwa.", true); }
    finally { button.disabled = false; }
  });
  $("isClose").addEventListener("click", close);
  $("isSaveVendorProfile").addEventListener("click", async () => {
    const input = $("isVendorProfileFile");
    const file = input?.files?.[0];
    if (!file) { setStatus("isVendorProfileStatus", "Chagua picha kwanza.", true); return; }
    if (file.size > 2097152) { setStatus("isVendorProfileStatus", "Picha lazima iwe 2 MB au chini.", true); return; }
    const button = $("isSaveVendorProfile");
    button.disabled = true;
    try {
      const image_base64 = await fileToBase64(file);
      const result = await invoke("save_vendor_profile", { image_base64, mime_type: file.type });
      setStatus("isVendorProfileStatus", result.message || "Picha imehifadhiwa.");
      await loadStatus();
      await loadVendors();
      await loadProductCatalog();
      input.value = "";
    } catch (e) { setStatus("isVendorProfileStatus", e.message || "Picha haijahifadhiwa.", true); }
    finally { button.disabled = false; }
  });
  $("isVendorPresenceToggle").addEventListener("click", async () => {
    const button = $("isVendorPresenceToggle");
    const next = button.dataset.isAtMarket !== "true";
    button.disabled = true;
    try {
      const result = await invoke("save_vendor_presence", { is_at_market: next });
      button.dataset.isAtMarket = result.is_at_market ? "true" : "false";
      $("isVendorPresenceLabel").textContent = result.is_at_market ? "🟢 Hali yako: Nipo sokoni" : "⚪ Hali yako: Sipo sokoni";
      button.textContent = result.is_at_market ? "Weka: Sipo sokoni" : "Weka: Nipo sokoni";
      setStatus("isVendorProfileStatus", result.message || "Hali ya sokoni imesasishwa.");
      await loadVendors();
      await loadProductCatalog();
    } catch (e) { setStatus("isVendorProfileStatus", e.message || "Hali ya sokoni haikuhifadhiwa.", true); }
    finally { button.disabled = false; }
  });
  $("isCheckStatus").addEventListener("click", loadStatus);
  $("isRefreshVendorCatalogue").addEventListener("click", loadVendorCatalogue);
  $("isApplyVendorCatalogue").addEventListener("click", applyVendorCatalogue);
  $("isRefreshVendors").addEventListener("click", loadVendors);
  $("isRefreshProducts").addEventListener("click", loadProductCatalog);
  $("isProductSearch").addEventListener("input", () => { sokoniProductSearch = $("isProductSearch").value || ""; renderProductRows($("isProductCatalog"), sokoniPublicProducts, false); });
  addProductEntry();
  $("isAddProductRow").addEventListener("click",()=>addProductEntry());
  $("isProductForm").addEventListener("submit",saveProduct);
  $("isProductCancel").addEventListener("click",resetProductForm);
  $("isRefreshSellerOrders").addEventListener("click", loadMyOrders);
  $("isRefreshBuyerOrders").addEventListener("click", loadMyOrders);
  $("isOrderCancel").addEventListener("click", () => { $("isOrderPanel").style.display = "none"; setStatus("isOrderStatus", ""); });
  $("isOrderForm").addEventListener("submit", submitOrder);
  overlay.addEventListener("keydown", (event) => { if (event.key === "Escape") close(); });
  $("isVendorForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = $("isSubmit");
    button.disabled = true;
    button.textContent = "Inatuma ombi…";
    $("isPaymentInstructions").style.display = "none";
    setStatus("isSubmitStatus", "");
    try {
      const name = $("isVendorName").value.trim();
      const phone = $("isVendorPhone").value.trim();
      const data = await invoke("submit", { vendor_name: name, phone_number: phone });
      $("isPaymentInstructions").style.display = "block";
      setStatus("isSubmitStatus", data.already_pending ? "Ombi lako tayari lipo kwenye orodha ya Authority Press." : "Ombi limetumwa. Sasa fuata maelekezo ya malipo hapa chini.");
      await loadStatus();
    } catch (e) {
      setStatus("isSubmitStatus", e.message || "Ombi halikutumwa. Jaribu tena.", true);
    } finally {
      button.disabled = false;
      button.textContent = $("isVendorRegistrationTitle")?.textContent === "Huisha ruhusa ya Mama Sokoni" ? "Tuma ombi la kuongeza muda" : "Tuma ombi la kujiunga";
    }
  });

  // Add a protected Sokoni dashboard inside Authority Press without altering its existing panels.
  function openRiderIdentityPreview(url, riderName, documentType) {
    if (!url) return;
    let modal = document.getElementById("isRiderIdentityPreview");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "isRiderIdentityPreview";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "isRiderIdentityPreviewTitle");
      modal.style.cssText = "position:fixed;inset:0;z-index:200000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(12,20,15,.82);";
      modal.innerHTML = `
        <section style="display:flex;flex-direction:column;width:min(100%,1000px);height:min(94dvh,900px);background:#fffdfa;border:1px solid #d7c8b8;border-radius:16px;overflow:hidden;box-shadow:0 18px 70px rgba(0,0,0,.35)">
          <header style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 15px;background:#f8eddf;border-bottom:1px solid #e8d6c2">
            <div style="min-width:0"><strong id="isRiderIdentityPreviewTitle" style="display:block;color:#3d2b20">Hati ya dereva</strong><small id="isRiderIdentityPreviewSubtitle" style="color:#725b4b">Mwonekano wa faragha ndani ya Authority Press</small></div>
            <button type="button" id="isRiderIdentityPreviewClose" style="flex:0 0 auto;border:1px solid #b9d4a3;border-radius:9px;padding:10px 13px;background:#e7f2d9;color:#31583a;font-weight:800;cursor:pointer">Funga</button>
          </header>
          <div id="isRiderIdentityPreviewBody" style="display:flex;align-items:center;justify-content:center;flex:1;min-height:0;background:#242824;overflow:auto"></div>
        </section>`;
      document.body.appendChild(modal);
      const closePreview = () => {
        modal.style.display = "none";
        const body = modal.querySelector("#isRiderIdentityPreviewBody");
        if (body) body.replaceChildren();
      };
      modal.querySelector("#isRiderIdentityPreviewClose").addEventListener("click", closePreview);
      modal.addEventListener("click", (event) => { if (event.target === modal) closePreview(); });
      document.addEventListener("keydown", (event) => { if (event.key === "Escape" && modal.style.display !== "none") closePreview(); });
    }
    const title = modal.querySelector("#isRiderIdentityPreviewTitle");
    const subtitle = modal.querySelector("#isRiderIdentityPreviewSubtitle");
    const body = modal.querySelector("#isRiderIdentityPreviewBody");
    title.textContent = "Kitambulisho • " + String(riderName || "Dereva");
    const labels = { national_id: "Kitambulisho cha Taifa", driving_license: "Leseni ya udereva", rider_group_id: "Kitambulisho cha kikundi" };
    subtitle.textContent = (labels[documentType] || "Hati ya utambulisho") + " • Mwonekano wa faragha ndani ya Authority Press";
    body.replaceChildren();
    let extension = "";
    try { extension = new URL(url, window.location.href).pathname.split(".").pop().toLowerCase(); } catch (_) {}
    if (extension === "pdf") {
      const frame = document.createElement("iframe");
      frame.src = url;
      frame.title = "PDF ya kitambulisho cha " + String(riderName || "dereva");
      frame.referrerPolicy = "no-referrer";
      frame.style.cssText = "width:100%;height:100%;min-height:0;border:0;background:#fff";
      body.appendChild(frame);
    } else if (["jpg", "jpeg", "png", "webp"].includes(extension)) {
      const image = document.createElement("img");
      image.src = url;
      image.alt = "Kitambulisho cha " + String(riderName || "dereva");
      image.style.cssText = "display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain";
      body.appendChild(image);
    } else {
      const note = document.createElement("p");
      note.textContent = "Aina hii ya faili haiwezi kuonyeshwa hapa.";
      note.style.cssText = "padding:24px;color:#fff";
      body.appendChild(note);
    }
    modal.style.display = "flex";
    modal.querySelector("#isRiderIdentityPreviewClose").focus();
  }

  function installAuthorityDashboard() {
    const host = document.querySelector("#authorityPressPanel .authority-panel-inner");
    if (!host || $("ioneSokoniAuthoritySection")) return;
    const section = document.createElement("section");
    section.id = "ioneSokoniAuthoritySection";
    section.className = "authority-panel-section";
    section.innerHTML = `
      <div class="authority-section-kicker">I|ONE SOKONI • AUTHORITY ONLY</div>
      <h3> DASHIBODI YA WAFANYABIASHARA WA SOKONI </h3>
      <p class="authority-section-note">Kagua malipo ya mkono ya TZS 1,000. Ruhusa huanza baada ya Authority Press kuthibitisha malipo. Dashibodi hii ni tofauti na usajili wa mabango na Studio ya Waandishi.</p>
      <button type="button" id="isAuthorityRefresh" class="authority-action-button">SASISHA SOKONI</button>
      <div id="isAuthorityMetrics" class="is-metrics"><div class="is-metric"><span>Loading dashboard…</span></div></div>
      <div id="isAuthorityStatus" class="is-status" role="status" aria-live="polite"></div>
      <h3 style="margin-top:22px">USAJILI MPYA • THIBITISHA MALIPO YA MKONO</h3>
      <div id="isAuthorityRequests"></div>
      <h3 style="margin-top:22px">MAMA SOKONI RENEWALS • THIBITISHA MALIPO YA MKONO</h3>
      <p class="authority-section-note">Hapa utaona wauzaji waliopo wanaoomba kuongeza muda. Kagua rekodi ya malipo ya mkono kwanza; kisha thibitisha ili kuongeza siku 30.</p>
      <div id="isAuthorityRenewals"></div>
      <h3 style="margin-top:26px">KATALOGI KUU YA BIDHAA • SIMAMIA BIDHAA ZA SOKONI</h3>
      <p class="authority-section-note">Ongeza makundi, majina na picha rasmi za bidhaa za aina zote—vyakula, mavazi, viatu na vifaa. Mama Sokoni watachagua bidhaa hizi na kuweka bei, kipimo na stock zao wenyewe.</p>
      <div class="is-admin-request" style="margin:10px 0">
        <form id="isCatalogueCategoryForm" class="is-form" style="margin:0">
          <strong>ONGEZA KUNDI LA BIDHAA</strong>
          <label for="isCatalogueCategoryName">Jina la kundi</label><input id="isCatalogueCategoryName" maxlength="80" required placeholder="Mfano: Mavazi na Viatu, Nafaka na vyakula">
          <button type="button" id="isCatalogueClothingPreset" class="authority-action-button">JAZA KUNDI: MAVAZI NA VIATU</button>
          <label for="isCatalogueCategoryOrder">Mpangilio</label><input id="isCatalogueCategoryOrder" type="number" value="0" step="1">
          <button type="submit" class="authority-action-button">HIFADHI KUNDI</button>
        </form>
      </div>
      <div class="is-admin-request" style="margin:10px 0">
        <form id="isCatalogueItemForm" class="is-form" style="margin:0">
          <strong id="isCatalogueItemFormTitle">ONGEZA BIDHAA KWENYE KATALOGI</strong>
          <input id="isCatalogueItemId" type="hidden">
          <label for="isCatalogueItemCategory">Kundi</label><select id="isCatalogueItemCategory" required style="min-height:44px;padding:10px;border-radius:9px"></select>
          <label for="isCatalogueItemName">Jina la bidhaa</label><input id="isCatalogueItemName" maxlength="140" required placeholder="Mfano: Mchele wa Mbeya">
          <label for="isCatalogueItemDescription">Maelezo (si lazima)</label><textarea id="isCatalogueItemDescription" maxlength="1200" rows="2" style="padding:10px;border-radius:9px"></textarea>
          <label for="isCatalogueItemPhoto">Picha rasmi ya bidhaa (chakula, nguo, viatu n.k. • JPG, PNG au WebP, hadi MB 5)</label><input id="isCatalogueItemPhoto" type="file" accept="image/jpeg,image/png,image/webp">
          <label for="isCatalogueItemOrder">Mpangilio</label><input id="isCatalogueItemOrder" type="number" value="0" step="1">
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="submit" class="authority-action-button" id="isCatalogueItemSave">HIFADHI BIDHAA</button><button type="button" class="authority-action-button" id="isCatalogueItemCancel" style="display:none">GHAIRI</button></div>
        </form>
      </div>
      <div id="isAuthorityCatalogueStatus" class="is-status" role="status" aria-live="polite"></div>
      <button type="button" id="isAuthorityCatalogueRefresh" class="authority-action-button">SASISHA KATALOGI</button>
      <div id="isAuthorityCatalogueItems" class="is-vendors"></div>
      <h3 style="margin-top:22px">WAFANYABIASHARA WA SOKONI</h3>
      <div id="isAuthorityVendors" class="is-vendors"></div>
      <h3 style="margin-top:22px">BODA YANGU • UTHIBITISHO WA MADEREVA</h3>
      <p class="authority-section-note">Thibitisha dereva baada ya kukagua utambulisho na mawasiliano yake. Eneo la dereva ni la faragha na hushirikishwa wakati wa safari aliyopewa tu.</p>
      <div id="isAuthorityRiders" class="is-vendors"></div>`;
    host.appendChild(section);
    $("isAuthorityRefresh").addEventListener("click", loadAuthorityDashboard);
    $("isAuthorityCatalogueRefresh").addEventListener("click", loadAuthorityCatalogue);
    $("isCatalogueCategoryForm").addEventListener("submit", saveAuthorityCatalogueCategory);
    $("isCatalogueClothingPreset").addEventListener("click", () => {
      $("isCatalogueCategoryName").value = "Mavazi na Viatu";
      $("isCatalogueCategoryOrder").value = "30";
      $("isCatalogueCategoryName").focus();
    });
    $("isCatalogueItemForm").addEventListener("submit", saveAuthorityCatalogueItem);
    $("isCatalogueItemCancel").addEventListener("click", resetAuthorityCatalogueItemForm);
  }
  async function loadAuthorityDashboard() {
    const status = $("isAuthorityStatus");
    const requests = $("isAuthorityRequests");
    const renewals = $("isAuthorityRenewals");
    const metrics = $("isAuthorityMetrics");
    const vendorList = $("isAuthorityVendors");
    const riderList = $("isAuthorityRiders");
    if (!status || !requests || !renewals || !metrics || !vendorList || !riderList) return;
    status.textContent = "Inapakia taarifa salama za Sokoni…";
    requests.replaceChildren();
    renewals.replaceChildren();
    try {
      const data = await invoke("authority_dashboard");
      const m = data.metrics || {};
      const metricItems = [
        ["Maombi yanayosubiri", m.pending || 0],
        ["Wafanyabiashara wenye ruhusa", m.activeVendors || 0],
        ["Ruhusa zilizoisha", m.expiredVendors || 0],
        ["Malipo yaliyothibitishwa", m.confirmedPayments || 0],
        ["Mapato yote", "TZS " + Number(m.totalRevenueTzs || 0).toLocaleString("en-TZ")],
        ["Maombi ya madereva yanayosubiri", m.pendingRiders || 0],
        ["Madereva waliothibitishwa", m.verifiedRiders || 0]
      ];
      metrics.replaceChildren();
      metricItems.forEach(([label, value]) => {
        const item = document.createElement("div");
        item.className = "is-metric";
        const name = document.createElement("span");
        name.textContent = label;
        const number = document.createElement("b");
        number.textContent = String(value);
        item.append(name, number);
        metrics.appendChild(item);
      });
      const pending = (data.requests || []).filter((r) => r.status === "pending");
      const newRegistrations = pending.filter((r) => !r.vendor_id);
      const renewalRequests = pending.filter((r) => !!r.vendor_id);
      const renderPaymentRequests = (items, host, isRenewal) => {
        if (!items.length) {
          const empty = document.createElement("p"); empty.className = "authority-section-note";
          empty.textContent = isRenewal ? "Hakuna maombi ya kuongeza muda yanayosubiri." : "Hakuna maombi mapya yanayosubiri uthibitisho wa malipo.";
          host.appendChild(empty); return;
        }
        items.forEach((request) => {
          const card = document.createElement("article"); card.className = "is-admin-request";
          const title = document.createElement("strong"); title.textContent = escText(request.vendor_name);
          const phone = document.createElement("p"); phone.textContent = "Simu: " + escText(request.phone_number);
          const amount = document.createElement("p"); amount.textContent = "Malipo ya mkono ya kuthibitisha: TZS " + Number(request.amount_tzs || 1000).toLocaleString("en-TZ");
          const created = document.createElement("p"); created.textContent = "Tarehe ya ombi: " + new Date(request.created_at).toLocaleString("en-GB");
          card.append(title, phone, amount, created);
          if (isRenewal && request.previous_paid_until) {
            const previous = document.createElement("p"); previous.textContent = "Ruhusa ya awali iliisha: " + new Date(request.previous_paid_until).toLocaleString("en-GB"); card.appendChild(previous);
          }
          const verify = document.createElement("p"); verify.textContent = "Kabla ya kuidhinisha: hakiki mwenyewe kuwa TZS 1,000 imepokelewa kwenye rekodi za malipo. Kitufe hiki hakikagui malipo kiotomatiki."; card.appendChild(verify);
          const actions = document.createElement("div"); actions.className = "is-admin-actions";
          const approve = document.createElement("button"); approve.type = "button";
          approve.textContent = isRenewal ? "THIBITISHA MALIPO YA MKONO • ONGEZA SIKU 30" : "THIBITISHA MALIPO YA MKONO NA RUHUSU";
          approve.addEventListener("click", () => reviewRequest(request.id, "approve", approve));
          const reject = document.createElement("button"); reject.type = "button"; reject.className = "reject"; reject.textContent = "KATAA";
          reject.addEventListener("click", () => reviewRequest(request.id, "reject", reject));
          actions.append(approve, reject); card.appendChild(actions); host.appendChild(card);
        });
      };
      renderPaymentRequests(newRegistrations, requests, false);
      renderPaymentRequests(renewalRequests, renewals, true);
      vendorList.replaceChildren();
      const registered = data.vendors || [];
      if (!registered.length) {
        const emptyVendor = document.createElement("p");
        emptyVendor.className = "authority-section-note";
        emptyVendor.textContent = "Bado hakuna mfanyabiashara wa Sokoni aliyeidhinishwa.";
        vendorList.appendChild(emptyVendor);
      }
      registered.forEach((vendor) => {
        const row = document.createElement("div");
        row.className = "is-vendor";
        const name = document.createElement("strong");
        name.textContent = escText(vendor.vendor_name);
        const phone = document.createElement("small");
        phone.textContent = "Simu: " + escText(vendor.phone_number);
        const expires = document.createElement("p");
        const expired = Date.parse(vendor.paid_until) <= Date.now();
        expires.textContent = (expired ? "Ruhusa imeisha: " : "Ruhusa inaisha: ") + new Date(vendor.paid_until).toLocaleDateString("en-GB");
        row.append(name, phone, expires);
        vendorList.appendChild(row);
      });
      riderList.replaceChildren();
      const riderApps = data.riderApplications || [];
      if (!riderApps.length) {
        const emptyRider = document.createElement("p");
        emptyRider.className = "authority-section-note";
        emptyRider.textContent = "No rider applications have been submitted.";
        riderList.appendChild(emptyRider);
      }
      riderApps.forEach((application) => {
        const row = document.createElement("article");
        row.className = "is-admin-request";
        if (application.profile_photo_url) {
          const profilePhoto = document.createElement("img");
          profilePhoto.src = application.profile_photo_url; profilePhoto.alt = "Picha ya dereva " + application.rider_name;
          profilePhoto.width = 76; profilePhoto.height = 76;
          profilePhoto.style.cssText = "width:76px;height:76px;object-fit:cover;border-radius:50%;border:2px solid #b9d4a3;margin-bottom:10px";
          row.appendChild(profilePhoto);
        }
        const name = document.createElement("strong");
        name.textContent = escText(application.rider_name);
        const statusLabels = { pending: "INASUBIRI UKAGUZI", processing: "UKAGUZI UNAENDELEA", approved: "AMEIDHINISHWA", rejected: "AMEKATALIWA" };
        const status = document.createElement("p");
        status.textContent = "Hali: " + (statusLabels[application.status] || escText(application.status));
        const phone = document.createElement("p");
        phone.textContent = "Simu ya dereva: " + escText(application.phone_number);
        const vehicleType = document.createElement("p");
        vehicleType.textContent = "Aina ya chombo: " + (application.vehicle_type === "bajaji" ? "Bajaji 🛺" : "Boda Boda 🏍️");
        const plate = document.createElement("p");
        plate.textContent = "Namba ya usajili: " + (application.motorcycle_plate ? escText(application.motorcycle_plate) : "Haipo kwenye maombi ya zamani");
        const group = document.createElement("p");
        group.textContent = "Kikundi: " + (application.vehicle_type === "bajaji" ? "Haitumiki kwa Bajaji" : (application.rider_group_name ? escText(application.rider_group_name) : "Haipo kwenye maombi ya zamani"));
        const chairman = document.createElement("p");
        chairman.textContent = "Simu ya mwenyekiti: " + (application.vehicle_type === "bajaji" ? "Haitumiki kwa Bajaji" : (application.chairman_phone ? escText(application.chairman_phone) : "Haipo kwenye maombi ya zamani"));
        const docTypeLabels = { driving_license: "Leseni ya udereva", national_id: "Kitambulisho cha Taifa", rider_group_id: "Kitambulisho cha kikundi" };
        const docType = document.createElement("p");
        docType.textContent = "Aina ya kitambulisho: " + (docTypeLabels[application.identity_document_type] || "Hakikuambatanishwa kwenye ombi la zamani");
        const date = document.createElement("p");
        date.textContent = "Tarehe ya ombi: " + new Date(application.created_at).toLocaleString("en-GB");
        row.append(name, status, phone, vehicleType, plate, group, chairman, docType, date);
        if (application.identity_document_url) {
          const doc = document.createElement("button");
          doc.type = "button";
          doc.textContent = "ANGALIA KITAMBULISHO HAPA";
          doc.style.cssText = "display:inline-block;margin:6px 0;border:1px solid #b9d4a3;border-radius:9px;padding:10px 13px;background:#e7f2d9;color:#31583a;font-weight:800;cursor:pointer";
          doc.addEventListener("click", () => openRiderIdentityPreview(application.identity_document_url, application.rider_name, application.identity_document_type));
          row.appendChild(doc);
        } else {
          const missing = document.createElement("p");
          missing.textContent = "Hakuna faili la kitambulisho lililohifadhiwa kwa ombi hili.";
          row.appendChild(missing);
        }
        if (application.reviewed_at) {
          const reviewed = document.createElement("p");
          reviewed.textContent = "Tarehe ya uamuzi: " + new Date(application.reviewed_at).toLocaleString("en-GB") + (application.reviewed_by ? " • " + application.reviewed_by : "");
          row.appendChild(reviewed);
        }
        if (application.admin_note) {
          const note = document.createElement("p");
          note.textContent = "Maelezo ya Authority: " + escText(application.admin_note);
          row.appendChild(note);
        }
        if (application.status === "pending") {
          const actions = document.createElement("div");
          actions.className = "is-admin-actions";
          const approve = document.createElement("button");
          approve.type = "button";
          approve.textContent = "THIBITISHA DEREVA";
          approve.addEventListener("click", () => reviewRider(application.id, "approve_rider", approve));
          const reject = document.createElement("button");
          reject.type = "button";
          reject.className = "reject";
          reject.textContent = "KATAA";
          reject.addEventListener("click", () => reviewRider(application.id, "reject_rider", reject));
          actions.append(approve, reject);
          row.appendChild(actions);
        }
        riderList.appendChild(row);
      });
      const verifiedRiders = data.riders || [];
      if (verifiedRiders.length) {
        const heading = document.createElement("h4"); heading.textContent = "RUHUSA ZA BODA • TAREHE ZA MALIPO"; riderList.appendChild(heading);
      }
      verifiedRiders.forEach((rider) => {
        const row = document.createElement("article"); row.className = "is-admin-request";
        const name = document.createElement("strong"); name.textContent = escText(rider.rider_name);
        const phone = document.createElement("p"); phone.textContent = "Simu: " + escText(rider.phone_number);
        const accessIsLive = rider.access_payment_confirmed === true && !!rider.access_expires_at && Date.parse(rider.access_expires_at) > Date.now();
        const state = document.createElement("p");
        state.textContent = "Hali: " + (accessIsLive ? "SOKONI IMEWASHWA" : "SOKONI IMEFUNGIWA / RUHUSA IMEISHA");
        const start = document.createElement("input"); start.type = "date"; start.id = "isRiderAccessStart-" + rider.id; start.setAttribute("aria-label", "Tarehe ya kuanza ruhusa");
        const startLabel = document.createElement("label"); startLabel.htmlFor = start.id; startLabel.textContent = "Tarehe ya kuanza ruhusa";
        const expiry = document.createElement("input"); expiry.type = "date"; expiry.id = "isRiderAccessExpiry-" + rider.id; expiry.setAttribute("aria-label", "Tarehe ya mwisho ya ruhusa");
        const expiryLabel = document.createElement("label"); expiryLabel.htmlFor = expiry.id; expiryLabel.textContent = "Tarehe ya mwisho ya ruhusa";
        const dateString = (d) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
        const today = new Date(); start.value = rider.access_started_at ? dateString(new Date(rider.access_started_at)) : dateString(today);
        const defaultExpiry = new Date(today); defaultExpiry.setDate(defaultExpiry.getDate()+90);
        expiry.value = rider.access_expires_at ? dateString(new Date(rider.access_expires_at)) : dateString(defaultExpiry);
        const record = document.createElement("p");
        record.textContent = rider.access_started_at && rider.access_expires_at
          ? "Rekodi: " + new Date(rider.access_started_at).toLocaleDateString("en-GB") + " hadi " + new Date(rider.access_expires_at).toLocaleDateString("en-GB") + " • TZS " + Number(rider.access_amount_tzs || 0).toLocaleString("en-TZ")
          : "Hakuna tarehe za ruhusa zilizorekodiwa bado.";
        const actions = document.createElement("div"); actions.className = "is-admin-actions";
        const give = document.createElement("button"); give.type = "button"; give.textContent = "TOA RUHUSA";
        give.addEventListener("click", async () => {
          if (!start.value || !expiry.value || expiry.value <= start.value) { $("isAuthorityStatus").textContent = "Weka tarehe sahihi ya kuanza na tarehe ya mwisho."; $("isAuthorityStatus").classList.add("error"); return; }
          give.disabled = true;
          try {
            const result = await invoke("set_rider_access", { rider_id: rider.id, grant: true, start_date: start.value, expiry_date: expiry.value });
            $("isAuthorityStatus").textContent = result.message || "Ruhusa imetolewa."; $("isAuthorityStatus").classList.remove("error"); await loadAuthorityDashboard();
          } catch (e) { $("isAuthorityStatus").textContent = e.message || "Ruhusa haikutolewa."; $("isAuthorityStatus").classList.add("error"); give.disabled = false; }
        });
        const revoke = document.createElement("button"); revoke.type = "button"; revoke.className = "reject"; revoke.textContent = "FUNGIA SOKONI";
        revoke.addEventListener("click", async () => {
          revoke.disabled = true;
          try {
            const result = await invoke("set_rider_access", { rider_id: rider.id, grant: false });
            $("isAuthorityStatus").textContent = result.message || "Ruhusa imefungwa."; $("isAuthorityStatus").classList.remove("error"); await loadAuthorityDashboard();
          } catch (e) { $("isAuthorityStatus").textContent = e.message || "Ruhusa haikufungwa."; $("isAuthorityStatus").classList.add("error"); revoke.disabled = false; }
        });
        actions.append(give, revoke); row.append(name, phone, state, startLabel, start, expiryLabel, expiry, record, actions); riderList.appendChild(row);
      });
      await loadAuthorityCatalogue();
      status.textContent = "Dashibodi ya Sokoni imesasishwa. Thibitisha malipo kabla ya kutoa ruhusa.";
    } catch (e) {
      status.textContent = e.message || "Imeshindikana kupakia dashibodi ya Sokoni.";
      status.classList.add("error");
    }
  }
  function setCatalogueStatus(message, isError) {
    const box = $("isAuthorityCatalogueStatus"); if (!box) return;
    box.textContent = message || ""; box.classList.toggle("error", !!isError);
  }
  function resetAuthorityCatalogueItemForm() {
    $("isCatalogueItemForm").reset(); $("isCatalogueItemId").value = "";
    $("isCatalogueItemFormTitle").textContent = "ONGEZA BIDHAA KWENYE KATALOGI";
    $("isCatalogueItemSave").textContent = "HIFADHI BIDHAA";
    $("isCatalogueItemCancel").style.display = "none";
  }
  async function loadAuthorityCatalogue() {
    const host = $("isAuthorityCatalogueItems"); if (!host) return;
    host.textContent = "Inapakia katalogi kuu…";
    try {
      const data = await invoke("catalogue_admin_list");
      const categories = data.categories || [], items = data.items || [];
      const select = $("isCatalogueItemCategory"); select.replaceChildren();
      categories.filter(c => c.is_active).forEach(category => {
        const option = document.createElement("option"); option.value = category.id; option.textContent = category.name; select.appendChild(option);
      });
      host.replaceChildren();
      const categoryMap = new Map(categories.map(c => [c.id, c.name]));
      if (!categories.length) {
        const note = document.createElement("p"); note.className = "authority-section-note"; note.textContent = "Anza kwa kuongeza kundi la bidhaa, kisha ongeza bidhaa ndani ya kundi hilo."; host.appendChild(note);
      }
      if (!items.length && categories.length) {
        const note = document.createElement("p"); note.className = "authority-section-note"; note.textContent = "Bado hakuna bidhaa kwenye katalogi."; host.appendChild(note);
      }
      items.forEach(item => {
        const card = document.createElement("article"); card.className = "is-admin-request";
        card.style.cssText = "display:grid;grid-template-columns:76px minmax(0,1fr);gap:12px;align-items:start";
        if (item.photo_url) { const img = document.createElement("img"); img.src = item.photo_url; img.alt = item.product_name; img.style.cssText = "width:76px;height:76px;object-fit:cover;border-radius:9px"; card.appendChild(img); }
        const body = document.createElement("div");
        const title = document.createElement("strong"); title.textContent = item.product_name;
        const meta = document.createElement("p"); meta.textContent = (categoryMap.get(item.category_id) || "Kundi limeondolewa") + " • " + (item.is_active ? "ACTIVE" : "INACTIVE");
        const desc = document.createElement("p"); desc.textContent = item.description || "Hakuna maelezo.";
        const actions = document.createElement("div"); actions.className = "is-admin-actions";
        const edit = document.createElement("button"); edit.type = "button"; edit.textContent = "HARIRI";
        edit.addEventListener("click", () => {
          $("isCatalogueItemId").value = item.id; $("isCatalogueItemCategory").value = item.category_id;
          $("isCatalogueItemName").value = item.product_name; $("isCatalogueItemDescription").value = item.description || "";
          $("isCatalogueItemOrder").value = String(item.sort_order || 0); $("isCatalogueItemPhoto").value = "";
          $("isCatalogueItemFormTitle").textContent = "HARIRI BIDHAA YA KATALOGI";
          $("isCatalogueItemSave").textContent = "HIFADHI MABADILIKO"; $("isCatalogueItemCancel").style.display = "inline-block";
          $("isCatalogueItemForm").scrollIntoView({ behavior: "smooth", block: "center" });
        });
        const toggle = document.createElement("button"); toggle.type = "button"; toggle.className = item.is_active ? "reject" : "";
        toggle.textContent = item.is_active ? "ZIMA" : "WASHA";
        toggle.addEventListener("click", async () => {
          if (item.is_active && !window.confirm("Kuzima bidhaa hii kutazificha kwa wanunuzi. Bei, stock na historia za wauzaji zitahifadhiwa. Unaendelea?")) return;
          toggle.disabled = true;
          try { const result = await invoke("catalogue_admin_toggle_item", { item_id: item.id, is_active: !item.is_active }); setCatalogueStatus(result.message); await loadAuthorityCatalogue(); }
          catch (e) { setCatalogueStatus(e.message || "Imeshindikana kubadili hali ya bidhaa.", true); toggle.disabled = false; }
        });
        actions.append(edit, toggle); body.append(title, meta, desc, actions); card.appendChild(body); host.appendChild(card);
      });
      if (!$("isCatalogueItemCancel").dataset.bound) { $("isCatalogueItemCancel").dataset.bound = "true"; $("isCatalogueItemCancel").style.display = "none"; }
      setCatalogueStatus("Katalogi imepakiwa: " + categories.length + " makundi, " + items.length + " bidhaa.");
    } catch (e) { host.textContent = e.message || "Imeshindikana kupakia katalogi."; setCatalogueStatus(host.textContent, true); }
  }
  async function saveAuthorityCatalogueCategory(event) {
    event.preventDefault(); const button = event.submitter || $("isCatalogueCategoryForm").querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const result = await invoke("catalogue_admin_save_category", { name: $("isCatalogueCategoryName").value.trim(), sort_order: Number($("isCatalogueCategoryOrder").value || 0) });
      $("isCatalogueCategoryForm").reset(); $("isCatalogueCategoryOrder").value = "0";
      setCatalogueStatus(result.message || "Kundi limehifadhiwa."); await loadAuthorityCatalogue();
    } catch (e) { setCatalogueStatus(e.message || "Kundi halikuhifadhiwa.", true); }
    finally { button.disabled = false; }
  }
  async function saveAuthorityCatalogueItem(event) {
    event.preventDefault(); const button = $("isCatalogueItemSave"); button.disabled = true;
    try {
      const id = $("isCatalogueItemId").value, photo = $("isCatalogueItemPhoto").files?.[0];
      if (!id && !photo) throw new Error("Pakia picha rasmi ya bidhaa kabla ya kuihifadhi.");
      let image_base64 = null, image_mime = null;
      if (photo) {
        if (photo.size > 5 * 1024 * 1024 || !["image/jpeg","image/png","image/webp"].includes(photo.type)) throw new Error("Tumia picha ya JPG, PNG au WebP isiyozidi MB 5.");
        image_base64 = await fileToBase64(photo); image_mime = photo.type;
      }
      const result = await invoke("catalogue_admin_save_item", {
        item_id: id, category_id: $("isCatalogueItemCategory").value,
        product_name: $("isCatalogueItemName").value.trim(),
        description: $("isCatalogueItemDescription").value.trim(),
        sort_order: Number($("isCatalogueItemOrder").value || 0), image_base64, image_mime
      });
      resetAuthorityCatalogueItemForm(); setCatalogueStatus(result.message || "Bidhaa imehifadhiwa."); await loadAuthorityCatalogue();
    } catch (e) { setCatalogueStatus(e.message || "Bidhaa haikuhifadhiwa.", true); }
    finally { button.disabled = false; }
  }

  async function reviewRider(id, action, button) {
    button.disabled = true;
    const note = action === "reject_rider" ? (window.prompt("Sababu ya kukataa ombi la dereva (si lazima):") || "") : "";
    try {
      const data = await invoke(action, { application_id: id, note });
      $("isAuthorityStatus").textContent = data.message || "Ombi la dereva limekaguliwa.";
      $("isAuthorityStatus").classList.remove("error");
      await loadAuthorityDashboard();
    } catch (e) {
      $("isAuthorityStatus").textContent = e.message || "Uamuzi wa dereva haukuhifadhiwa.";
      $("isAuthorityStatus").classList.add("error");
      button.disabled = false;
    }
  }
  async function reviewRequest(id, action, button) {
    button.disabled = true;
    const card = button.closest(".is-admin-request");
    if (action === "approve" && !window.confirm("Thibitisha kuwa umehakiki rekodi za malipo ya mkono na umepokea TZS 1,000. Ruhusa itafunguliwa kwa siku 30 tu baada ya uthibitisho huu.")) { button.disabled = false; return; }
    const note = window.prompt(action === "reject" ? "Sababu ya kukataa ombi hili (si lazima):" : "Namba ya muamala au maelezo ya uthibitisho wa malipo (si lazima):") || "";
    try {
      const data = await invoke(action, { request_id: id, note, manual_payment_confirmed: action === "approve" });
      if (card) card.remove();
      $("isAuthorityStatus").textContent = data.message || "Imehifadhiwa.";
      $("isAuthorityStatus").classList.remove("error");
      await loadAuthorityDashboard();
    } catch (e) {
      $("isAuthorityStatus").textContent = e.message || "The decision was not saved.";
      $("isAuthorityStatus").classList.add("error");
      button.disabled = false;
    }
  }

  function wireTile() {
    // Delegate from the document so the Sokoni tile remains clickable even if
    // the home grid is rebuilt after this module has initialized.
    document.addEventListener("click", (event) => {
      const tile = event.target && typeof event.target.closest === "function"
        ? event.target.closest("#openSokoni, #openRideHailing")
        : null;
      if (!tile) return;
      event.preventDefault();
      open(tile.id === "openRideHailing");
    }, true);
    // Authority Press is injected only after its unlock flow builds the panel.
    // The old one-shot call ran at DOMContentLoaded, before that host existed,
    // so the rider approval section was silently never mounted.
    const ensureAuthorityDashboard = () => {
      const installed = !!document.getElementById("ioneSokoniAuthoritySection");
      if (!installed) installAuthorityDashboard();
      if (document.getElementById("ioneSokoniAuthoritySection")) {
        if (window.__ioneSokoniAuthorityObserver) {
          window.__ioneSokoniAuthorityObserver.disconnect();
          window.__ioneSokoniAuthorityObserver = null;
        }
        if (!window.__ioneSokoniAuthorityInitialLoad) {
          window.__ioneSokoniAuthorityInitialLoad = true;
          window.setTimeout(() => loadAuthorityDashboard(), 0);
        }
      }
    };
    ensureAuthorityDashboard();
    if (!document.getElementById("ioneSokoniAuthoritySection") && !window.__ioneSokoniAuthorityObserver) {
      window.__ioneSokoniAuthorityObserver = new MutationObserver(ensureAuthorityDashboard);
      window.__ioneSokoniAuthorityObserver.observe(document.documentElement, { childList: true, subtree: true });
    }
    try {
      const pushParams=new URLSearchParams(window.location.search);
      const pushDestination=pushParams.get("ionePushDestination");
      if (pushDestination === "sokoni" || pushDestination === "ride") {
        window.__ioneSokoniTargetDeliveryId=pushParams.get("ioneDeliveryId")||null;
        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.delete("ionePushDestination"); currentUrl.searchParams.delete("ioneDeliveryId");
        window.history.replaceState({}, "", currentUrl.pathname + currentUrl.search + currentUrl.hash);
        // Passenger-trip alerts must open the Ride Hailing view, not the Sokoni storefront.
        window.setTimeout(() => open(pushDestination === "ride"), 350);
      }
    } catch (_) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wireTile, { once: true });
  else wireTile();
  function openRegistration(kind) {
    const vendor = kind === "vendor";
    overlay.classList.remove("is-register-vendor", "is-register-rider", "is-ride-hailing");
    const brand = overlay.querySelector(".is-brand");
    if (brand) brand.textContent = vendor ? "I|ONE • SOKONI" : "I|ONE • RIDE HAILING";
    overlay.classList.add("is-registration-only", vendor ? "is-register-vendor" : "is-register-rider");
    overlay.style.display = "block";
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    const targets = vendor ? ["isVendorRegistration", "isVendorStatusSection"] : ["isRiderRegistration"];
    ["isVendorRegistration", "isVendorStatusSection", "isRiderRegistration"].forEach(id => { const section = $(id); if (section) section.style.display = targets.includes(id) ? "block" : "none"; });
    if (vendor) loadStatus();
    const first = $(targets[0]); if (first) first.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  window.IoneSokoni = Object.freeze({ open, close, openRegistration, refreshStatus: loadStatus, refreshVendors: loadVendors, refreshAuthorityDashboard: loadAuthorityDashboard });
})();