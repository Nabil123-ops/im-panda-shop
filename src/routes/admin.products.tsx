import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { z } from "zod";
import { Plus, Package, ArrowUpRight } from "lucide-react";
import { readAdmin } from "@/lib/catalog.functions";
import { meta, money, pageNumber, type Product } from "@/lib/catalog";
import { ProductEditor, DeleteItem } from "@/components/catalog-editor";
export const Route = createFileRoute("/admin/products")({
  validateSearch: z.object({ page: z.number().default(1).catch(1) }),
  head: () => meta("Manage products", "Add, edit, and publish your studio products."),
  component: Products,
});
function Products() {
  const [term, setTerm] = useState("");
  const [visibility, setVisibility] = useState("all");
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const page = pageNumber(search.page);
  const read = useServerFn(readAdmin);
  const query = useQuery({
    queryKey: ["admin", "products", page],
    queryFn: () => read({ data: { page } }),
    retry: false,
  });
  const visible =
    query.data?.products.filter(
      (p) =>
        (visibility === "all" || visibility === p.status) &&
        p.name.toLowerCase().includes(term.trim().toLowerCase()),
    ) ?? [];
  const [editor, setEditor] = useState<{
      product: (Product & { image_src: string }) | null;
    } | null>(null),
    [remove, setRemove] = useState<{ id: string; name: string; table: "products" } | null>(null);
  return (
    <>
      <div className="admin-title">
        <div>
          <span className="eyebrow text-primary">CATALOG</span>
          <h1>Products</h1>
          <p>Manage prices, featured pieces and visibility.</p>
        </div>
        <button className="primary-button" onClick={() => setEditor({ product: null })}>
          <Plus size={16} />
          Add product
        </button>
      </div>
      {query.isPending ? (
        <div className="loading-box">Loading your products…</div>
      ) : query.isError ? (
        <div className="error-box">
          <p role="alert">{query.error.message}</p>
          <button className="text-link" onClick={() => void query.refetch()}>
            Try again
          </button>
        </div>
      ) : query.data.products.length ? (
        <>
          <div className="admin-panel">
            <div className="flex justify-between mb-5 items-center">
              <h2 className="!mb-0">The catalog</h2>
              <span className="text-xs text-muted-foreground">{query.data.count} products</span>
            </div>
            <div className="page-filter">
              <input
                aria-label="Find products on this page"
                placeholder="Search this page"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
              <select
                aria-label="Filter visibility"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="draft">Drafts</option>
                <option value="published">Published</option>
              </select>
            </div>
            {!visible.length && <p>No matches on this page.</p>}
            <table className="admin-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>TYPE</th>
                  <th>PRICE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="product-cell">
                        {p.image_src ? <img src={p.image_src} alt="" /> : <Package size={30} />}
                        <div>
                          <p>{p.name}</p>
                          <p className="text-muted-foreground text-[10px] mt-1">
                            {query.data.categories.find((c) => c.id === p.category_id)?.name ??
                              "Uncategorized"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="capitalize">{p.kind}</td>
                    <td>{money(p.price_cents)}</td>
                    <td>
                      <span className={`status-badge ${p.status}`}>{p.status}</span>
                    </td>
                    <td>
                      <button
                        className="text-primary"
                        aria-label={`Edit ${p.name}`}
                        onClick={() => setEditor({ product: p })}
                      >
                        Edit
                      </button>
                      <button
                        className="text-muted-foreground"
                        aria-label={`Delete ${p.name}`}
                        onClick={() => setRemove({ id: p.id, name: p.name, table: "products" })}
                      >
                        Delete
                      </button>
                      {p.status === "published" && (
                        <Link to="/product/$id" params={{ id: p.id }} aria-label={`View ${p.name}`}>
                          <ArrowUpRight size={14} className="inline" />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {query.data.count > 24 && (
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
                {page} / {Math.ceil(query.data.count / 24)}
              </span>
              <button
                disabled={page * 24 >= query.data.count}
                onClick={() =>
                  void navigate({ to: ".", search: (prev) => ({ ...prev, page: page + 1 }) })
                }
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="admin-panel empty-state">
          <Package size={42} />
          <h2>Your collection starts here.</h2>
          <p>
            Add your first clothing piece, object, or creative mockup. Save it as a private draft,
            then publish when it feels right.
          </p>
          <button className="primary-button" onClick={() => setEditor({ product: null })}>
            Add your first product <Plus size={15} />
          </button>
        </div>
      )}
      {editor && (
        <ProductEditor
          product={editor.product}
          categories={query.data?.categories ?? []}
          onClose={() => setEditor(null)}
        />
      )}{" "}
      {remove && <DeleteItem item={remove} onClose={() => setRemove(null)} />}
    </>
  );
}
