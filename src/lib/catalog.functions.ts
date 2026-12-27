import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { productSchema, categorySchema, pageNumber } from "./catalog";

export const readCatalog = createServerFn({ method: "GET" })
  .inputValidator(
    z.object({
      q: z.string().max(120).optional(),
      kind: z.string().optional(),
      category: z.string().optional(),
      page: z.number().optional(),
      sort: z.string().optional(),
      id: z.string().uuid().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { createClient } = await import("@supabase/supabase-js");
    const db = createClient(
      process.env["SUPABASE_URL"]!,
      process.env["SUPABASE_PUBLISHABLE_KEY"]!,
      { auth: { persistSession: false } },
    );
    let query = db.from("products").select("*", { count: "exact" }).eq("status", "published");
    if (data.id) query = query.eq("id", data.id);
    if (data.q) query = query.ilike("name", `%${data.q.replace(/[%_\\]/g, "")}%`);
    if (["clothing", "objects", "mockups"].includes(data.kind ?? ""))
      query = query.eq("kind", data.kind);
    if (data.category && z.string().uuid().safeParse(data.category).success)
      query = query.eq("category_id", data.category);
    const page = pageNumber(data.page ?? 1);
    query =
      data.sort === "price-low"
        ? query.order("price_cents", { ascending: true })
        : data.sort === "price-high"
          ? query.order("price_cents", { ascending: false })
          : query.order("created_at", { ascending: false });
    const [products, categories] = await Promise.all([
      query.order("id").range((page - 1) * 24, page * 24 - 1),
      db.from("categories").select("*").order("name").order("id").limit(500),
    ]);
    if (products.error || categories.error)
      throw new Error("The collection could not be loaded. Please try again.");
    const { signProductImages } = await import("./catalog.server");
    return {
      products: await signProductImages(products.data ?? []),
      categories: categories.data as import("./catalog").Category[],
      count: products.count ?? 0,
    };
  });
export const readAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ page: z.number().optional() }))
  .handler(async ({ context, data }) => {
    const { assertAdmin, signProductImages } = await import("./catalog.server");
    await assertAdmin(context.supabase, context.userId);
    const page = pageNumber(data.page ?? 1);
    const [products, categories, published, drafts] = await Promise.all([
      context.supabase
        .from("products")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .range((page - 1) * 24, page * 24 - 1),
      context.supabase
        .from("categories")
        .select("*", { count: "exact" })
        .order("name")
        .order("id")
        .limit(500),
      context.supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      context.supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("status", "draft"),
    ]);
    if (products.error || categories.error || published.error || drafts.error)
      throw new Error("Your catalog could not be loaded. Please try again.");
    return {
      products: await signProductImages(products.data ?? []),
      categories: categories.data ?? [],
      count: products.count ?? 0,
      published: published.count ?? 0,
      drafts: drafts.count ?? 0,
      categoryCount: categories.count ?? 0,
    };
  });
export const saveProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(productSchema)
  .handler(async ({ context, data }) => {
    const { assertAdmin } = await import("./catalog.server");
    await assertAdmin(context.supabase, context.userId);
    const { id, ...values } = data;
    const result = id
      ? await context.supabase.from("products").update(values).eq("id", id).select("id").single()
      : await context.supabase.from("products").insert(values).select("id").single();
    if (result.error)
      throw new Error("The product could not be saved. Check your details and try again.");
    return result.data;
  });
export const saveCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(categorySchema)
  .handler(async ({ context, data }) => {
    const { assertAdmin } = await import("./catalog.server");
    await assertAdmin(context.supabase, context.userId);
    const { id, ...values } = data;
    const result = id
      ? await context.supabase.from("categories").update(values).eq("id", id).select("id").single()
      : await context.supabase.from("categories").insert(values).select("id").single();
    if (result.error) throw new Error("The category could not be saved. Please try again.");
    return result.data;
  });
export const deleteCatalogItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), table: z.enum(["products", "categories"]) }))
  .handler(async ({ context, data }) => {
    const { assertAdmin } = await import("./catalog.server");
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from(data.table).delete().eq("id", data.id);
    if (error) throw new Error("The item could not be deleted. Please try again.");
    return { ok: true };
  });
