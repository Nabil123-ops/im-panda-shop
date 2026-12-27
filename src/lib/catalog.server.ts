import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Product } from "./catalog";
export async function assertAdmin(db: SupabaseClient<Database>, userId: string) {
  const { data, error } = await db.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("This area is reserved for the store administrator.");
}
export async function signProductImages(products: Product[]) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const paths = products
    .map((p) => p.image_url)
    .filter((p) => p !== "" && /^[a-f0-9-]+\.(jpg|jpeg|png|webp)$/.test(p));
  if (!paths.length) return products.map((p) => ({ ...p, image_src: "" }));
  const { data, error } = await supabaseAdmin.storage
    .from("product-images")
    .createSignedUrls(paths, 3600);
  if (error) throw new Error("Product images are unavailable. Please try again.");
  const urls = new Map(data?.map((p) => [p.path, p.signedUrl]));
  return products.map((p) => ({ ...p, image_src: urls.get(p.image_url) ?? "" }));
}
