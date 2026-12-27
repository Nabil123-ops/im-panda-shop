import { useStudio } from "./studio-login";
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Upload, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import { uploadImage, saveProduct, saveCategory, deleteCatalogItem } from "@/lib/catalog.functions";
import { money, productSchema, categorySchema, type Product, type Category } from "@/lib/catalog";
type VisibleProduct = Product & { image_src: string };
export function ProductEditor({
  product,
  categories,
  onClose,
}: {
  product: VisibleProduct | null;
  categories: Category[];
  onClose: () => void;
}) {
  const [name, setName] = useState(product?.name ?? ""),
    [description, setDescription] = useState(product?.description ?? ""),
    [price, setPrice] = useState(product ? String(product.price_cents / 100) : ""),
    [category, setCategory] = useState(product?.category_id ?? "none"),
    [kind, setKind] = useState(product?.kind ?? "clothing"),
    [status, setStatus] = useState(product?.status ?? "draft"),
    [featured, setFeatured] = useState(product?.featured ?? false),
    [checkout, setCheckout] = useState(product?.checkout_url ?? ""),
    [image, setImage] = useState(product?.image_url ?? ""),
    [preview, setPreview] = useState(product?.image_src ?? ""),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState("");
  const canUpload = useStudio().data?.images !== false;
  const save = useServerFn(saveProduct);
  const sendImage = useServerFn(uploadImage);
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["admin"] });
      void client.invalidateQueries({ queryKey: ["catalog"] });
      toast.success("Your product has been saved.");
      onClose();
    },
    onError: (e) => setError(e.message),
  });
  async function upload(file: File | undefined) {
    if (!file) return;
    setError("");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 10 * 1024 * 1024
    ) {
      setError("Choose a JPG, PNG, or WebP image under 10 MB.");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.set("image", file);
      const result = await sendImage({ data: form });
      setImage(result.path);
      setPreview(result.preview);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = productSchema.safeParse({
      ...(product ? { id: product.id } : {}),
      name,
      description,
      price_cents: Math.round(Number(price) * 100),
      category_id: category === "none" ? null : category,
      kind,
      status,
      featured,
      checkout_url: checkout.trim(),
      image_url: image,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the product details.");
      return;
    }
    mutation.mutate({ data: parsed.data });
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending && !uploading) onClose();
      }}
    >
      <DialogContent className="editor-sheet">
        <DialogTitle className="font-serif text-3xl font-normal">
          {product ? "Edit product" : "Add product"}
        </DialogTitle>
        <DialogDescription>
          Preview your product as you edit. Only published pieces appear in the shop.
        </DialogDescription>
        <div className="editor-grid">
          <aside className="piece-preview">
            <span className="eyebrow">Card preview</span>
            <img
              src={preview || "/art/mark.svg"}
              alt={preview ? "Product preview" : ""}
              className={preview ? "" : "placeholder"}
            />
            <h3>{name || "Product name"}</h3>
            <p>{categories.find((c) => c.id === category)?.name ?? kind}</p>
            <strong>{money(Math.round((Number(price) || 0) * 100))}</strong>
            <span className={"status-badge " + status}>{status}</span>
          </aside>
          <form className="admin-form" onSubmit={submit}>
            <label className="full">
              Product name
              <input
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Give your piece a name"
              />
            </label>
            <label className="full">
              Description
              <textarea
                maxLength={10000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Materials, sizes, file formats, and the details that matter…"
              />
            </label>
            <label>
              Price (USD)
              <input
                required
                type="number"
                min="0"
                max="1000000"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
              />
            </label>
            <label>
              Product type
              <Select value={kind} onValueChange={setKind}>
                <SelectTrigger aria-label="Product type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="clothing">Clothing</SelectItem>
                  <SelectItem value="objects">Objects</SelectItem>
                  <SelectItem value="mockups">Mockups</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label>
              Category
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger aria-label="Product category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Uncategorized</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label>
              Visibility
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger aria-label="Product visibility">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft — private</SelectItem>
                  <SelectItem disabled={!canUpload && !image} value="published">
                    Published — on storefront
                  </SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label className="full">
              Product image
              <div className="upload-zone">
                {canUpload && <strong>{preview ? "Replace photo" : "Choose a photo"}</strong>}
                {preview ? (
                  <img src={preview} alt="Product image preview" />
                ) : (
                  <Upload size={23} className="mx-auto text-muted-foreground" />
                )}
                <input
                  aria-label="Upload product image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={!canUpload || uploading || mutation.isPending}
                  onChange={(e) => void upload(e.target.files?.[0])}
                />
                <span className="text-muted-foreground text-[10px]">
                  {!canUpload
                    ? "R2 is pending. Save your product as a draft for now."
                    : uploading
                      ? "Uploading your image…"
                      : "JPG, PNG, or WebP. Up to 10 MB."}
                </span>
              </div>
            </label>
            <label className="full">
              Checkout link (optional)
              <input
                type="url"
                value={checkout}
                onChange={(e) => setCheckout(e.target.value)}
                placeholder="https://your-checkout-provider.com/…"
              />
              <span className="text-muted-foreground text-[10px]">
                Use a payment link from your provider. Sizes, shipping, licensing, and digital
                delivery are managed there.
              </span>
            </label>
            <div className="full flex justify-between items-center border-y border-border py-4">
              <div>
                <p className="text-xs">Include in the homepage edit</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Featured pieces appear when published.
                </p>
              </div>
              <Switch
                checked={featured}
                onCheckedChange={setFeatured}
                aria-label="Feature on homepage"
              />
            </div>
            {error && (
              <p role="alert" className="form-error full">
                {error}
              </p>
            )}
            <div className="full flex justify-end gap-5">
              <button
                type="button"
                className="text-link"
                disabled={mutation.isPending || uploading}
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="primary-button"
                disabled={mutation.isPending || uploading}
              >
                {mutation.isPending && <LoaderCircle size={15} className="animate-spin" />}
                {mutation.isPending ? "Saving…" : "Save product"}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export function CategoryEditor({
  category,
  onClose,
}: {
  category: Category | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name ?? ""),
    [description, setDescription] = useState(category?.description ?? ""),
    [error, setError] = useState("");
  const client = useQueryClient();
  const save = useServerFn(saveCategory);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["admin"] });
      void client.invalidateQueries({ queryKey: ["catalog"] });
      toast.success("Your category has been saved.");
      onClose();
    },
    onError: (e) => setError(e.message),
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent className="rounded-sm">
        <DialogTitle className="font-serif text-3xl font-normal">
          {category ? "Refine your category." : "Curate a category."}
        </DialogTitle>
        <DialogDescription>A thoughtful home for your products.</DialogDescription>
        <form
          className="admin-form"
          onSubmit={(e) => {
            e.preventDefault();
            const result = categorySchema.safeParse({
              ...(category ? { id: category.id } : {}),
              name,
              description,
            });
            if (!result.success) {
              setError(result.error.issues[0]?.message ?? "Please enter a category name.");
              return;
            }
            mutation.mutate({ data: result.data });
          }}
        >
          <label className="full">
            Category name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              placeholder="e.g. Everyday essentials"
            />
          </label>
          <label className="full">
            Description
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              placeholder="A few words about the collection"
            />
          </label>
          {error && (
            <p role="alert" className="form-error full">
              {error}
            </p>
          )}
          <div className="full flex justify-end gap-5">
            <button
              type="button"
              className="text-link"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save category"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function DeleteItem({
  item,
  onClose,
}: {
  item: { id: string; name: string; table: "products" | "categories" };
  onClose: () => void;
}) {
  const client = useQueryClient();
  const remove = useServerFn(deleteCatalogItem);
  const mutation = useMutation({
    mutationFn: remove,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["admin"] });
      void client.invalidateQueries({ queryKey: ["catalog"] });
      toast.success("The item has been deleted.");
      onClose();
    },
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>Delete “{item.name}”?</DialogTitle>
        <DialogDescription>
          {item.table === "products"
            ? "This product will be permanently removed from your catalog."
            : "The category will be removed. Its products will remain, uncategorized."}{" "}
          This cannot be undone.
        </DialogDescription>
        {mutation.isError && (
          <p role="alert" className="form-error">
            {mutation.error.message}
          </p>
        )}
        <div className="flex justify-end gap-5">
          <button className="text-link" disabled={mutation.isPending} onClick={onClose}>
            Keep it
          </button>
          <button
            className="primary-button bg-destructive border-destructive"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ data: { id: item.id, table: item.table } })}
          >
            {mutation.isPending ? "Deleting…" : "Delete permanently"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
