import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}
const validId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "POST required" }, 405);
  try {
    const authorization = req.headers.get("Authorization") || "";
    if (!authorization) return json({ success: false, error: "Authentication required." }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return json({ success: false, error: "Server configuration is incomplete." }, 500);

    const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return json({ success: false, error: "Unauthorized." }, 401);
    const admin = createClient(url, serviceKey);
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "");

    if (action === "my_books") {
      const { data: books, error: booksError } = await admin.from("heavens_books")
        .select("id,title,category,price,currency,front_cover,pdf_path,payment_required,active,hardcover_enabled,hardcover_price_tzs,created_at")
        .eq("author_id", user.id).order("created_at", { ascending: false });
      if (booksError) return json({ success: false, error: "Could not load your published books." }, 500);

      const earnings: Array<{ order_id: string; book_id: string; sale_amount_tzs: number | string; author_share_tzs: number | string }> = [];
      for (let offset = 0; ; offset += 1000) {
        const { data: rows, error: earningsError } = await admin.from("ione_author_earnings")
          .select("order_id,book_id,sale_amount_tzs,author_share_tzs")
          .eq("author_id", user.id).order("earned_at", { ascending: true }).range(offset, offset + 999);
        if (earningsError) return json({ success: false, error: "Could not load your confirmed book sales history." }, 500);
        const page = rows || [];
        earnings.push(...page);
        if (page.length < 1000) break;
      }

      const [{ data: hardcoverOrders, error: hardcoverOrdersError }, { data: hardcoverEarnings, error: hardcoverEarningsError }] = await Promise.all([
        admin.from("ione_hardcover_orders").select("id,book_id,books_total_tzs,quantity,author_share_tzs,bookshop_share_tzs,platform_share_tzs,payment_status").eq("author_id", user.id).eq("payment_status", "paid"),
        admin.from("ione_hardcover_earnings").select("order_id,book_id,gross_share_tzs,status").eq("recipient_type", "author").eq("recipient_id", user.id)
      ]);
      if (hardcoverOrdersError || hardcoverEarningsError) return json({ success: false, error: "Could not load hardcover sales and earnings." }, 500);
      const hardcoverEarningsByBook = new Map<string, number>();
      (hardcoverEarnings || []).forEach((row: any) => hardcoverEarningsByBook.set(String(row.book_id), (hardcoverEarningsByBook.get(String(row.book_id)) || 0) + Number(row.gross_share_tzs || 0)));
      const hardcoverByBook = new Map<string, { copies: number; gross: number; author: number; bookshop: number; platform: number }>();
      (hardcoverOrders || []).forEach((row: any) => {
        const key = String(row.book_id), current = hardcoverByBook.get(key) || { copies: 0, gross: 0, author: 0, bookshop: 0, platform: 0 };
        current.copies += Number(row.quantity || 0); current.gross += Number(row.books_total_tzs || 0);
        current.author += Number(row.author_share_tzs || 0); current.bookshop += Number(row.bookshop_share_tzs || 0); current.platform += Number(row.platform_share_tzs || 0);
        hardcoverByBook.set(key, current);
      });
      const byBook = new Map<string, { sales_count: number; sales_gross_tzs: number; author_earnings_tzs: number }>();
      const totals = { sales_count: 0, sales_gross_tzs: 0, author_earnings_tzs: 0 };
      for (const earning of earnings) {
        const key = String(earning.book_id);
        const sale = Number(earning.sale_amount_tzs || 0);
        const authorShare = Number(earning.author_share_tzs || 0);
        if (!byBook.has(key)) byBook.set(key, { sales_count: 0, sales_gross_tzs: 0, author_earnings_tzs: 0 });
        const row = byBook.get(key)!;
        row.sales_count += 1;
        row.sales_gross_tzs += sale;
        row.author_earnings_tzs += authorShare;
        totals.sales_count += 1;
        totals.sales_gross_tzs += sale;
        totals.author_earnings_tzs += authorShare;
      }

      const { data: access, error: accessError } = await admin.from("ione_author_access")
        .select("package_number,books_used").eq("user_id", user.id).maybeSingle();
      if (accessError) return json({ success: false, error: "Could not load your lifetime publishing count." }, 500);
      const packageNumber = Math.max(0, Number(access?.package_number || 0));
      const booksUsed = Math.max(0, Number(access?.books_used || 0));
      const lifetimeByPackages = Math.max(0, packageNumber - 1) * 3 + booksUsed;
      const lifetimeBooksPublished = Math.max(lifetimeByPackages, (books || []).length);
      const enrichedBooks = (books || []).map((book: any) => ({
        ...book,
        sales_count: byBook.get(String(book.id))?.sales_count || 0,
        sales_gross_tzs: byBook.get(String(book.id))?.sales_gross_tzs || 0,
        author_earnings_tzs: byBook.get(String(book.id))?.author_earnings_tzs || 0,
        hardcover_sales_count: hardcoverByBook.get(String(book.id))?.copies || 0,
        hardcover_sales_gross_tzs: hardcoverByBook.get(String(book.id))?.gross || 0,
        hardcover_author_earnings_tzs: hardcoverEarningsByBook.get(String(book.id)) || 0,
        hardcover_author_share_tzs: hardcoverByBook.get(String(book.id))?.author || 0,
        hardcover_bookshop_share_tzs: hardcoverByBook.get(String(book.id))?.bookshop || 0,
        hardcover_platform_share_tzs: hardcoverByBook.get(String(book.id))?.platform || 0
      }));
      return json({ success: true, books: enrichedBooks, lifetime_books_published: lifetimeBooksPublished, sales_summary: totals });
    }

    if (action === "my_access") {
      const [{ data: access, error: accessError }, { data: orders, error: orderError }] = await Promise.all([
        admin.from("book_access").select("book_id").eq("customer_id", user.id),
        admin.from("book_orders").select("book_id").eq("customer_id", user.id).in("status", ["paid", "completed"])
      ]);
      if (accessError || orderError) return json({ success: false, error: "Could not restore your saved book access." }, 500);
      const ids = Array.from(new Set([...(access || []).map((x: any) => String(x.book_id)), ...(orders || []).map((x: any) => String(x.book_id))]));
      return json({ success: true, book_ids: ids });
    }

    if (action === "publish") {
      const title = String(body?.title || "").trim();
      const category = String(body?.category || "GENERAL").trim();
      const authorName = String(body?.author_name || "").trim();
      const pdfPath = String(body?.pdf_path || "").trim();
      const frontCover = String(body?.front_cover || "");
      const story = String(body?.book_story || "").trim();

      if (!title || title.length > 160) return json({ success: false, error: "Enter a book title of 160 characters or fewer." }, 400);
      if (!authorName || authorName.length > 160) return json({ success: false, error: "Enter the author's name (160 characters or fewer)." }, 400);
      if (story.length > 900) return json({ success: false, error: "The Book Story is too long." }, 400);
      const price = Number(body?.price);
      if (!Number.isInteger(price) || price <= 0 || price > 1000000000) return json({ success: false, error: "Enter a whole-number price above 0 TZS." }, 400);
      if (frontCover.length > 1200000 || !frontCover.startsWith("data:image/")) return json({ success: false, error: "The front cover could not be verified. Please upload the cover again." }, 400);
      if (!pdfPath.startsWith(user.id + "/") || !/^[0-9a-f-]+\.pdf$/i.test(pdfPath.slice(user.id.length + 1)) || pdfPath.length > 220) {
        return json({ success: false, error: "The uploaded PDF path is invalid for this author account." }, 400);
      }
      const rawShopIds = Array.isArray(body?.bookshop_ids) ? body.bookshop_ids.slice(0,50).map((x:unknown)=>String(x||"").trim()) : [];
      const shopIds = Array.from(new Set(rawShopIds.filter((x:string)=>validId(x))));
      if (rawShopIds.length !== shopIds.length) return json({ success:false,error:"One or more selected bookshops are invalid. Refresh the list and try again." },400);
      const hardcoverPrice = Number(body?.hardcover_price_tzs || 0);
      const hardcoverShops = body?.hardcover_shops && typeof body.hardcover_shops === "object" ? body.hardcover_shops : {};
      const hardcoverEnabled = Number.isSafeInteger(hardcoverPrice) && hardcoverPrice >= 100 && shopIds.length > 0;
      if (hardcoverPrice && (!Number.isSafeInteger(hardcoverPrice) || hardcoverPrice < 100 || hardcoverPrice > 5000000)) return json({success:false,error:"Enter a valid hardcover price between TZS 100 and TZS 5,000,000."},400);
      if (hardcoverEnabled) {
        for (const id of shopIds) {
          const config = hardcoverShops[id] || {};
          const stock = Number(config.stock_quantity || 0);
          const deliveryFee = Number(config.delivery_fee_tzs || 0);
          if (!Number.isInteger(stock) || stock < 0 || stock > 10000 || !Number.isSafeInteger(deliveryFee) || deliveryFee < 0 || deliveryFee > 1000000) return json({success:false,error:"Enter a valid stock count (0 if already registered) and delivery fee for every selected shop."},400);
        }
      }
      let selectedShops:any[] = [];
      if (shopIds.length) {
        const {data,error}=await admin.from("ione_bookshop_registry")
          .select("id,shop_name,phone_number,region,city,address,directions")
          .in("id",shopIds).eq("status","approved");
        if(error)return json({success:false,error:"Could not verify the selected bookshops."},500);
        selectedShops=data||[];
        if(selectedShops.length!==shopIds.length)return json({success:false,error:"A selected bookshop is no longer verified. Refresh the shop list and publish again."},409);
      }
      const attachBookshops=async(bookId:string)=>{
        if(!selectedShops.length){
          const {error}=await admin.from("ione_bookshops").update({is_active:false,updated_at:new Date().toISOString()}).eq("book_id",bookId);
          return error||null;
        }
        const {data:existingStockRows,error:stockLookupError}=await admin.from("ione_bookshops")
          .select("registry_id,stock_quantity,available_stock").eq("book_id",bookId).in("registry_id",shopIds);
        if(stockLookupError)return stockLookupError;
        const existingStock=new Map((existingStockRows||[]).map((row:any)=>[String(row.registry_id),row]));
        const rows=selectedShops.map(shop=>{
          const config=hardcoverShops[String(shop.id)]||{};
          const old=existingStock.get(String(shop.id));
          const hasStock=Number(old?.stock_quantity||0)>0;
          const initialStock=hardcoverEnabled?Number(config.stock_quantity||0):0;
          // Re-publishing a price must never restore copies already reserved or sold.
          const stock=hasStock?Number(old.stock_quantity):initialStock;
          const available=hasStock?Number(old.available_stock):initialStock;
          return {
            book_id:bookId,author_id:user.id,registry_id:shop.id,shop_name:shop.shop_name,
            phone_number:shop.phone_number,region:shop.region,city:shop.city,address:shop.address,
            directions:shop.directions||"",is_active:true,stock_quantity:stock,available_stock:available,
            accepts_delivery:hardcoverEnabled&&config.accepts_delivery===true,
            delivery_fee_tzs:hardcoverEnabled&&config.accepts_delivery===true?Number(config.delivery_fee_tzs||0):0,
            updated_by_author_at:new Date().toISOString()
          };
        });
        const {error}=await admin.from("ione_bookshops").upsert(rows,{onConflict:"book_id,registry_id"});
        if(error){console.error("Selected bookshop mapping failed:",error);return error;}
        const {error:hideError}=await admin.from("ione_bookshops").update({is_active:false,updated_at:new Date().toISOString()})
          .eq("book_id",bookId).not("registry_id","in","("+shopIds.join(",")+")");
        if(hideError)return hideError;
        return null;
      };

      const { data: existingBook, error: existingError } = await admin.from("heavens_books")
        .select("id,title,category,price,currency,front_cover,pdf_path,payment_required,pdf_cover_page,author_name,book_insight,book_insight_2,book_insight_3,book_story,created_at")
        .eq("author_id", user.id).eq("pdf_path", pdfPath).maybeSingle();
      if (existingError) return json({ success: false, error: "Could not check whether this book was already published." }, 500);
      if (existingBook) {
        const {error:hardcoverUpdateError}=await admin.from("heavens_books").update({
          hardcover_enabled:hardcoverEnabled,hardcover_price_tzs:hardcoverEnabled?hardcoverPrice:null,hardcover_updated_at:new Date().toISOString()
        }).eq("id",existingBook.id).eq("author_id",user.id);
        if(hardcoverUpdateError)return json({success:false,error:"The existing book was found, but its hardcover settings could not be updated."},500);
        const mappingError=await attachBookshops(String(existingBook.id));
        if(mappingError)return json({success:false,error:"This book was already published, but the selected bookshops could not be linked. Retry publishing with the same PDF to finish linking."},500);
        return json({ success: true, book: {...existingBook,hardcover_enabled:hardcoverEnabled,hardcover_price_tzs:hardcoverEnabled?hardcoverPrice:null}, already_published: true });
      }

      const fileName = pdfPath.slice(user.id.length + 1);
      const { data: storedFiles, error: storageError } = await admin.storage.from("paid-book-pdfs")
        .list(user.id, { search: fileName, limit: 100 });
      if (storageError) {
        console.error("Book publish storage verification failed:", storageError);
        return json({ success: false, error: "The uploaded PDF could not be verified in secure storage. Please retry publishing." }, 500);
      }
      if (!(storedFiles || []).some((file: any) => file.name === fileName)) {
        return json({ success: false, error: "The PDF upload has not finished in secure storage yet. Please wait for the upload to complete and retry." }, 409);
      }

      const { data: book, error: insertError } = await admin.from("heavens_books").insert({
        title, category, price, currency: "TZS", front_cover: frontCover, back_cover: null,
        contents: "", chapters: [], author_id: user.id, author_name: authorName,
        book_insight: "", book_insight_2: "", book_insight_3: "",
        book_story: story, active: true, payment_required: true, pdf_path: pdfPath,
        pdf_cover_page: body?.pdf_cover_page === true,
        hardcover_enabled:hardcoverEnabled,hardcover_price_tzs:hardcoverEnabled?hardcoverPrice:null,hardcover_updated_at:new Date().toISOString()
      }).select("id,title,category,price,currency,front_cover,pdf_path,payment_required,pdf_cover_page,author_name,book_insight,book_insight_2,book_insight_3,book_story,hardcover_enabled,hardcover_price_tzs,created_at").single();
      if (insertError) {
        console.error("Book publish database insert failed:", insertError);
        return json({ success: false, error: "The PDF is safely uploaded, but the book listing could not be saved. Please retry Publish Book; the upload will not need to start again." }, 500);
      }
      const mappingError=await attachBookshops(String(book.id));
      if(mappingError)return json({success:false,error:"The book was published, but selected bookshops could not be linked. Retry Publish Book to finish linking."},500);
      return json({ success: true, book, already_published: false });
    }

    const bookId = String(body?.book_id || "").trim();
    if (!validId(bookId)) return json({ success: false, error: "A valid book_id is required." }, 400);

    if (action === "add_hardcover_stock") {
      const shopId=String(body?.bookshop_id||"").trim(),quantity=Number(body?.quantity||0);
      if(!validId(shopId)||!Number.isInteger(quantity)||quantity<1||quantity>10000)return json({success:false,error:"Enter a valid number of additional hardcover copies."},400);
      const {data:shop,error:shopError}=await admin.from("ione_bookshops").select("id,author_id,book_id").eq("id",shopId).eq("book_id",bookId).eq("author_id",user.id).maybeSingle();
      if(shopError||!shop)return json({success:false,error:"This bookshop is not linked to your book."},404);
      const {data:added,error:stockError}=await admin.rpc("ione_add_hardcover_stock",{p_bookshop_id:shopId,p_author_id:user.id,p_quantity:quantity});
      if(stockError||added!==true)return json({success:false,error:"Could not add stock to this bookshop."},500);
      return json({success:true,added_quantity:quantity,message:quantity+" hardcover copy/copies added to this bookshop's stock."});
    }

    if (action === "update") {
      const patch: Record<string, unknown> = {};
      if (body.price !== undefined) {
        const price = Number(body.price);
        if (!Number.isInteger(price) || price < 0 || price > 1000000000) return json({ success: false, error: "Enter a whole-number price of 0 TZS or more." }, 400);
        patch.price = price;
      }
      if (body.payment_required !== undefined) {
        if (typeof body.payment_required !== "boolean") return json({ success: false, error: "Payment setting must be on or off." }, 400);
        patch.payment_required = body.payment_required;
      }
      if (body.front_cover !== undefined) {
        if (body.front_cover !== null && (typeof body.front_cover !== "string" || body.front_cover.length > 1200000)) return json({ success: false, error: "Cover image is too large." }, 400);
        patch.front_cover = body.front_cover;
      }
      if (body.hardcover_price_tzs !== undefined) {
        const hardcoverPrice=Number(body.hardcover_price_tzs);
        if (hardcoverPrice!==0&&(!Number.isSafeInteger(hardcoverPrice)||hardcoverPrice<100||hardcoverPrice>5000000)) return json({success:false,error:"Enter a hardcover price between TZS 100 and TZS 5,000,000, or 0 to disable hardcover sales."},400);
        patch.hardcover_enabled=hardcoverPrice>=100;
        patch.hardcover_price_tzs=hardcoverPrice>=100?hardcoverPrice:null;
        patch.hardcover_updated_at=new Date().toISOString();
      }
      if (!Object.keys(patch).length) return json({ success: false, error: "No book changes were supplied." }, 400);
      const { data: existingBook, error: existingError } = await admin.from("heavens_books")
        .select("price,payment_required,hardcover_enabled,hardcover_price_tzs").eq("id", bookId).eq("author_id", user.id).maybeSingle();
      if (existingError) return json({ success: false, error: "Could not verify the current book settings." }, 500);
      if (!existingBook) return json({ success: false, error: "This book is not owned by your current author account." }, 404);
      const finalPrice = patch.price === undefined ? Number(existingBook.price) : Number(patch.price);
      const finalPaymentRequired = patch.payment_required === undefined ? existingBook.payment_required !== false : patch.payment_required === true;
      if (finalPaymentRequired && finalPrice <= 0) return json({ success: false, error: "Set a price above 0 TZS before turning payment on." }, 400);
      const { data, error } = await admin.from("heavens_books").update(patch).eq("id", bookId).eq("author_id", user.id)
        .select("id,title,category,price,currency,front_cover,pdf_path,payment_required,active,hardcover_enabled,hardcover_price_tzs,created_at").maybeSingle();
      if (error) return json({ success: false, error: "Could not save the book settings." }, 500);
      if (!data) return json({ success: false, error: "This book is not owned by your current author account." }, 404);
      return json({ success: true, book: data });
    }

    if (action === "delete") {
      const { data: book, error: lookupError } = await admin.from("heavens_books")
        .select("id,pdf_path,author_id").eq("id", bookId).eq("author_id", user.id).maybeSingle();
      if (lookupError) return json({ success: false, error: "Could not verify book ownership." }, 500);
      if (!book) return json({ success: false, error: "This book is not owned by your current author account." }, 404);

      const { count: recordedSales, error: salesCheckError } = await admin.from("ione_author_earnings")
        .select("id", { count: "exact", head: true }).eq("book_id", bookId).eq("author_id", user.id);
      if (salesCheckError) return json({ success: false, error: "Could not verify this book's sales history. Nothing was deleted." }, 500);
      if (Number(recordedSales || 0) > 0) {
        return json({ success: false, error: "This book has confirmed sales. Its sales and payout history must be preserved, so it cannot be permanently deleted." }, 409);
      }

      const { error: deleteError } = await admin.from("heavens_books").delete().eq("id", bookId).eq("author_id", user.id);
      if (deleteError) return json({ success: false, error: "Could not delete the book record." }, 500);

      let storageWarning = "";
      if (book.pdf_path) {
        const { error: storageError } = await admin.storage.from("paid-book-pdfs").remove([book.pdf_path]);
        if (storageError) {
          storageWarning = " The listing and its payment/access records were deleted, but the private PDF file needs storage cleanup.";
          console.error("PDF storage cleanup failed after book deletion:", storageError);
        }
      }
      return json({ success: true, deleted: true, warning: storageWarning || undefined });
    }

    return json({ success: false, error: "Unknown action." }, 400);
  } catch (error) {
    console.error("book-library-manage error:", error);
    return json({ success: false, error: "Unexpected server error." }, 500);
  }
});
