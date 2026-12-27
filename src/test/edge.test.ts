import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  dashboard,
  edgeStore,
  imageResponse,
  isOwner,
  list,
  putCategory,
  putProduct,
  remove,
  readImage,
  type EdgeStore,
} from "@/lib/edge.server";
import { productSchema } from "@/lib/catalog";

const getSession = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/lovable.server", () => ({ lovable: { auth: { getSession } } }));
function fixture() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync("cloudflare/migrations/0001_catalog.sql", "utf8"));
  const store: EdgeStore = {
    DB: {
      prepare(sql) {
        const statement = db.prepare(sql);
        let args: (string | number | null)[] = [];
        return {
          bind(...values) {
            args = values;
            return this;
          },
          async first<T>() {
            return (statement.get(...args) as T | undefined) ?? null;
          },
          async all<T>() {
            return { results: statement.all(...args) as T[] };
          },
          async run() {
            return { meta: { changes: Number(statement.run(...args).changes) } };
          },
        };
      },
    },
    IMAGES: {
      get: vi.fn(async () => ({
        body: new ReadableStream({
          start(c) {
            c.close();
          },
        }),
      })),
      head: async (key) => key === "abc.webp",
      put: async () => ({}),
    },
  };
  return store;
}
const item = productSchema.parse({
  name: "Sam's Panda",
  description: "Cotton",
  kind: "clothing",
  price_cents: 2000,
  status: "draft",
  featured: true,
  checkout_url: "",
  image_url: "abc.webp",
  category_id: null,
});
describe("D1 and private images", () => {
  it("never silently falls back to the old store on a partial cutover", () => {
    const request = Object.assign(new Request("https://shop.test"), {
      runtime: { cloudflare: { env: { STORE_BACKEND: "d1" } } },
    });
    expect(() => edgeStore(request)).toThrow(/configuration/);
  });
  it("requires a verified session and an explicit admin role for private previews", async () => {
    const store = fixture();
    const request = new Request("https://shop.test/api/images/abc.webp", {
      headers: { cookie: "test=1" },
    });
    getSession.mockResolvedValue(null);
    expect(await isOwner(store, request)).toBe(false);
    getSession.mockResolvedValue({ user: { id: "user" } });
    expect((await imageResponse(request, store)).status).toBe(404);
    await store.DB.prepare(
      "INSERT INTO user_roles (id,user_id,role) VALUES ('r','user','admin')",
    ).run();
    expect(await isOwner(store, request)).toBe(true);
    expect((await imageResponse(request, store)).status).toBe(200);
  });
  it("withholds drafts, including direct image and product ID requests", async () => {
    const store = fixture();
    const { id } = await putProduct(store, item);
    const request = new Request("https://shop.test/api/images/abc.webp");
    expect((await list(store, { id })).count).toBe(0);
    expect((await dashboard(store, {})).drafts).toBe(1);
    expect((await imageResponse(request, store)).status).toBe(404);
    expect(store.IMAGES.get).not.toHaveBeenCalled();
    await putProduct(store, { ...item, id, status: "published" });
    expect((await list(store, { id })).products[0]).toMatchObject({
      featured: true,
      image_src: "/api/images/abc.webp",
    });
    const image = await imageResponse(request, store);
    expect(image.status).toBe(200);
    expect(image.headers.get("Content-Type")).toBe("image/webp");
    expect(image.headers.get("Cache-Control")).toContain("no-store");
    await remove(store, { table: "products", id });
    expect((await imageResponse(request, store)).status).toBe(404);
  });
  it("filters, sorts, paginates and keeps products when removing a category", async () => {
    const store = fixture();
    const { id } = await putCategory(store, { name: "Studio", description: "" });
    for (let i = 0; i < 25; i++)
      await putProduct(store, { ...item, price_cents: i, category_id: id, status: "published" });
    const page = await list(store, {
      page: 2,
      q: "SAM'S",
      kind: "clothing",
      category: id,
      sort: "price-high",
    });
    expect(page.count).toBe(25);
    expect(page.products).toHaveLength(1);
    expect(page.products[0]?.price_cents).toBe(0);
    expect((await list(store, { q: "%' OR 1=1" })).count).toBe(0);
    await remove(store, { table: "categories", id });
    expect((await list(store, {})).products[0]?.category_id).toBeNull();
  });
  it("rejects missing private objects and fake image uploads", async () => {
    await expect(
      putProduct(fixture(), { ...item, image_url: "def.png", status: "published" }),
    ).rejects.toThrow(/image/);
    const file = Object.assign(new File(["not a real png"], "file.png", { type: "image/png" }), {
      arrayBuffer: async () => new ArrayBuffer(14),
    });
    await expect(readImage(file)).rejects.toThrow(/format/);
  });
});
