import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { authenticateRequest } from "@/integrations/supabase/auth-factory.server";
import { edgeStore, isOwner } from "./edge.server";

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

export function currentStore() {
  return edgeStore(getRequest());
}
export async function ownerStorage() {
  setResponseHeader("Cache-Control", "private, no-store");
  const request = getRequest();
  const edge = edgeStore(request);
  if (edge) {
    if (!(await isOwner(edge, request))) throw new Error("Administrator access required.");
    return { edge } as const;
  }
  // Retain the original identity and RLS checks until the D1 cutover.
  const auth = await authenticateRequest(request);
  if (!auth) throw new Error("Sign in to manage the catalog.");
  const supabase = createClient<Database>(
    process.env["SUPABASE_URL"]!,
    process.env["SUPABASE_PUBLISHABLE_KEY"]!,
    {
      global: { headers: { Authorization: "Bearer " + auth.accessToken } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  await assertAdmin(supabase, auth.userId);
  return { supabase } as const;
}
