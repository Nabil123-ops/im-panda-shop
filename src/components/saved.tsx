import { Link } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";
import { Heart, X, ArrowUpRight } from "lucide-react";
import { money, type Product } from "@/lib/catalog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { toast } from "sonner";

type Saved = Pick<Product, "id" | "name" | "price_cents">;
const key = "panda:saved";
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(key) || "[]";
  } catch {
    return "[]";
  }
}
function useSaved() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  let items: Saved[] = [];
  try {
    items = JSON.parse(raw).filter(
      (p: Saved) =>
        typeof p?.id === "string" && typeof p.name === "string" && Number.isFinite(p.price_cents),
    );
  } catch {
    /* Ignore invalid local data. */
  }
  function toggle({ id, name, price_cents }: Saved) {
    const next = items.some((p) => p.id === id)
      ? items.filter((p) => p.id !== id)
      : [{ id, name, price_cents }, ...items];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(key));
    } catch {
      toast.error("Enable browser storage to save favorites.");
    }
  }
  return { items, toggle };
}
export function SaveButton({ product }: { product: Saved }) {
  const { items, toggle } = useSaved();
  const saved = items.some((p) => p.id === product.id);
  return (
    <button
      className="save icon-button glass"
      aria-label={"Save " + product.name}
      aria-pressed={saved}
      onClick={() => toggle(product)}
    >
      <Heart fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
export function SavedDialog() {
  const { items, toggle } = useSaved();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="icon-button" aria-label={"Favorites, " + items.length + " saved"}>
          <Heart />
          {items.length > 0 && <b>{items.length}</b>}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Your favorites</DialogTitle>
        <DialogDescription>
          {items.length
            ? "Saved on this device. Open a piece for current pricing and availability."
            : "Tap the heart on a piece to keep it here on this device."}
        </DialogDescription>
        {items.map((p) => (
          <div className="saved-row" key={p.id}>
            <DialogClose asChild>
              <Link to="/product/$id" params={{ id: p.id }}>
                {p.name} <ArrowUpRight size={15} />
              </Link>
            </DialogClose>
            <span>{money(p.price_cents)}</span>
            <button
              className="icon-button"
              aria-label={"Remove " + p.name}
              onClick={() => toggle(p)}
            >
              <X />
            </button>
          </div>
        ))}
        <DialogClose asChild>
          <Link className="primary-button" to="/shop">
            Browse the shop <ArrowUpRight size={17} />
          </Link>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
export function ProductCard({
  product: p,
  label,
}: {
  product: Product & { image_src: string };
  label?: string;
}) {
  return (
    <article className="product-card">
      <Link to="/product/$id" params={{ id: p.id }}>
        <div className="product-image">
          <img src={p.image_src} alt={p.name} loading="lazy" />
          <span className="glass">
            View details <ArrowUpRight size={16} />
          </span>
        </div>
        <div className="card-info">
          <h3>{p.name}</h3>
          <strong>{money(p.price_cents)}</strong>
        </div>
        <p>{label ?? p.kind}</p>
      </Link>
      <SaveButton product={p} />
    </article>
  );
}
