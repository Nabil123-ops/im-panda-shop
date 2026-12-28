import { CheckoutSettings } from "@/components/whatsapp-checkout";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUpRight,
  Shirt,
  Check,
  ArrowRight,
  Package,
  Eye,
  FilePenLine,
  Shapes,
} from "lucide-react";
import { readAdmin } from "@/lib/catalog.functions";
import { money, meta } from "@/lib/catalog";

export const Route = createFileRoute("/admin/")({
  head: () => meta("Studio overview", "Manage your collection and your creative studio."),
  component: Overview,
});
function Overview() {
  const read = useServerFn(readAdmin);
  const query = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: () => read({ data: {} }),
    retry: false,
  });
  const d = query.data;
  return (
    <>
      <div className="admin-title">
        <div>
          <span className="eyebrow text-primary">CATALOG OVERVIEW</span>
          <h1>Your studio</h1>
          <p>Review your catalog and manage what shoppers see.</p>
        </div>
        <Link to="/admin/products" className="primary-button">
          <Shirt size={15} />
          Manage products
        </Link>
      </div>
      <CheckoutSettings />
      {query.isPending ? (
        <div className="loading-box">Loading your collection…</div>
      ) : query.isError ? (
        <div className="error-box">
          <p role="alert">{query.error.message}</p>
          <button className="text-link" onClick={() => void query.refetch()}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="admin-stat-grid">
            {[
              ["Total products", d?.count],
              ["Published pieces", d?.published],
              ["Drafts", d?.drafts],
              ["Categories", d?.categoryCount],
            ].map(([label, value], i) => (
              <div className="stat-card" key={label}>
                <p>
                  {
                    [
                      <Package key="box" />,
                      <Eye key="eye" />,
                      <FilePenLine key="draft" />,
                      <Shapes key="category" />,
                    ][i]
                  }
                  {label}
                </p>
                <strong>{value ?? 0}</strong>
              </div>
            ))}
          </div>
          <div className="admin-welcome">
            <div>
              <span className="eyebrow">PANDA STUDIO</span>
              <h2>Your collection</h2>
              <p>Organize the shop, prepare a draft or publish your latest design.</p>
              <Link to="/admin/products" className="text-link mt-5 border-inverse">
                Manage products <ArrowUpRight size={14} />
              </Link>
              <Link to="/admin/categories" className="text-link ml-5">
                Categories <ArrowUpRight size={14} />
              </Link>
            </div>
            <img src="/art/panda.webp" alt="Your studio collection inspiration" />
          </div>
          {d?.products.length ? (
            <section className="admin-panel">
              <h2>Latest products</h2>
              {d.products.slice(0, 5).map((p) => (
                <Link key={p.id} to="/admin/products" className="latest-product">
                  <img src={p.image_src || "/art/mark.svg"} alt="" />
                  <strong>{p.name}</strong>
                  <span>{money(p.price_cents)}</span>
                  <span className={"status-badge " + p.status}>{p.status}</span>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
            </section>
          ) : null}
          <div className="admin-panel">
            <h2>Collection checklist</h2>
            <div className="grid gap-5 text-xs">
              {[
                {
                  done: (d?.categoryCount ?? 0) > 0,
                  title: "Organize your categories",
                  desc: "Make your collection easy to discover.",
                  to: "/admin/categories" as const,
                },
                {
                  done: (d?.count ?? 0) > 0,
                  title: "Add your first product",
                  desc: "Images, details, and pricing — all in one place.",
                  to: "/admin/products" as const,
                },
                {
                  done: (d?.published ?? 0) > 0,
                  title: "Bring the collection to life",
                  desc: "Publish a piece to display it on the storefront.",
                  to: "/admin/products" as const,
                },
              ].map((item) => (
                <Link
                  key={item.title}
                  to={item.to}
                  className="flex items-center gap-4 border-b border-border pb-4"
                >
                  <span className="round-arrow text-primary">
                    {item.done ? <Check size={15} /> : <ArrowRight size={15} />}
                  </span>
                  <div className="flex-1">
                    <p>{item.title}</p>
                    <p className="mt-2 text-muted-foreground text-[11px]">{item.desc}</p>
                  </div>
                  <ArrowUpRight size={15} />
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
