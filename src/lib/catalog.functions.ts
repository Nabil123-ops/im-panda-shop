import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { productSchema, categorySchema, pageNumber } from "./catalog";

export const readCatalog = createServerFn({ method: "GET" })
  .validator(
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
    const { currentStore, signProductImages } = await import("./catalog.server");
    const store = currentStore();
    if (store) return (await import("./edge.server")).list(store, data);
    if (import.meta.env.DEV && !process.env["SUPABASE_URL"])
      return { products: [], categories: [], count: 0 };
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

    return {
      products: await signProductImages(products.data ?? []),
      categories: categories.data as import("./catalog").Category[],
      count: products.count ?? 0,
    };
  });
export const readAdmin = createServerFn({ method: "GET" })
  .validator(z.object({ page: z.number().optional() }))
  .handler(async ({ data }) => {
    const { ownerStorage, signProductImages } = await import("./catalog.server");
    const context = await ownerStorage();
    if (context.edge) return (await import("./edge.server")).dashboard(context.edge, data);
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
  .validator(productSchema)
  .handler(async ({ data }) => {
    const { ownerStorage } = await import("./catalog.server");
    const context = await ownerStorage();
    if (context.edge) return (await import("./edge.server")).putProduct(context.edge, data);
    const { id, ...values } = data;
    const result = id
      ? await context.supabase.from("products").update(values).eq("id", id).select("id").single()
      : await context.supabase.from("products").insert(values).select("id").single();
    if (result.error)
      throw new Error("The product could not be saved. Check your details and try again.");
    return result.data;
  });
export const saveCategory = createServerFn({ method: "POST" })
  .validator(categorySchema)
  .handler(async ({ data }) => {
    const { ownerStorage } = await import("./catalog.server");
    const context = await ownerStorage();
    if (context.edge) return (await import("./edge.server")).putCategory(context.edge, data);
    const { id, ...values } = data;
    const result = id
      ? await context.supabase.from("categories").update(values).eq("id", id).select("id").single()
      : await context.supabase.from("categories").insert(values).select("id").single();
    if (result.error) throw new Error("The category could not be saved. Please try again.");
    return result.data;
  });
export const deleteCatalogItem = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().uuid(), table: z.enum(["products", "categories"]) }))
  .handler(async ({ data }) => {
    const { ownerStorage } = await import("./catalog.server");
    const context = await ownerStorage();
    if (context.edge) return (await import("./edge.server")).remove(context.edge, data);
    const { error } = await context.supabase.from(data.table).delete().eq("id", data.id);
    if (error) throw new Error("The item could not be deleted. Please try again.");
    return { ok: true };
  });

export const uploadImage = createServerFn({ method: "POST" })
  .validator((form: FormData) => {
    if (!(form instanceof FormData)) throw new Error("An image is required.");
    return form;
  })
  .handler(async ({ data }) => {
    const { ownerStorage } = await import("./catalog.server");
    const storage = await ownerStorage();
    const file = data.get("image");
    if (!(file instanceof File)) throw new Error("Choose an image.");
    const { readImage } = await import("./edge.server");
    const { path, bytes, preview } = await readImage(file);
    if (storage.edge) {
      if (!storage.edge.IMAGES) throw new Error("Image uploads require the private R2 bucket.");
      const original = data.get("original");
      if (!(original instanceof File))
        throw new Error("Refresh the editor and upload the photo again.");
      const originalFile = await readImage(original);
      const sourceKey = "originals/" + path.split(".")[0] + "." + originalFile.path.split(".")[1];
      await storage.edge.IMAGES.put(sourceKey, originalFile.bytes, {
        httpMetadata: { contentType: original.type },
      });
      await storage.edge.IMAGES.put(path, bytes, { httpMetadata: { contentType: file.type } });
      return { path, preview };
    }
    const bucket = storage.supabase.storage.from("product-images");
    const result = await bucket.upload(path, bytes, { contentType: file.type, upsert: false });
    if (result.error) throw new Error("Image upload failed.");
    const signed = await bucket.createSignedUrl(path, 3600);
    if (!signed.data) throw new Error("Preview unavailable.");
    return { path, preview: signed.data.signedUrl };
  });

export const readOrderNumber = createServerFn({ method: "GET" }).handler(async () => {
  const { currentStore } = await import("./catalog.server");
  const store = currentStore();
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader("Cache-Control", "no-store");
  if (!store) return "";
  return (await import("./checkout.server")).orderNumber(store);
});
export const saveOrderNumber = createServerFn({ method: "POST" })
  .validator(z.object({ phone: z.string().max(35) }))
  .handler(async ({ data }) => {
    const { ownerStorage } = await import("./catalog.server");
    const { edge } = await ownerStorage();
    if (!edge) throw new Error("The shop database is unavailable.");
    return (await import("./checkout.server")).setOrderNumber(edge, data.phone);
  });
