// Fetch metadata discourages deep links and embeds. Never depend on it for access to originals.
export function isEmbeddedImage(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  const dest = request.headers.get("Sec-Fetch-Dest"),
    site = request.headers.get("Sec-Fetch-Site");
  if (dest !== null && dest !== "image") return false;
  if (site !== null && site !== "same-origin") return false;
  const ref = request.headers.get("Referer");
  if (ref && (!URL.canParse(ref) || new URL(ref).origin !== new URL(request.url).origin))
    return false;
  return (dest === "image" && site === "same-origin") || !!ref;
}
export const mediaHeaders = {
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, noimageindex, noarchive",
  "Cache-Control": "private, no-store",
  Vary: "Sec-Fetch-Dest, Sec-Fetch-Site, Referer",
};
export function missingMedia() {
  return new Response(null, { status: 404, headers: mediaHeaders });
}

type WithAssets = { ASSETS?: { fetch: (req: Request) => Promise<Response> } };
export async function shopArt(request: Request, env: WithAssets) {
  if (!env?.ASSETS || !isEmbeddedImage(request)) return missingMedia();
  const asset = await env.ASSETS.fetch(request);
  const headers = new Headers(asset.headers);
  for (const [key, value] of Object.entries(mediaHeaders)) headers.set(key, value);
  return new Response(asset.body, { headers, status: asset.status });
}
