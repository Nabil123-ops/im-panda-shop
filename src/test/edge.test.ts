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

import { digest, studioRequest } from "@/lib/studio.server";
const embedded = { "Sec-Fetch-Dest": "image", "Sec-Fetch-Site": "same-origin" };
function fixture() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync("cloudflare/migrations/0001_catalog.sql", "utf8"));
  db.exec(readFileSync("cloudflare/migrations/0002_studio.sql", "utf8"));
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
  it("supports a D1 catalog before R2 activation without allowing broken uploads", async () => {
    const { DB } = fixture();
    const request = Object.assign(new Request("https://shop.test"), {
      runtime: { cloudflare: { env: { STORE_BACKEND: "d1-catalog", DB } } },
    });
    const store = edgeStore(request)!;
    expect((await list(store, {})).count).toBe(0);
    await expect(putProduct(store, { ...item, status: "published" })).rejects.toThrow(/image/);
    expect(
      (
        await imageResponse(
          new Request("https://shop.test/api/images/abc.webp", { headers: embedded }),
          store,
        )
      ).status,
    ).toBe(404);
  });
  it("checks the owner role and revokes private image sessions after password changes", async () => {
    const store = fixture(),
      email = "test@example.com",
      proof = "b".repeat(64);
    await store.DB.prepare(
      "INSERT INTO studio_accounts(id,email,salt,verifier) VALUES ('user',?,'test',?)",
    )
      .bind(email, await digest(proof))
      .run();
    const post = (op: string, cookie = "", origin = "https://shop.test") =>
      studioRequest(
        store,
        new Request("https://shop.test/api/studio", {
          method: "POST",
          headers: { Origin: origin, "Content-Type": "application/json", cookie },
          body: JSON.stringify({ op, email, proof, salt: "c".repeat(32), next: "d".repeat(64) }),
        }),
      );
    expect((await post("login")).status).toBe(401);
    await store.DB.prepare(
      "INSERT INTO user_roles (id,user_id,role) VALUES ('r','user','admin')",
    ).run();
    expect((await post("login", "", "https://other.test")).status).toBe(403);
    const response = await post("login");
    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie")!.split(";")[0]!;
    const request = new Request("https://shop.test/api/images/abc.webp", {
      headers: { cookie, ...embedded },
    });
    expect(await isOwner(store, request)).toBe(true);
    expect((await imageResponse(request, store)).status).toBe(200);
    expect((await post("change", cookie)).status).toBe(200);
    expect(await isOwner(store, request)).toBe(false);
    expect((await post("login")).status).toBe(401);
    expect((await imageResponse(request, store)).status).toBe(404);
  });
  it("withholds drafts, including direct image and product ID requests", async () => {
    const store = fixture();
    const { id } = await putProduct(store, item);
    const request = new Request("https://shop.test/api/images/abc.webp", { headers: embedded });
    expect((await list(store, { id })).count).toBe(0);
    expect((await dashboard(store, {})).drafts).toBe(1);
    expect((await imageResponse(request, store)).status).toBe(404);
    expect(store.IMAGES?.get).not.toHaveBeenCalled();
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

import { orderNumber, setOrderNumber } from "@/lib/checkout.server";
import { orderLink, phoneDigits } from "@/lib/whatsapp";
describe("Shop order and image controls", () => {
  it("keeps checkout paused until a valid shop number is saved", async () => {
    const store = fixture();
    expect(await orderNumber(store)).toBe("");
    await expect(setOrderNumber(store, "https://invalid.test")).rejects.toThrow();
    await setOrderNumber(store, "+1 (202) 555-0120");
    expect(await orderNumber(store)).toBe("12025550120");
    await setOrderNumber(store, "");
    expect(await orderNumber(store)).toBe("");
  });
  it("encodes the order without a storefront URL and rejects invalid quantities", () => {
    const p = { ...item, id: "77130a62-01ad-4cbb-a276-8b0933021295", name: "Panda & Co #2 🐼" };
    expect(phoneDigits("0044 7700 900123")).toBe("447700900123");
    expect(orderLink("", p, 1)).toBeNull();
    expect(orderLink("12025550120", p, 100)).toBeNull();
    const url = new URL(orderLink("12025550120", p, 3)!);
    expect(url.origin + url.pathname).toBe("https://wa.me/12025550120");
    expect(url.searchParams.get("text")).toContain(p.name);
    expect(url.searchParams.get("text")).toContain("$60.00");
    expect(url.searchParams.get("text")).not.toContain("http");
  });
  it("blocks offsite, direct, and original file requests even for published items", async () => {
    const store = fixture();
    await putProduct(store, { ...item, status: "published" });
    const get = (path: string, headers: HeadersInit) =>
      imageResponse(new Request("https://shop.test/api/images/" + path, { headers }), store);
    expect((await get("abc.webp", {})).status).toBe(404);
    expect((await get("abc.webp", { ...embedded, "Sec-Fetch-Dest": "document" })).status).toBe(404);
    expect((await get("abc.webp", { ...embedded, "Sec-Fetch-Site": "cross-site" })).status).toBe(
      404,
    );
    expect((await get("originals/abc.webp", embedded)).status).toBe(404);
    expect((await get("originals%2Fabc.webp", embedded)).status).toBe(404);
    expect(store.IMAGES?.get).not.toHaveBeenCalled();
    expect((await get("abc.webp", embedded)).headers.get("Cross-Origin-Resource-Policy")).toBe(
      "same-origin",
    );
  });
});
