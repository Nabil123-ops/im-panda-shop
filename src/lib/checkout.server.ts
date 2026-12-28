import type { EdgeStore } from "./edge.server";
import { phoneDigits } from "./whatsapp";

export async function orderNumber(store: EdgeStore) {
  const { DB } = store;
  const exists = await DB.prepare(
    "SELECT 1 FROM sqlite_master WHERE type='table' AND name='shop_checkout'",
  ).first();
  if (!exists) return "";
  const row = await DB.prepare("SELECT phone FROM shop_checkout WHERE id=1").first<{
    phone: string;
  }>();
  return phoneDigits(row?.phone ?? "");
}

export async function setOrderNumber({ DB }: EdgeStore, value: string) {
  const phone = phoneDigits(value);
  if (value.trim() && !phone)
    throw new Error("Use an international WhatsApp number including the country code.");
  // Initialize only on the first owner save. No schema writes on storefront reads.
  await DB.prepare(
    "CREATE TABLE IF NOT EXISTS shop_checkout (id INTEGER PRIMARY KEY CHECK (id=1), phone TEXT NOT NULL)",
  ).run();
  await DB.prepare(
    "INSERT INTO shop_checkout(id,phone) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET phone=excluded.phone",
  )
    .bind(phone)
    .run();
  return phone;
}
