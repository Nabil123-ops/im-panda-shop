import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export const productSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(1).max(120),
    description: z.string().max(10000),
    category_id: z.string().uuid().nullable(),
    kind: z.enum(["clothing", "objects", "mockups"]),
    price_cents: z.number().int().min(0).max(100000000),
    image_url: z
      .string()
      .max(500)
      .refine(
        (v) => v === "" || /^[a-f0-9-]+\.(jpg|jpeg|png|webp)$/.test(v),
        "Upload a valid product image.",
      ),
    checkout_url: z
      .string()
      .max(2000)
      .refine(
        (v) => v === "" || (URL.canParse(v) && new URL(v).protocol === "https:"),
        "Checkout links must use HTTPS.",
      ),
    status: z.enum(["draft", "published"]),
    featured: z.boolean(),
  })
  .refine((v) => v.status !== "published" || v.image_url !== "", {
    message: "Add a product image before publishing.",
    path: ["image_url"],
  });
export const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(80),
  description: z.string().max(1000),
});
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
export const pageNumber = (n: number) =>
  Math.max(1, Math.min(10000, Math.floor(Number.isFinite(n) ? n : 1)));
export const meta = (title: string, description: string) => ({
  meta: [
    { title: `${title} — Thread & Object` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — Thread & Object` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
