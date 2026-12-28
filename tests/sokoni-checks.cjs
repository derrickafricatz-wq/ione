const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const html = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw.js", "utf8");
const version = JSON.parse(fs.readFileSync("version.json", "utf8"));
const moduleSource = fs.readFileSync("ione-sokoni.js", "utf8");
const expertSource = fs.readFileSync("ione-expert.js", "utf8");
const registerSource = fs.readFileSync("ione-register.js", "utf8");
const expertEdge = fs.readFileSync("supabase/functions/ione-expert/index.ts", "utf8");
const edge = fs.readFileSync("supabase/functions/ione-sokoni/index.ts", "utf8");
const migration = fs.readFileSync("supabase/migrations/20261017080000_ione_sokoni_vendor_access.sql", "utf8");
const sokoniMarketMigration = fs.readFileSync("supabase/migrations/20261228094225_ione_sokoni_market_details_and_clothing_category.sql", "utf8");
const profileMigration = fs.readFileSync("supabase/migrations/20261019090000_ione_sokoni_profiles_and_order_items.sql", "utf8");
const riderMigration = fs.readFileSync("supabase/migrations/20261017110000_ione_sokoni_rider_verification.sql", "utf8");
const bajajiMigration = fs.readFileSync("supabase/migrations/20261109093000_ione_sokoni_bajaji_driver_type.sql", "utf8");
const expertMigration = fs.readFileSync("supabase/migrations/20261017140000_ione_expert_passenger_rides_profiles.sql", "utf8");

new vm.Script(moduleSource, { filename: "ione-sokoni.js" });
new vm.Script(expertSource, { filename: "ione-expert.js" });
new vm.Script(registerSource, { filename: "ione-register.js" });
console.log("PASS: Sokoni and I|ONE Expert frontend modules parse");

const inlineScripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map((match) => match[1])
  .filter((source) => source.trim() && !/^\s*(?:import|export)\b/m.test(source));
for (let i = 0; i < inlineScripts.length; i++) {
  new vm.Script(inlineScripts[i], { filename: "index.html inline script " + (i + 1) });
}
console.log("PASS: existing inline scripts parse");

for (const id of ["openAfrilink", "openTranscript", "openHealth", "openAuthority", "openIoneGift", "openIoneSupport", "openSokoni", "openIoneExpert", "openBusBooking"]) {
  assert.ok(html.includes('id="' + id + '"'), "Missing home service tile: " + id);
}
assert.match(html, /ione-expert\.js\?v=10/);
assert.match(html, /ione-register\.js\?v=6/);
assert.match(html, /id="ioneRegisterBtn"/);
for (const key of ["expert","sokoni-vendor","sokoni-rider","mama-food","transport","bookshops","printers"]) assert.match(registerSource, new RegExp('data-register="' + key + '"'));
assert.doesNotMatch(registerSource, /data-register="mini-market"/);
assert.match(registerSource, /Sokoni • Bidhaa zote/);
assert.match(sw, /ione-register\.js/);
assert.match(moduleSource, /id="isVendorRegistration" style="display:none"/);
assert.match(moduleSource, /id="isRiderRegistration" style="display:none"/);
assert.match(moduleSource, /openRegistration\(kind\)/);
assert.match(moduleSource, /isAuthorityRenewals/);
assert.match(moduleSource, /THIBITISHA MALIPO YA MKONO • ONGEZA SIKU 30/);
assert.match(moduleSource, /Tuma ombi la kuongeza muda/);
assert.match(moduleSource, /is-register-vendor/);
assert.match(moduleSource, /is-register-rider/);
assert.match(moduleSource, /registrationStyle\.textContent/);
assert.match(moduleSource, /is-register-vendor #isVendorRegistration/);
assert.match(moduleSource, /is-register-rider #isRiderRegistration/);
assert.doesNotMatch(moduleSource, /is-registration-only #isVendorRegistration/);
assert.match(expertSource, /openRegistration/);
assert.match(expertSource, /iex-registration-only/);
assert.match(expertSource, /Ask the community, explore answers and read official advice/);
assert.match(html, /i1 TRANSPORT/);
assert.match(html, /TAXI • SPECIAL HIRE • SHUTTLE • BUS • BAJAJI/);
assert.match(html, /ione-sokoni\.js\?v=34/);
assert.match(html, /sw\.js\?v=198/);
assert.match(html, /"ione-manual-subscriptions", "ione-sokoni", "ione-expert"/);
console.log("PASS: Sokoni is additive; existing service buttons remain present");

for (const table of ["ione_sokoni_vendors", "ione_sokoni_payment_requests", "ione_sokoni_products", "ione_sokoni_orders"]) {
  assert.match(migration, new RegExp("alter table public\\." + table + " enable row level security", "i"));
  assert.match(migration, new RegExp("revoke all on public\\." + table + " from anon, authenticated", "i"));
}
assert.match(migration, /amount_tzs integer not null default 1000 check \(amount_tzs = 1000\)/);
assert.match(migration, /period_days integer not null default 30 check \(period_days = 30\)/);
assert.match(migration, /values \('ione-sokoni-products', 'ione-sokoni-products', false/);
assert.match(migration, /file_size_limit = 5242880/);
console.log("PASS: separate RLS-protected Sokoni records, fixed monthly fee and private product-photo bucket");
for (const column of ["identity_document_type", "identity_document_path", "motorcycle_plate", "rider_group_name", "chairman_phone"]) {
  assert.match(riderMigration, new RegExp("add column if not exists " + column));
}
assert.match(riderMigration, /ione-sokoni-rider-documents/);
assert.match(riderMigration, /create policy "Sokoni riders upload own verification documents"/);
assert.match(bajajiMigration, /ione_sokoni_rider_applications/);
assert.match(bajajiMigration, /ione_sokoni_riders/);
assert.match(bajajiMigration, /vehicle_type in \('boda','bajaji'\)/);
assert.match(moduleSource, /id="isRiderVehicleType"/);
assert.match(moduleSource, /🛺/);
assert.match(edge, /vehicle_type: vehicleType/);
assert.match(edge, /rider.vehicle_type === "bajaji"/);
console.log("PASS: private rider identity upload and verification fields");

for (const action of ["submit", "my_status", "public_vendors", "public_products", "my_products", "save_product", "save_vendor_profile", "save_vendor_presence", "delete_product", "place_order", "place_order_batch", "my_orders", "update_order_status", "save_pickup_location", "rider_apply", "rider_update_profile", "rider_status", "rider_availability", "rider_heartbeat", "public_riders", "request_delivery", "rider_open_deliveries", "accept_delivery", "set_delivery_fee", "counter_delivery_fee", "confirm_delivery_fee", "accept_delivery_route", "update_delivery_status", "update_rider_location", "my_deliveries", "complete_delivery", "passenger_trip_request", "passenger_trip_list", "passenger_trip_accept", "passenger_trip_offer_fare", "passenger_trip_agree_fare", "passenger_trip_status", "authority_dashboard", "approve", "reject", "approve_rider", "reject_rider"]) {
  assert.ok(new RegExp('action\\s*===\\s*"' + action + '"').test(edge), "Missing Edge Function action: " + action);
}
assert.match(profileMigration, /add column if not exists profile_photo_path/);
assert.match(profileMigration, /add column if not exists is_at_market/);
assert.match(profileMigration, /create table if not exists public\.ione_sokoni_order_items/);
assert.match(moduleSource, /is-product-track/);
assert.doesNotMatch(moduleSource, /is-market-products/);
assert.doesNotMatch(moduleSource, /is-market-department/);
assert.doesNotMatch(moduleSource, /is-shop-intro/);
assert.match(moduleSource, /isDepartmentFilters/);
assert.match(moduleSource, /isProductSearch/);
assert.match(moduleSource, /Nunua sehemu moja/);
assert.doesNotMatch(moduleSource, /class="is-sections"/);
assert.match(moduleSource, /<div hidden><button type="button" id="isRefreshVendors"/);
assert.match(moduleSource, /\.is-vendor-market\{position:relative;width:100%;max-width:100%;min-width:0;box-sizing:border-box;overflow:hidden/);
assert.match(moduleSource, /place_order_batch/);
assert.match(moduleSource, /GPS ni hiari/);
// Seller pickup is saved as a market address; GPS remains optional and buyer drop-off GPS is retained.
assert.match(moduleSource, /dropoff_lat: wantsDelivery && buyerDropoff \? buyerDropoff\.latitude : null/);
assert.match(edge, /GPS coordinates are optional, but if supplied they must be valid/);
assert.match(edge, /if\(order\.wants_delivery===true&&order\.delivery_address\)/);
assert.match(edge, /!vendor\.pickup_location/);
assert.match(moduleSource, /GPS haikutumika kwa safari hii/);
assert.match(edge, /save_vendor_profile/);
assert.match(edge, /save_vendor_presence/);
assert.match(edge, /validAuthoritySession\(admin, rawSession\)/);
assert.match(edge, /action === "set_rider_access"/);
assert.match(edge, /riders: ridersResult\.data \|\| \[\]/);
assert.match(edge, /verifiedRiderCount, ridersResult\] = await Promise\.all/);
assert.match(edge, /myPassengerResult/);
assert.match(edge, /proposed_fare_tzs,fare_proposed_by,fare_agreed/);
assert.match(moduleSource, /Safari ya abiria inayoendelea/);
assert.match(moduleSource, /Kubali nauli ya abiria/);
assert.match(moduleSource, /Niko tayari kumchukua abiria/);
assert.match(moduleSource, /is-boda-section/);
assert.match(moduleSource, /rider_ready: "Dereva yuko tayari kumchukua"/);
assert.match(edge, /next === "rider_ready"/);
assert.match(edge, /"rider_ready", "picked_up"/);
assert.match(moduleSource, /Replace the visible board only after a successful refresh/);
assert.match(edge, /access_payment_confirmed/);
assert.match(moduleSource, /id="isRiderDashboard"/);
assert.match(moduleSource, /Tarehe ya kuanza ruhusa/);
assert.match(moduleSource, /Tarehe ya mwisho ya ruhusa/);
assert.equal((moduleSource.match(/id="isRiderDashboard"/g) || []).length, 1);

assert.match(edge, /admin\.auth\.getUser\(token\)/);
assert.match(edge, /eq\("stock_quantity", product\.stock_quantity\)/);
assert.match(edge, /createSignedUrl\(r\.photo_path, 3600\)/);
assert.match(edge, /totalRevenueTzs/);
assert.match(edge, /manual_payment_confirmed/);
assert.match(edge, /previous_paid_until/);
assert.match(edge, /This renewal no longer matches the seller account/);
assert.match(edge, /identity_document_path/);
assert.match(edge, /profile_path/);
assert.match(moduleSource, /isRiderProfileFile/);
assert.match(moduleSource, /id="isRiderProfileFile"/);
assert.match(edge, /profile_path: application\.profile_path \|\| null/);
assert.match(moduleSource, /Piga simu kwa Mama Sokoni/);
assert.match(moduleSource, /nominatim\.openstreetmap\.org\/reverse/);
assert.match(moduleSource, /passenger_trip_offer_fare/);
assert.match(moduleSource, /Anza Safari/);
assert.match(moduleSource, /Kazi Imekamilika/);
assert.doesNotMatch(moduleSource, /Omba Boda Yangu/);
assert.doesNotMatch(moduleSource, /Ada ya safari kwa TZS/);
assert.match(moduleSource, /Safari imekamilika/);
assert.match(edge, /createSignedUrl\(application\.identity_document_path, 600\)/);
assert.match(moduleSource, /openRiderIdentityPreview/);
assert.match(moduleSource, /ANGALIA KITAMBULISHO HAPA/);
assert.doesNotMatch(moduleSource, /doc\.target = "_blank"/);
assert.match(edge, /riderApplications,/);
assert.match(moduleSource, /isRiderIdentityFile/);
assert.match(moduleSource, /motorcycle_plate/);
assert.match(moduleSource, /smart-grid #openSokoni\{order:1\}/);
assert.match(edge, /\.eq\("available", true\)\.select\("id"\)\.maybeSingle\(\)/);
assert.match(edge, /counter_delivery_fee/);
assert.match(edge, /deliveryCreated/);
assert.match(edge, /rider_heartbeat/);
assert.match(edge, /Trip is no longer active; live location sharing has stopped/);
assert.match(html, /IONE_AUTHORITY_BODY_FUNCTIONS = new Set\([\s\S]*?"ione-sokoni"/);
assert.match(html, /IONE_AUTHORITY_HEADER_FUNCTIONS = new Set\([\s\S]*?"ione-sokoni"/);
assert.match(sw, /const CACHE_NAME = "ione-app-v\d+";/);
assert.match(sw, /\.\/ione-sokoni\.js/);
assert.match(version.version, /^\d+\.\d+\.\d+$/);
assert.ok(version.message && typeof version.message === "string", "PWA version metadata must include a release message");
for (const action of ["my_status", "apply", "list_feed", "ask", "reply", "authority_dashboard", "approve_expert", "reject_expert", "authority_reply", "publish_advice", "delete_advice"]) {
  assert.ok(expertEdge.includes('action === "' + action + '"') || expertEdge.includes('"' + action + '"'), "Missing I|ONE Expert action: " + action);
}
assert.match(expertEdge, /authorityValid\(admin/);
assert.match(expertEdge, /Only Authority-approved experts can answer/);
assert.match(expertMigration, /ione_sokoni_passenger_trips/);
assert.match(expertMigration, /ione_expert_questions/);
assert.match(expertMigration, /ione_expert_replies/);
assert.match(expertMigration, /ione-expert-credentials/);
assert.match(expertSource, /openIoneExpert/);
assert.match(moduleSource, /is-trip-actions/);
assert.match(moduleSource, /isProductRows/);
assert.match(moduleSource, /id="isVendorCentralCatalogue"/);
assert.match(moduleSource, /catalogue_apply/);
assert.match(moduleSource, /APPLY • HIFADHI BIDHAA ZANGU/);
assert.match(moduleSource, /id="isCatalogueItemForm"/);
assert.match(moduleSource, /Picha rasmi ya bidhaa/);
assert.match(moduleSource, /id="isMarketName"/);
assert.match(moduleSource, /id="isMarketRegion"/);
assert.doesNotMatch(moduleSource, /id="isPickupGps"/);
assert.match(moduleSource, /quantity.addEventListener\("input"/);
assert.match(moduleSource, /updateSokoniCartTotal/);
assert.match(moduleSource, /Mavazi na Viatu/);
assert.match(sokoniMarketMigration, /add column if not exists market_name text/i);
assert.match(sokoniMarketMigration, /add column if not exists region text/i);
assert.match(sokoniMarketMigration, /Mavazi na Viatu/);
assert.match(edge, /catalogue_vendor/);
assert.match(edge, /ione_sokoni_apply_catalogue/);
assert.match(edge, /async function recordGiftEntryAndNotify/);
assert.match(edge, /ione_record_gift_entry/);
assert.match(edge, /delivery_rider_accepted_buyer/);
assert.match(edge, /delivery_rider_accepted_seller/);
assert.match(edge, /market_name: marketName/);
assert.match(edge, /New Sokoni products must be selected from the Authority Press central catalogue/);
assert.match(moduleSource, /Hifadhi bidhaa zote/);
assert.doesNotMatch(moduleSource, /Jumla ya bidhaa: TZS/);
assert.doesNotMatch(edge, /unit_name,total_tzs,buyer_name,buyer_phone/);
assert.match(moduleSource, /filter\(\(trip\) => trip\.is_passenger\)/);
assert.match(moduleSource, /registration\.showNotification/);
assert.match(edge, /delivered_subscriptions: notifiedRiders/);
assert.match(edge, /Passenger trip push dispatch/);
assert.match(edge, /Keep accepted passenger negotiation in the central board/);
assert.match(expertSource, /ioneExpertAuthorityApplications/);
console.log("PASS: passenger ride requests, fare negotiation, expert moderation, official advice and updated PWA versioning");

assert.match(moduleSource, /textContent = "Piga Abiria"/);
assert.match(moduleSource, /trip\.status === "picked_up"[\s\S]*?textContent = "Imekamilika"/);
console.log("PASS: passenger rider call and trip-completion controls are present");

// Mama Chakula is isolated from the existing Mama Sokoni seller/order tables.
const mamaFood = fs.readFileSync("ione-mama-chakula.js", "utf8");
const mamaFoodEdge = fs.readFileSync("supabase/functions/ione-mama-chakula/index.ts", "utf8");
const mamaFoodMigration = fs.readFileSync("supabase/migrations/20261110090000_mama_chakula.sql", "utf8");
const mamaFoodDeliveryMigration = fs.readFileSync("supabase/migrations/20261112120401_ione_mama_chakula_delivery.sql", "utf8");
new vm.Script(mamaFood, { filename: "ione-mama-chakula.js" });
assert.match(html, /ione-mama-chakula\.js\?v=5/);
assert.match(html, /ione-sokoni\.js\?v=33/);
assert.match(moduleSource, /document\.addEventListener\("click", \(event\) =>/);
assert.match(moduleSource, /Authority Press is injected only after its unlock flow builds the panel/);
assert.match(moduleSource, /new MutationObserver\(ensureAuthorityDashboard\)/);
assert.match(moduleSource, /window\.__ioneSokoniAuthorityInitialLoad/);
assert.match(moduleSource, /event\.target\.closest\("#openSokoni, #openRideHailing"\)/);
assert.match(sw, /ione-mama-chakula\.js/);
assert.match(mamaFood, /Mama Chakula/);
assert.match(mamaFood, /mfCheckout/);
assert.match(mamaFood, /mfMenuTrack|mf-menu-track/);
assert.match(mamaFoodEdge, /action === "place_order"/);
assert.match(mamaFoodEdge, /action === "authority_dashboard"/);
assert.match(mamaFoodEdge, /action === "approve"/);
assert.match(mamaFoodEdge, /action === "update_order_status"/);
assert.match(mamaFood, /Mpigie mteja/);
assert.match(mamaFoodEdge, /sendMamaSms/);
assert.match(mamaFoodEdge, /sendMamaPush/);
assert.match(mamaFoodEdge, /mama_food_order_new_seller/);
assert.match(mamaFoodEdge, /"mama_food_order_" \+ next/);
assert.match(mamaFoodEdge, /reserve_ione_sokoni_sms_credit/);
assert.match(moduleSource, /id="isDepartmentFilters"/);
assert.match(moduleSource, /id="isProductCatalog"/);
assert.match(moduleSource, /Mavazi na Viatu/);
assert.doesNotMatch(moduleSource, /id="isSmallSupplierCategory"/);
assert.doesNotMatch(moduleSource, /<b>Mini Market<\/b>/);
assert.match(moduleSource, /id="isCatalogueItemPhoto"/);

assert.match(mamaFoodMigration, /amount_tzs integer not null default 1000 check \(amount_tzs = 1000\)/);
assert.match(mamaFoodMigration, /period_days integer not null default 30 check \(period_days = 30\)/);
assert.match(mamaFoodMigration, /enable row level security/);
assert.match(mamaFoodMigration, /values.*ione-mama-chakula-menu.*false/);
assert.match(mamaFoodEdge, /action === "request_delivery"/);
assert.match(mamaFoodEdge, /ione_mama_chakula_deliveries/);
assert.match(mamaFood, /Omba dereva wa Boda \/ Bajaji/);
assert.match(mamaFood, /Mpigie dereva/);
assert.match(edge, /action === "mama_food_open_deliveries"/);
assert.match(edge, /action === "accept_mama_food_delivery"/);
assert.match(edge, /action === "mama_food_my_deliveries"/);
assert.match(edge, /action === "update_mama_food_delivery_status"/);
assert.match(edge, /action === "complete_mama_food_delivery"/);
assert.match(moduleSource, /mama_food_open_deliveries/);
assert.match(moduleSource, /Mpigie Mama Chakula/);
assert.match(moduleSource, /Mpigie mteja/);
assert.match(mamaFoodDeliveryMigration, /create table if not exists public\.ione_mama_chakula_deliveries/);
assert.match(mamaFoodDeliveryMigration, /enable row level security/);
assert.match(mamaFoodDeliveryMigration, /revoke all on public\.ione_mama_chakula_deliveries from anon, authenticated/);
assert.match(mamaFoodDeliveryMigration, /ione_mama_chakula_one_active_delivery_per_rider/);

console.log("PASS: isolated Mama Chakula registration, menu, order workflow and Authority approval");
