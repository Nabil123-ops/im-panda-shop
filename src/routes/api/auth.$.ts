import { createFileRoute } from "@tanstack/react-router";

async function handle(request: Request) {
  const { edgeStore } = await import("@/lib/edge.server");
  if (edgeStore(request)) {
    return new URL(request.url).pathname === "/api/auth/get-session" && request.method === "GET"
      ? Response.json(null, { headers: { "Cache-Control": "private, no-store" } })
      : new Response(null, { status: 404 });
  }
  if (
    request.method === "GET" &&
    new URL(request.url).pathname === "/api/auth/get-session" &&
    !request.headers.get("cookie")
  ) {
    return Response.json(null, { headers: { "Cache-Control": "private, no-store" } });
  }
  const { lovable } = await import("@/integrations/lovable.server");
  const routes = lovable.auth.routes();
  const handler =
    request.method === "GET" ? routes.server.handlers.GET : routes.server.handlers.POST;
  return handler({ request });
}

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
      POST: ({ request }) => handle(request),
    },
  },
});
