import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ProductCard } from "@/components/saved";

import { ArrowUpRight, Search } from "lucide-react";
import { StoreLayout } from "@/components/store-layout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { readCatalog } from "@/lib/catalog.functions";
import { meta, pageNumber } from "@/lib/catalog";
const schema = z.object({
  q: z.string().trim().max(120).catch("").optional(),
  kind: z
    .string()
    .optional()
    .transform((k) => (k && ["clothing", "objects", "mockups"].includes(k) ? k : undefined)),
  category: z.string().uuid().optional().catch(undefined),
  page: z.number().default(1).catch(1),
  sort: z.enum(["newest", "price-low", "price-high"]).optional().catch(undefined),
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

  const page = pageNumber(search.page);
  return (
    <StoreLayout>
      <div className="page-width">
        <section className="shop-intro">
          <div>
            <span className="eyebrow">IM PANDA SHOP</span>
            <h1>
              {search.q ? (
                <>Results for “{search.q}”</>
              ) : search.kind ? (
                search.kind
              ) : (
                <>
                  The <em>collection.</em>
                </>
              )}
            </h1>
          </div>
          <img src="/art/panda.webp" alt="" />
        </section>
        <div className="shop-filters">
          <nav className="shop-tabs" aria-label="Product types">
            {(
              [
                ["", "All pieces"],
                ["clothing", "Clothing"],
                ["objects", "Objects"],
                ["mockups", "Mockups"],
              ] as const
            ).map(([kind, label]) => (
              <Link
                key={label}
                to="/shop"
                search={{ ...search, kind: kind || undefined, page: 1 }}
                className={(search.kind ?? "") === kind ? "selected" : ""}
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
                const term = String(new FormData(e.currentTarget).get("q") ?? "").trim();
                void navigate({
                  to: ".",
                  search: (prev) => ({ ...prev, q: term || undefined, page: 1 }),
                });
              }}
            >
              <input
                className="search-input text-xs"
                aria-label="Search products"
                placeholder="Search pieces…"
                key={search.q ?? ""}
                name="q"
                defaultValue={search.q}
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
                    search: (prev) => ({ ...prev, category: v === "all" ? undefined : v, page: 1 }),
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
                void navigate({
                  to: ".",
                  search: (prev) => ({ ...prev, sort: schema.shape.sort.parse(v), page: 1 }),
                })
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
        <p className="item-count">
          {data.count} {data.count === 1 ? "piece" : "pieces"}{" "}
          {(search.q || search.category || search.kind) && <Link to="/shop">Clear filters</Link>}
        </p>
        {data.products.length ? (
          <div className="product-grid">
            {data.products.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                label={data.categories.find((c) => c.id === p.category_id)?.name ?? p.kind}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <img src="/art/mark.svg" width="68" alt="" />
            <h2>
              {search.q || search.category || search.kind
                ? "No pieces found."
                : "Something good is on its way."}
            </h2>
            <p>
              {search.q || search.category || search.kind
                ? "Try another search or explore the whole collection."
                : "We’re bringing together our first clothing, objects, and creative mockups. Check back for the collection."}
            </p>
            {search.q || search.category || search.kind ? (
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
