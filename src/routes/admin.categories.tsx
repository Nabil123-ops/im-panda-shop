import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Plus, Shapes } from "lucide-react";
import { readAdmin } from "@/lib/catalog.functions";
import { meta, type Category } from "@/lib/catalog";
import { CategoryEditor, DeleteItem } from "@/components/catalog-editor";
export const Route = createFileRoute("/admin/categories")({
  head: () => meta("Manage categories", "Organize your products into considered collections."),
  component: Categories,
});
function Categories() {
  const read = useServerFn(readAdmin);
  const query = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: () => read({ data: {} }),
    retry: false,
  });
  const [editor, setEditor] = useState<{ category: Category | null } | null>(null),
    [remove, setRemove] = useState<{ id: string; name: string; table: "categories" } | null>(null);
  return (
    <>
      <div className="admin-title">
        <div>
          <span className="eyebrow text-primary">EVERYTHING IN ITS PLACE</span>
          <h1>Your categories.</h1>
          <p>A thoughtful way to bring your collection together.</p>
        </div>
        <button className="primary-button" onClick={() => setEditor({ category: null })}>
          <Plus size={16} />
          Add category
        </button>
      </div>
      {query.isPending ? (
        <div className="loading-box">Loading your categories…</div>
      ) : query.isError ? (
        <div className="error-box">
          <p role="alert">{query.error.message}</p>
          <button className="text-link" onClick={() => void query.refetch()}>
            Try again
          </button>
        </div>
      ) : query.data.categories.length ? (
        <div className="admin-panel">
          <h2>Your collections</h2>
          <table className="admin-table">
            <thead>
              <tr>
                <th>CATEGORY</th>
                <th>DESCRIPTION</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {query.data.categories.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td className="text-muted-foreground max-w-80">{c.description || "—"}</td>
                  <td>
                    <button
                      className="text-primary"
                      aria-label={`Edit ${c.name}`}
                      onClick={() => setEditor({ category: c })}
                    >
                      Edit
                    </button>
                    <button
                      className="text-muted-foreground"
                      aria-label={`Delete ${c.name}`}
                      onClick={() => setRemove({ id: c.id, name: c.name, table: "categories" })}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-panel empty-state">
          <Shapes size={42} />
          <h2>Make room for your collection.</h2>
          <p>
            Create categories for your clothing, mugs, and mockups. Your own names, your own point
            of view.
          </p>
          <button className="primary-button" onClick={() => setEditor({ category: null })}>
            Create your first category <Plus size={15} />
          </button>
        </div>
      )}
      {editor && <CategoryEditor category={editor.category} onClose={() => setEditor(null)} />}{" "}
      {remove && <DeleteItem item={remove} onClose={() => setRemove(null)} />}
    </>
  );
}
