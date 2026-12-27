import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Plus, Check, ArrowRight } from "lucide-react";
import { readAdmin } from "@/lib/catalog.functions";
import { meta } from "@/lib/catalog";
import hero from "@/assets/studio-still-life.jpg.asset.json";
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
          <span className="eyebrow text-primary">A LITTLE ROOM TO CREATE</span>
          <h1>Your studio, at a glance.</h1>
          <p>Good things start here. Let’s bring your collection to life.</p>
        </div>
        <Link to="/admin/products" className="primary-button">
          <Plus size={15} />
          Add a product
        </Link>
      </div>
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
            ].map(([label, value]) => (
              <div className="stat-card" key={label}>
                <p>{label}</p>
                <strong>{value ?? 0}</strong>
              </div>
            ))}
          </div>
          <div className="admin-welcome">
            <div>
              <span className="eyebrow">BUILD A COLLECTION THAT FEELS LIKE YOU</span>
              <h2>Your next good thing starts here.</h2>
              <p>
                Add clothing, objects, or mockups. Curate your categories, upload your images, and
                publish each piece when it’s ready.
              </p>
              <Link to="/admin/products" className="text-link mt-5 border-inverse">
                Manage products <ArrowUpRight size={14} />
              </Link>
            </div>
            <img src={hero.url} alt="Your studio collection inspiration" />
          </div>
          <div className="admin-panel">
            <h2>Your collection checklist</h2>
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
                  title: "Add your first good thing",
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
          <div className="admin-panel">
            <h2>Ready when you are.</h2>
            <p>
              Your products and categories are saved securely. Drafts stay private until you publish
              them. Add an HTTPS checkout link to a product to enable its “Buy now” button; shipping
              and digital delivery are handled by your checkout provider.
            </p>
          </div>
        </>
      )}
    </>
  );
}
