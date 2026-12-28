import { money, type Product } from "./catalog";

export function phoneDigits(value: string) {
  const digits = value
    .trim()
    .replace(/[\s().-]/g, "")
    .replace(/^(?:\+|00)/, "");
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : "";
}
export function orderLink(
  number: string,
  p: Pick<Product, "id" | "name" | "price_cents" | "kind">,
  qty: number,
) {
  const digits = phoneDigits(number);
  if (!digits || !Number.isInteger(qty) || qty < 1 || qty > 99) return null;
  const lines = [
    "Hi Im Panda Shop! I’d like to order",
    p.name.replace(/\s+/g, " ").trim(),
    "Ref. " + p.id.slice(0, 8).toUpperCase(),
    qty + " × " + money(p.price_cents),
    "Subtotal " + money(qty * p.price_cents) + " USD",
    "",
    p.kind === "mockups"
      ? "Please confirm the file format, license and delivery details."
      : "Please confirm availability, delivery cost and payment options.",
  ];
  return "https://wa.me/" + digits + "?text=" + encodeURIComponent(lines.join("\n"));
}
