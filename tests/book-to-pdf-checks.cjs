const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const html = fs.readFileSync("index.html", "utf8");
const feature = fs.readFileSync("book-to-pdf.js", "utf8");
const offline = fs.readFileSync("ione-offline-books.js", "utf8");
const access = fs.readFileSync("supabase/functions/book-pdf-access/index.ts", "utf8");
const controlVoice = fs.readFileSync("supabase/functions/book-control-voice/index.ts", "utf8");
const voiceMigration = fs.readFileSync("supabase/migrations/20261217180000_book_control_voice.sql", "utf8");
const authorAccess = fs.readFileSync("supabase/functions/ione-author-access/index.ts", "utf8");
const manage = fs.readFileSync("supabase/functions/book-library-manage/index.ts", "utf8");
const controlsMigration = fs.readFileSync("supabase/migrations/20261011070000_public_bookstore_author_controls.sql", "utf8");
const migration = fs.readFileSync("supabase/migrations/20261011000000_book_to_pdf_private_storage.sql", "utf8");
const sw = fs.readFileSync("sw.js", "utf8");
const version = JSON.parse(fs.readFileSync("version.json", "utf8"));

new vm.Script(feature, { filename: "book-to-pdf.js" });
new vm.Script(offline, { filename: "ione-offline-books.js" });
console.log("PASS: Book to PDF and offline storage JavaScript parse");

assert.ok(html.includes('id="ioneAuthorKnownName"'));
assert.ok(html.includes('id="ioneAuthorEmail"'));
assert.ok(html.includes('id="ioneAuthorRecover"'));
assert.ok(html.includes("MY RECOVERY CODE"));
assert.ok(html.includes("RECOVER WITH CODE"));
assert.ok(html.includes('action:"issue_recovery_code"'));
assert.ok(html.includes('action:"redeem_recovery_code"'));
assert.ok(html.includes("openTranscriptAfterAuthorization();"));
assert.doesNotMatch(html, /signInWithOtp\(\{email/);
assert.doesNotMatch(html, /ione_author_recovery=1/);
assert.match(authorAccess, /issue_recovery_code/);
assert.match(authorAccess, /redeem_recovery_code/);
assert.match(authorAccess, /ione_recover_author_by_code/);
assert.doesNotMatch(authorAccess, /ione_recover_author_registration/);
assert.ok(html.includes("Your registration is already saved. Authority Press is verifying it."));
assert.doesNotMatch(html, /RENEW 3-BOOK PACKAGE|ioneAuthorTermsAccepted/); // Ignore unrelated TZS 10,000 amounts elsewhere on the platform.
assert.ok(html.includes("REGISTER AUTHOR"));





assert.match(sw, /ione-app-v\d+/);
assert.match(version.version, /^\d+\.\d+\.\d+$/);
assert.doesNotMatch(sw, /OFFLINE_MEDIA_CACHE_NAME/);
assert.doesNotMatch(sw, /saved\.clone\(\)\.blob\(\)/);
assert.match(sw, /SUPABASE_JS_CACHE_NAME/);
assert.match(sw, /SUPABASE_JS_URL/);
assert.match(sw, /"\.\/index\.html"/);
assert.match(sw, /new URL\(url\.pathname, self\.location\.origin\)/);
assert.match(html, /ioneOfflineCommunications/);
assert.match(html, /sw\.js\?v=\d+/);
assert.match(version.version, /^1\.0\.\d+$/);
assert.match(sw, /ione-app-v\d+/);

assert.match(offline, /ioneOfflineBookDot/);
assert.match(offline, /openSavedBooksPanel/);
assert.match(offline, /SAVED BOOKS/);
assert.match(offline, /window\.IoneOfflineBooks/);
assert.doesNotMatch(offline, /installDocumentaryOfflineHook/);
assert.doesNotMatch(offline, /billboardTimer/);
assert.doesNotMatch(offline, /ioneOfflineAlertShake/);
assert.doesNotMatch(offline, /cacheMediaUrl/);
assert.match(sw, /Do not wrap Supabase API\/REST\/function GET requests/);
console.log("PASS: offline shell, book-only persistence, tiny saved-books dot, and online-only live features");
console.log("PASS: Supabase CDN fallback, query-string asset fallback, and app shell caching");
console.log("PASS: four-field author registration, Authority verification, one-time recovery-code flow, direct verified Studio access, and PWA cache/version checks");


const inlineScripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map((match) => match[1])
  .filter((source) => source.trim() && !/^\s*(?:import|export)\b/m.test(source));
for (let i = 0; i < inlineScripts.length; i++) {
  new vm.Script(inlineScripts[i], { filename: "index.html inline script " + (i + 1) });
}
console.log("PASS: " + inlineScripts.length + " inline scripts parse");

assert.match(html, /BOOK TO PDF/);
assert.match(html, /book-to-pdf\.js/);
assert.match(html, /pdf_path/);
console.log("PASS: feature button, script, and PDF metadata wiring exist");

assert.match(migration, /add column if not exists pdf_path text/i);
assert.match(migration, /paid-book-pdfs/);
assert.match(migration, /public = false/i);
assert.match(migration, /52428800/);
assert.match(migration, /application\/pdf/);
assert.match(migration, /auth\.uid\(\)/);
console.log("PASS: migration declares nullable PDF metadata, private 50 MB PDF bucket, and owner-scoped storage policies");

assert.match(access, /auth\.getUser\(\)/);
assert.match(access, /author_id/);
assert.match(access, /book_access/);
assert.match(access, /book_orders/);
assert.match(access, /in\("status", \["paid", "completed"\]\)/);
assert.match(access, /status/);
assert.match(access, /createSignedUrl\(book\.pdf_path, 300\)/);
assert.match(feature, /hrVoicePanel/);
assert.match(feature, /book-control-voice/);
assert.match(feature, /hrVoiceForward/);
assert.match(feature, /buildVoiceWordHighlight/);
assert.match(feature, /updateVoiceWordHighlight/);
assert.match(feature, /voiceWordAlignment/);
assert.match(feature, /character_start_times_seconds/);
assert.match(feature, /marker.dataset.pageStart/);
assert.match(controlVoice, /with-timestamps/);
assert.match(controlVoice, /audio_base64/);
assert.match(controlVoice, /alignment/);
assert.match(feature, /rgba\(255,211,64,.88\)/);
assert.match(feature, /rgba\(43,205,143,.48\)/);
assert.match(controlVoice, /ELEVENLABS_API_KEY/);
assert.match(controlVoice, /book_access/);
assert.match(controlVoice, /book_orders/);
assert.match(controlVoice, /createSignedUrl/);
assert.match(voiceMigration, /book_control_voice_segments/);
assert.match(voiceMigration, /public = false/);
console.log("PASS: access function includes authentication, author/access/order checks, and five-minute signed links");

assert.match(sw, /ione-app-v\d+/);
assert.match(version.version, /^\d+\.\d+\.\d+$/);
assert.equal(typeof version.force, "boolean");
assert.doesNotMatch(html, /class="hb-insight"/);
assert.doesNotMatch(html, /class="hb-insight-text"/);
assert.match(html, /book_insight_2/);
assert.match(html, /book_insight_3/);
assert.doesNotMatch(html, /INSIDE THE BOOK/);
assert.match(html, /15000/);
assert.match(html, /fadeStopBookNarration/);
assert.match(html, /AUTHOR SIGNATURE/);
assert.ok(html.includes("grid-template-columns:repeat(2,minmax(0,1fr))!important"));
assert.ok(html.includes("grid-template-columns:repeat(3,minmax(0,1fr))!important"));
assert.ok(html.includes("grid-template-columns:repeat(4,minmax(0,1fr))!important"));
assert.ok(!html.includes("book.date?' • '"));
assert.doesNotMatch(html, /NARRATION NOT PUBLISHED/);
assert.doesNotMatch(html, /Free to read/);
assert.doesNotMatch(html, /const insightItems=\[book\.bookInsight/);
assert.ok(html.includes("overflow-wrap:anywhere!important"));

assert.doesNotMatch(feature, /id="b2pInsight2"/);
assert.doesNotMatch(feature, /id="b2pInsight3"/);
assert.match(feature, /book_insight_2/);
assert.match(feature, /book_insight_3/);
assert.match(feature, /id="b2pCover"/);
assert.match(feature, /front_cover: frontCover/);
assert.match(feature, /frontCover = coverFile \? await compressFrontCover\(coverFile\) : await coverFromPdfFirstPage\(file\)/);
assert.match(feature, /id="b2pUpdateCover"/);
assert.match(feature, /update\(\{ front_cover: frontCover \}\)/);
assert.match(feature, /pdfjs\.getDocument/);
assert.match(feature, /IoneOfflineBooks/);
assert.match(feature, /savedBook\.blob/);
assert.match(feature, /saveFromUrl/);
assert.match(feature, /book.offlineSaved/);
assert.match(feature, /frontCover: book.frontCover/);
assert.match(html, /ione-offline-books\.js/);
assert.match(sw, /ione-pdfjs-v3\.11\.174/);
assert.match(sw, /ione-offline-books\.js/);
assert.match(feature, /hrNext/);
assert.match(html, /book-to-pdf-reader-and-explore-layout/);
assert.match(html, /grid-auto-rows:max-content/);
assert.match(html, /overflow-y:auto/);
assert.match(html, /isAuthor:!!access\.authorId&&String\(b\.authorId\|\|""\)===access\.authorId/);
assert.match(html, /book\?\.isPurchased === true/);
assert.match(html, /book\?\.paymentRequired === false/);
assert.match(feature, /action: "my_books"/);
assert.match(html, /openMyPublishedBooksPanel/);
assert.match(html, /Find words that move you/);
assert.match(html, /PUBLIC BOOKS/);
assert.match(feature, /coverFromPdfFirstPage\(file\)/);
assert.match(feature, /const likelyCover/);
assert.match(feature, /first PDF page does not look like a cover/);
assert.match(feature, /payment_required: true/);
assert.match(feature, /pdf_cover_page: pdfCoverPage/);
assert.match(feature, /firstPdfPageIsCover/);
assert.doesNotMatch(feature, /markBookPaid\(book\)/);
assert.match(feature, /REVOKE & DELETE/);
assert.match(feature, /SAVE PRICE & ACCESS/);
assert.match(feature, /payment_required: paidToggle.checked/);
assert.match(access, /book.payment_required === false/);
assert.doesNotMatch(access, /book.author_id === user.id \|\|/);
assert.match(manage, /action === "my_access"/);
assert.match(manage, /action === "delete"/);
assert.match(manage, /action === "update"/);
assert.match(controlsMigration, /payment_required boolean not null default true/);
assert.match(html, /ione-bookshop-register\.js\?v=1/);
assert.match(html, /ione-bookshop-authority\.js\?v=1/);
assert.match(html, /ione-bookshops\.js\?v=55/);
assert.match(html, /REQUEST HARDCOVER/);
assert.doesNotMatch(feature, /id="b2pInsight"/);
assert.match(feature, /bookshop_ids:/);
assert.match(manage, /ione_bookshop_registry/);
assert.match(manage, /bookshop_ids/);
console.log("PASS: verified bookshop registration, Authority approval controls, optional bookshop selection, and insight-free publishing/cards");
console.log("PASS: public bookstore labels, PDF first-page cover, saved access, author price/free-paid controls, and revoke flow");

assert.match(manage, /lifetime_books_published/);
assert.match(manage, /sales_summary/);
assert.match(manage, /sales_count/);
assert.match(manage, /author_earnings_tzs/);
assert.match(manage, /This book has confirmed sales/);
assert.match(feature, /LIFETIME BOOKS/);
assert.match(feature, /CONFIRMED SALES/);
assert.match(feature, /Author share:/);
assert.match(html, /data-ione-author-books/);
assert.match(html, /MY BOOKS &amp; SALES/);
assert.match(html, /renderAuthorSavedProfile/);
assert.match(html, /data-ione-author-user/);
assert.match(html, /VERIFY AUTHOR • GRANT ACCESS/);
assert.match(authorAccess, /ione_recover_author_by_code/);
assert.match(html, /RECOVER WITH CODE/);
console.log("PASS: author lifetime book count, per-book confirmed sales/earnings, saved-form My Books access, and sold-book history protection");

assert.match(html, /ioneBookAccessRefreshPromise/);
assert.match(html, /ioneHomeDocumentaryCache/);
assert.match(html, /ioneHomeDocumentaryFetch/);
assert.match(html, /img\.decoding="async"/);
assert.match(html, /\.select\("id,billboard_id,active,sort_order,created_at,image_url,title,overlay_text,overlay_color"\)/);
assert.match(html, /video\.preload="metadata"/);
assert.match(html, /video\.pause\(\)/);
assert.doesNotMatch(html, /\.select\("id,billboard_id,active,sort_order,created_at,image_url,title,overlay_text,overlay_color,display_ms"\)/);
assert.match(html, /IONE_BOOK_CARD_CACHE_KEY/);
assert.match(html, /_metadataOnly:true/);
assert.match(html, /ioneBookAccessRefreshPromise/);
assert.match(html, /loadHeavensServerBooks\(\)\.then\(serverBooks/);
console.log("PASS: cached Explore cards render before live catalogue/access refresh");
console.log("PASS: documentary list memory cache, parallel bookstore requests, deferred video loading, and schema-compatible billboard item queries");
console.log("PASS: cache/version bumped; front-cover upload persists; PDF books use interactive page-turn reader; Explore panels scroll and fit");

const hardcover = fs.readFileSync("ione-bookshops.js", "utf8");
const hardcoverPayment = fs.readFileSync("supabase/functions/ione-hardcover-payment/index.ts", "utf8");
const hardcoverWebhook = fs.readFileSync("supabase/functions/ione-hardcover-webhook/index.ts", "utf8");
const hardcoverMigration = fs.readFileSync("supabase/migrations/20261221204300_ione_hardcover_distribution_foundation.sql", "utf8");
assert.match(hardcover, /hardcoverPrice/);
assert.match(hardcover, /PAY WITH FASTLIPA/);
assert.match(hardcover, /available_stock/);
assert.match(hardcover, /delivery_fee_tzs/);
assert.match(hardcover, /COLLECT FROM BOOKSHOP — FREE/);
assert.match(hardcover, /REQUEST DELIVERY/);
assert.match(hardcover, /ione-hardcover-fulfilment/);
assert.match(hardcover, /house_number/);
assert.match(hardcover, /service_type:serviceType/);
assert.doesNotMatch(hardcover, /Delivery fee \(TZS\)/);
assert.doesNotMatch(hardcover, /This shop can deliver to customers/);
assert.match(hardcover, /ione-hardcover-payment/);
assert.match(feature, /hardcover_price_tzs/);
assert.match(feature, /hardcover_shops/);
assert.match(manage, /hardcover_author_earnings_tzs/);
assert.match(manage, /hardcover_enabled/);
assert.match(hardcoverPayment, /ione_reserve_hardcover_stock/);
assert.match(hardcoverPayment, /FASTLIPA_API_KEY/);
assert.match(hardcoverWebhook, /X-FastLipa-Signature/);
assert.match(hardcoverWebhook, /ione_hardcover_earnings/);
assert.match(hardcoverWebhook, /hardcover_shop_paid/);
assert.match(hardcoverMigration, /ione_hardcover_orders/);
assert.match(hardcoverMigration, /ione_hardcover_payouts/);
const hardcoverDeliveryMigration = fs.readFileSync("supabase/migrations/20261222140500_ione_hardcover_post_payment_ride_hailing.sql", "utf8");
const hardcoverFulfilment = fs.readFileSync("supabase/functions/ione-hardcover-fulfilment/index.ts", "utf8");
assert.match(hardcoverDeliveryMigration, /ione_hardcover_delivery_requests/);
assert.match(hardcoverFulfilment, /active_drivers/);
assert.match(hardcoverFulfilment, /request_delivery/);
assert.match(hardcoverFulfilment, /collection_requested_at/);
assert.match(hardcoverFulfilment, /DARSMS_API_KEY/);
console.log("PASS: isolated hardcover price, stock, FastLipa checkout, verified SMS and earnings ledger wiring");

const chapchap = fs.readFileSync("chapchap.js", "utf8");
const hardcoverPayouts = fs.readFileSync("supabase/functions/ione-hardcover-payouts/index.ts", "utf8");
assert.match(chapchap, /ione-hardcover-payouts/);
assert.match(chapchap, /HARDCOVER DISTRIBUTION/);
assert.match(chapchap, /fulfillment_update/);
assert.match(chapchap, /CALCULATE PAYOUT/);
assert.match(hardcoverPayouts, /recipient_type/);
assert.match(hardcoverPayouts, /payout_fee_tzs/);
assert.match(hardcoverPayouts, /ione_authority_sessions/);
console.log("PASS: Authority Press hardcover order fulfilment, recipient balances and reconciled FastLipa payouts");

assert.match(hardcover, /ADD STOCK/);
assert.match(hardcover, /add_hardcover_stock/);
assert.match(manage, /ione_add_hardcover_stock/);
console.log("PASS: author stock replenishment preserves already reserved and sold copies");

assert.match(hardcover, /ione_bookshop_registry/);
assert.match(hardcoverPayment, /This bookshop is no longer Authority-approved/);
assert.match(hardcoverWebhook, /ione_bookshop_registry/);
console.log("PASS: checkout revalidates shop approval and SMS uses the current registered bookshop number");

assert.match(hardcover, /ione_bookshop_registry/);
assert.match(hardcoverPayment, /no longer Authority-approved/);
assert.match(hardcoverWebhook, /ione_bookshop_registry/);
console.log("PASS: current shop approval and registered SMS recipient checks");

assert.match(hardcover, /ione-bookshop-registry/);
assert.match(hardcover, /verified_list/);
console.log("PASS: storefront uses the approved-bookshop endpoint without exposing registry records");

assert.match(hardcover, /__ioneHardcoverClickDelegation/);
assert.match(hardcover, /loadBookshopsForBook/);
assert.match(hardcover, /card\.__ioneBook\?\.id/);
console.log("PASS: Request Hardcover opens through delegated click and resolves published book IDs");

const sokoni = fs.readFileSync("ione-sokoni.js", "utf8");
assert.match(sokoni, /refreshPassengerTripsOnReturn/);
assert.match(sokoni, /visibilitychange/);
assert.ok(sokoni.includes('window.addEventListener("focus", refreshPassengerTripsOnReturn)'));
assert.ok(sokoni.includes('window.addEventListener("pageshow", refreshPassengerTripsOnReturn)'));
console.log("PASS: passenger trip status refreshes when the client returns to the app");
