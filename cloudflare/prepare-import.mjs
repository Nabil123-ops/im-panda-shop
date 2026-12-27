// Offline only. Never reads secrets, accesses a network, or modifies the source export.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { productSchema, categorySchema } from "../src/lib/catalog.ts";

const [source, destination] = process.argv.slice(2);
if (!source || !destination)
  throw new Error("Supply an export directory and a new output directory.");
const uuid = z.string().uuid();
const time = z
  .string()
  .refine((v) => Number.isFinite(Date.parse(v)))
  .transform((v) => new Date(v).toISOString());
const role = z.object({ id: uuid, user_id: uuid, role: z.literal("admin") });
const identity = z.object({ id: uuid, created_at: time });
function rows(table, schema) {
  const items = z
    .array(schema)
    .parse(JSON.parse(readFileSync(join(source, table + ".json"), "utf8")));
  if (new Set(items.map((x) => x.id)).size !== items.length)
    throw new Error("Duplicate IDs in " + table);
  return items;
}
const roles = rows("user_roles", role);
if (!roles.length) throw new Error("The export must include at least one verified admin role.");
const categories = rows("categories", z.intersection(categorySchema, identity));
const products = rows("products", z.intersection(productSchema, identity));
const ids = new Set(categories.map((x) => x.id));
const images = new Set();
for (const p of products) {
  if (p.category_id && !ids.has(p.category_id)) throw new Error("Missing category for " + p.id);
  if (!p.image_url) continue;
  const image = readFileSync(join(source, "product-images", p.image_url));
  if (!image.length || image.length > 10 * 1024 * 1024)
    throw new Error("Check image size for " + p.id);
  images.add(p.image_url);
}
// Quote UTF-8 as SQLite hex literals so punctuation and multiline descriptions round-trip.
function value(v) {
  if (v === null) return "NULL";
  if (typeof v === "number" || typeof v === "boolean") return String(Number(v));
  return "CAST(X'" + Buffer.from(v, "utf8").toString("hex") + "' AS TEXT)";
}
const sql = [];
for (const [table, items] of Object.entries({ categories, products, user_roles: roles })) {
  for (const row of items) {
    sql.push(
      "INSERT INTO " +
        table +
        " (" +
        Object.keys(row).join(",") +
        ") VALUES (" +
        Object.values(row).map(value).join(",") +
        ");",
    );
  }
}
mkdirSync(destination, { mode: 0o700 });
mkdirSync(join(destination, "images"));
for (const key of images)
  copyFileSync(join(source, "product-images", key), join(destination, "images", key));
writeFileSync(join(destination, "catalog.sql"), sql.join("\n") + "\n", { mode: 0o600 });
console.log({
  categories: categories.length,
  products: products.length,
  roles: roles.length,
  images: images.size,
});
