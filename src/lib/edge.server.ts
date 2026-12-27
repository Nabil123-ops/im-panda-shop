import type { z } from "zod";
import {
  pageNumber,
  type Category,
  type Product,
  type productSchema,
  type categorySchema,
} from "./catalog";

// Only the binding methods used by this app. Keep the Node development build portable.
type Value = string | number | null;
interface Statement {
  bind(...values: Value[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
export interface EdgeStore {
  DB: { prepare(sql: string): Statement };
  IMAGES: {
    head(key: string): Promise<unknown>;
    put(
      key: string,
      bytes: ArrayBuffer,
      options: { httpMetadata: { contentType: string } },
    ): Promise<unknown>;
    get(key: string): Promise<{ body: ReadableStream } | null>;
  };
}
type Bindings = Partial<EdgeStore> & { STORE_BACKEND?: string };

// Nitro's cloudflare-module entry attaches bindings to the request and sets __env__.
export function edgeStore(request: Request): EdgeStore | null {
  const env =
    (request as Request & { runtime?: { cloudflare?: { env?: Bindings } } }).runtime?.cloudflare
      ?.env ?? (globalThis as typeof globalThis & { __env__?: Bindings }).__env__;
  const backend = env?.STORE_BACKEND ?? process.env["STORE_BACKEND"];
  if (!backend || backend === "supabase") return null;
  if (backend !== "d1" || !env?.DB || !env.IMAGES)
    throw new Error("Invalid store configuration. Check STORE_BACKEND, DB and IMAGES.");
  return { DB: env.DB, IMAGES: env.IMAGES };
}
export async function isOwner(store: EdgeStore, request: Request) {
  if (!request.headers.get("cookie")) return false;
  const { lovable } = await import("@/integrations/lovable.server");
  const session = await lovable.auth.getSession({ request });
  return (
    !!session &&
    !!(await store.DB.prepare("SELECT 1 FROM user_roles WHERE user_id=? AND role='admin'")
      .bind(session.user.id)
      .first())
  );
}

type Filters = {
  id?: string | undefined;
  q?: string | undefined;
  kind?: string | undefined;
  category?: string | undefined;
  sort?: string | undefined;
  page?: number | undefined;
};
const imagePath = (key: string) => (key ? "/api/images/" + encodeURIComponent(key) : "");
export async function list(store: EdgeStore, filters: Filters, admin = false) {
  const { DB } = store;
  const clauses = admin ? ["1=1"] : ["status='published'"];
  const values: Value[] = [];
  const filter = (clause: string, value: string) => {
    clauses.push(clause);
    values.push(value);
  };
  if (filters.id) filter("id=?", filters.id);
  if (filters.kind) filter("kind=?", filters.kind);
  if (filters.category) filter("category_id=?", filters.category);
  if (filters.q) filter("instr(lower(name),lower(?))>0", filters.q);
  const order =
    filters.sort === "price-low"
      ? "price_cents ASC"
      : filters.sort === "price-high"
        ? "price_cents DESC"
        : "created_at DESC";
  const where = clauses.join(" AND ");
  const count = DB.prepare("SELECT count(*) AS count FROM products WHERE " + where);
  const [rows, categories, total] = await Promise.all([
    DB.prepare(
      "SELECT * FROM products WHERE " + where + " ORDER BY " + order + ",id LIMIT 24 OFFSET ?",
    )
      .bind(...values, (pageNumber(filters.page ?? 1) - 1) * 24)
      .all<Product>(),
    DB.prepare(
      "SELECT * FROM categories ORDER BY name COLLATE NOCASE,id LIMIT 500",
    ).all<Category>(),
    (values.length ? count.bind(...values) : count).first<{ count: number }>(),
  ]);
  return {
    products: rows.results.map((p) => ({
      ...p,
      featured: Boolean(p.featured),
      image_src: imagePath(p.image_url),
    })),
    categories: categories.results,
    count: total?.count ?? 0,
  };
}
export async function dashboard(store: EdgeStore, filters: Filters) {
  const [result, published, categories] = await Promise.all([
    list(store, filters, true),
    store.DB.prepare("SELECT count(*) AS n FROM products WHERE status='published'").first<{
      n: number;
    }>(),
    store.DB.prepare("SELECT count(*) AS n FROM categories").first<{ n: number }>(),
  ]);
  return {
    ...result,
    published: published!.n,
    drafts: result.count - published!.n,
    categoryCount: categories!.n,
  };
}

type Table = "products" | "categories";
async function write(
  store: EdgeStore,
  table: Table,
  id: string | undefined,
  fields: Record<string, Value>,
) {
  const keys = Object.keys(fields);
  const key = id ?? crypto.randomUUID();
  const sql = id
    ? "UPDATE " + table + " SET " + keys.map((k) => k + "=?").join(",") + " WHERE id=?"
    : "INSERT INTO " +
      table +
      " (" +
      keys.join(",") +
      ",id) VALUES (" +
      keys.map(() => "?").join(",") +
      ",?)";
  const result = await store.DB.prepare(sql)
    .bind(...Object.values(fields), key)
    .run();
  if (!result.meta.changes) throw new Error("This item no longer exists.");
  return { id: key };
}
export async function putProduct(store: EdgeStore, p: z.infer<typeof productSchema>) {
  if (p.image_url && !(await store.IMAGES.head(p.image_url)))
    throw new Error("Upload the image before saving this product.");
  return write(store, "products", p.id, {
    name: p.name,
    description: p.description,
    kind: p.kind,
    category_id: p.category_id,
    price_cents: p.price_cents,
    checkout_url: p.checkout_url,
    image_url: p.image_url,
    status: p.status,
    featured: Number(p.featured),
  });
}
export function putCategory(store: EdgeStore, c: z.infer<typeof categorySchema>) {
  return write(store, "categories", c.id, { name: c.name, description: c.description });
}
export async function remove(store: EdgeStore, { table, id }: { table: Table; id: string }) {
  // Images may still be referenced by another product. Keep the object private.
  await store.DB.prepare("DELETE FROM " + table + " WHERE id=?")
    .bind(id)
    .run();
  return { ok: true };
}
export async function imageResponse(request: Request, store: EdgeStore | null) {
  const missing = () =>
    new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  const key = new URL(request.url).pathname.slice("/api/images/".length);
  if (
    !store ||
    !["GET", "HEAD"].includes(request.method) ||
    !/^([a-f0-9-]+)\.(jpe?g|png|webp)$/.test(key)
  )
    return missing();
  const visible = await store.DB.prepare(
    "SELECT 1 FROM products WHERE status='published' AND image_url=? LIMIT 1",
  )
    .bind(key)
    .first();
  if (!visible && !(await isOwner(store, request))) return missing();
  const object = await store.IMAGES.get(key);
  if (!object) return missing();
  const type = key.endsWith(".png")
    ? "image/png"
    : key.endsWith(".webp")
      ? "image/webp"
      : "image/jpeg";
  return new Response(request.method === "HEAD" ? null : object.body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function readImage(file: File) {
  if (file.size > 10 * 1024 * 1024 || file.size < 12)
    throw new Error("Choose a JPG, PNG or WebP under 10 MB.");
  const bytes = await file.arrayBuffer();
  const data = new Uint8Array(bytes);
  const prefix = (offset: number, ...seq: number[]) => seq.every((n, i) => data[i + offset] === n);
  const ext =
    file.type === "image/jpeg" && prefix(0, 255, 216, 255)
      ? "jpg"
      : file.type === "image/png" && prefix(0, 137, 80, 78, 71, 13, 10, 26, 10)
        ? "png"
        : file.type === "image/webp" && prefix(0, 82, 73, 70, 70) && prefix(8, 87, 69, 66, 80)
          ? "webp"
          : null;
  if (!ext) throw new Error("The file does not match a supported image format.");
  const path = crypto.randomUUID() + "." + ext;
  return { path, bytes, preview: imagePath(path) };
}
