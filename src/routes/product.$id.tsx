import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { SaveButton, ProductCard } from "@/components/saved";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ChevronRight,
  Layers,
  Package,
  Maximize2,
  Share2,
  ChevronsUpDown,
  ZoomIn,
  ZoomOut,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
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
        "Discover the Im Panda Shop collection.",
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
function PhotoZoom({ src, name }: { src: string; name: string }) {
  const [zoom, setZoom] = useState(false);
  return (
    <div className="zoom-stage">
      <button
        className={zoom ? "magnified" : ""}
        aria-label={zoom ? "Zoom out" : "Zoom in"}
        onClick={() => setZoom((v) => !v)}
      >
        <img src={src} alt={name} />
      </button>
      <button
        aria-label="Toggle magnification"
        className="glass icon-button"
        onClick={() => setZoom((v) => !v)}
      >
        {zoom ? <ZoomOut /> : <ZoomIn />}
      </button>
    </div>
  );
}
function ProductPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(options(id));
  const p = data.products[0];
  const { data: related } = useQuery({
    queryKey: ["catalog", "related", p?.kind],
    queryFn: () => readCatalog({ data: { kind: p?.kind } }),
    enabled: !!p,
  });
  if (!p) throw notFound();
  const others = related?.products.filter((item) => item.id !== p.id).slice(0, 4) ?? [];
  const digital = p.kind === "mockups";
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        toast.success("Product link copied");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        toast.error("Copy the link from your address bar to share this piece.");
    }
  }
  return (
    <StoreLayout>
      <div className="page-width">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight />
          <Link to="/shop">Shop</Link>
          <ChevronRight />
          <Link to="/shop" search={{ kind: p.kind }}>
            {p.kind}
          </Link>
        </nav>
        <div className="detail-grid">
          <Dialog>
            <DialogTrigger asChild>
              <button className="detail-art" aria-label="Enlarge product photo">
                {p.featured && <b className="glass studio-pick">Studio pick</b>}
                <img src={p.image_src} alt={p.name} fetchPriority="high" />
                <span className="glass icon-button">
                  <Maximize2 />
                </span>
              </button>
            </DialogTrigger>
            <DialogContent className="lightbox" aria-describedby={undefined}>
              <DialogTitle className="sr-only">{p.name}</DialogTitle>
              <PhotoZoom src={p.image_src} name={p.name} />
            </DialogContent>
          </Dialog>
          <div className="detail-copy">
            <div className="detail-actions">
              <Link
                to="/shop"
                search={{ category: p.category_id ?? undefined, kind: p.kind }}
                className="eyebrow"
              >
                {data.categories.find((c) => c.id === p.category_id)?.name ?? p.kind}
              </Link>
              <button
                className="icon-button"
                aria-label="Share product"
                onClick={() => void share()}
              >
                <Share2 />
              </button>
              <SaveButton product={p} />
            </div>
            <h1>{p.name}</h1>
            <p className="detail-price">
              {money(p.price_cents)} <small>USD</small>
            </p>
            {p.description && <p className="detail-description">{p.description}</p>}
            <div className="purchase-panel">
              {p.checkout_url && p.checkout_url.startsWith("https://") ? (
                <a href={p.checkout_url} className="primary-button" rel="noopener noreferrer">
                  <span>Buy now</span>
                  <span>
                    {money(p.price_cents)} <ArrowUpRight size={19} />
                  </span>
                </a>
              ) : (
                <div className="unavailable">This piece isn’t available to buy yet.</div>
              )}
            </div>
            <div className="delivery">
              {digital ? <Layers /> : <Package />}
              <div>
                <h2>{digital ? "Digital mockup" : "Physical product"}</h2>
                <p>
                  {digital
                    ? "Review file formats, license terms and download instructions at checkout."
                    : "Check available options, shipping and returns at checkout."}
                </p>
              </div>
            </div>
            <details className="piece-faq">
              <summary>
                {digital ? "Licensing and delivery" : "Shipping and returns"}{" "}
                <ChevronsUpDown size={16} />
              </summary>
              <p>
                {digital
                  ? "Before purchasing, check that the files work with your editing software and that the license covers your project. The checkout provider handles file delivery."
                  : "Your checkout provider lists available destinations, shipping costs and return conditions. Check the final total before confirming your order."}
              </p>
            </details>
            <Link className="text-link more-kind" to="/shop" search={{ kind: p.kind }}>
              Explore more {p.kind}
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
        {others.length > 0 && (
          <section className="collection-section">
            <div className="section-head">
              <h2>You might also like</h2>
            </div>
            <div className="product-grid">
              {others.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </StoreLayout>
  );
}
