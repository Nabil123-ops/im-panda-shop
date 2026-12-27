import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowUpRight, ArrowLeft, Layers, Package } from "lucide-react";
import { StoreLayout } from "@/components/store-layout";
import { readCatalog } from "@/lib/catalog.functions";
import { meta, money } from "@/lib/catalog";
const options = (id: string) =>
  queryOptions({
    queryKey: ["catalog", "product", id],
    queryFn: () => readCatalog({ data: { id } }),
  });
export const Route = createFileRoute("/product/$id")({
  loader: async ({ context, params }) => {
    if (!z.string().uuid().safeParse(params.id).success) throw notFound();
    const data = await context.queryClient.ensureQueryData(options(params.id));
    if (!data.products.length) throw notFound();
    return data;
  },
  head: ({ loaderData }) =>
    meta(
      loaderData?.products[0]?.name ?? "Product",
      loaderData?.products[0]?.description.slice(0, 160) ??
        "Discover the Thread & Object collection.",
    ),
  component: ProductPage,
  notFoundComponent: () => (
    <StoreLayout>
      <div className="empty-state">
        <h2>This piece isn’t available.</h2>
        <p>It may have moved or isn’t published yet.</p>
        <Link to="/shop" className="primary-button">
          Explore the collection
        </Link>
      </div>
    </StoreLayout>
  ),
  errorComponent: () => (
    <StoreLayout>
      <div className="empty-state">
        <h2>We couldn’t load this piece.</h2>
        <button className="primary-button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    </StoreLayout>
  ),
});
function ProductPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(options(id));
  const p = data.products[0];
  if (!p) return null;
  return (
    <StoreLayout>
      <div className="page-width">
        <Link to="/shop" className="text-link mt-8">
          <ArrowLeft size={13} />
          Back to the collection
        </Link>
        <div className="detail-grid">
          <img src={p.image_src} alt={p.name} fetchPriority="high" />
          <div className="detail-copy">
            <span className="eyebrow text-primary">
              {data.categories.find((c) => c.id === p.category_id)?.name ?? p.kind}
            </span>
            <h1>{p.name}</h1>
            <p className="detail-price">{money(p.price_cents)}</p>
            <p className="detail-description">{p.description}</p>
            {p.checkout_url ? (
              <a href={p.checkout_url} className="primary-button" rel="noopener noreferrer">
                Buy now <ArrowUpRight size={16} />
              </a>
            ) : (
              <div className="border border-border p-5">
                <p className="text-sm">Purchasing is not available for this piece yet.</p>
                <p className="text-muted-foreground text-xs mt-2">
                  Please check back for availability.
                </p>
              </div>
            )}
            <div className="mt-8 border-t border-border pt-6 flex gap-3 text-muted-foreground text-xs">
              {p.kind === "mockups" ? <Layers size={17} /> : <Package size={17} />}
              <p>
                {p.kind === "mockups"
                  ? "Digital creative product. See the checkout page for file formats, licensing, and delivery."
                  : "See the checkout page for sizes, stock availability, shipping, and returns."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}
