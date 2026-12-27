import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useState } from "react";
import { ArrowUpRight, Package, Search } from "lucide-react";
import { StoreLayout } from "@/components/store-layout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { readCatalog } from "@/lib/catalog.functions";
import { meta, money, pageNumber } from "@/lib/catalog";
const schema = z.object({
  q: z.string().optional(),
  kind: z.string().optional(),
  category: z.string().optional(),
  page: z.number().default(1).catch(1),
  sort: z.string().optional(),
});
const options = (search: z.infer<typeof schema>) =>
  queryOptions({ queryKey: ["catalog", search], queryFn: () => readCatalog({ data: search }) });
export const Route = createFileRoute("/shop")({
  validateSearch: schema,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(options(deps)),
  head: () => meta("The collection", "Explore clothing, everyday objects, and creative mockups."),
  component: Shop,
  errorComponent: () => (
    <StoreLayout>
      <div className="empty-state">
        <h2>We couldn’t load the collection.</h2>
        <p>Please refresh and try again.</p>
        <button className="primary-button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    </StoreLayout>
  ),
});
function Shop() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(options(search));
  const [q, setQ] = useState(search.q ?? "");
  const page = pageNumber(search.page);
  return (
    <StoreLayout>
      <div className="page-width">
        <section className="shop-intro">
          <span className="eyebrow text-primary">CONSIDERED. COLLECTED. YOURS.</span>
          <h1>The collection.</h1>
          <p>Good things to wear. Beautiful things to make.</p>
        </section>
        <div className="shop-filters">
          <nav className="shop-tabs" aria-label="Product types">
            {[
              ["", "All pieces"],
              ["clothing", "Clothing"],
              ["objects", "Objects"],
              ["mockups", "Mockups"],
            ].map(([kind, label]) => (
              <Link
                key={label}
                to="/shop"
                search={{ ...(kind ? { kind } : {}), ...(search.q ? { q: search.q } : {}) }}
                className={(search.kind ?? "") === kind ? "active" : ""}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="shop-controls">
            <form
              className="flex"
              onSubmit={(e) => {
                e.preventDefault();
                void navigate({ to: ".", search: (prev) => ({ ...prev, q: q.trim(), page: 1 }) });
              }}
            >
              <input
                className="search-input text-xs"
                aria-label="Search products"
                placeholder="Find your something…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                maxLength={120}
              />
              <button
                className="icon-button px-3 border border-input"
                type="submit"
                aria-label="Submit search"
              >
                <Search size={15} />
              </button>
            </form>
            {data.categories.length > 0 && (
              <Select
                value={search.category ?? "all"}
                onValueChange={(v) =>
                  void navigate({
                    to: ".",
                    search: (prev) => ({ ...prev, category: v === "all" ? "" : v, page: 1 }),
                  })
                }
              >
                <SelectTrigger aria-label="Filter category" className="w-36 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {data.categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Select
              value={search.sort ?? "newest"}
              onValueChange={(v) =>
                void navigate({ to: ".", search: (prev) => ({ ...prev, sort: v, page: 1 }) })
              }
            >
              <SelectTrigger aria-label="Sort products" className="w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="price-low">Price: low to high</SelectItem>
                <SelectItem value="price-high">Price: high to low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="text-muted-foreground text-[10px] mt-5">
          {data.count} {data.count === 1 ? "piece" : "pieces"} in this edit
        </p>
        {data.products.length ? (
          <div className="product-grid">
            {data.products.map((p) => (
              <Link key={p.id} to="/product/$id" params={{ id: p.id }} className="product-card">
                <img src={p.image_src} alt={p.name} loading="lazy" />
                <h3>{p.name}</h3>
                <p>
                  <span>{data.categories.find((c) => c.id === p.category_id)?.name ?? p.kind}</span>
                  <span>{money(p.price_cents)}</span>
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Package size={40} />
            <h2>
              {search.q || search.category ? "No pieces found." : "Something good is on its way."}
            </h2>
            <p>
              {search.q || search.category
                ? "Try another search or explore the whole collection."
                : "We’re bringing together our first clothing, objects, and creative mockups. Check back for the collection."}
            </p>
            {search.q || search.category ? (
              <Link to="/shop" className="text-link">
                Clear filters <ArrowUpRight size={15} />
              </Link>
            ) : (
              <Link to="/about" className="text-link">
                Get to know the studio <ArrowUpRight size={15} />
              </Link>
            )}
          </div>
        )}
        {data.count > 24 && (
          <div className="pagination">
            <button
              disabled={page === 1}
              onClick={() =>
                void navigate({ to: ".", search: (prev) => ({ ...prev, page: page - 1 }) })
              }
            >
              Previous
            </button>
            <span>
              {page} / {Math.ceil(data.count / 24)}
            </span>
            <button
              disabled={page * 24 >= data.count}
              onClick={() =>
                void navigate({ to: ".", search: (prev) => ({ ...prev, page: page + 1 }) })
              }
            >
              Next
            </button>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
