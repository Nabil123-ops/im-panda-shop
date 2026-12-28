import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, Plus, Minus, ArrowUpRight, Check } from "lucide-react";
import { toast } from "sonner";
import { money, type Product } from "@/lib/catalog";
import { readOrderNumber, saveOrderNumber } from "@/lib/catalog.functions";
import { orderLink, phoneDigits } from "@/lib/whatsapp";

function useOrderNumber() {
  const read = useServerFn(readOrderNumber);
  return useQuery({
    queryKey: ["whatsapp-number"],
    queryFn: () => read(),
    retry: 1,
    refetchOnWindowFocus: true,
  });
}
export function CheckoutSettings() {
  const configured = useOrderNumber();
  const client = useQueryClient();
  const save = useServerFn(saveOrderNumber);
  const [entry, setEntry] = useState<string | null>(null);
  const current = configured.data ? "+" + configured.data : "";
  const value = entry ?? current;
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: (phone) => {
      client.setQueryData(["whatsapp-number"], phone);
      setEntry(null);
      toast.success(phone ? "WhatsApp checkout is active." : "WhatsApp orders paused.");
    },
  });
  return (
    <section className="wa-settings admin-panel">
      <div className="wa-mark">
        <MessageCircle size={23} />
      </div>
      <div>
        <h2>
          WhatsApp checkout{" "}
          {configured.data && (
            <span>
              <Check size={14} /> Active
            </span>
          )}
        </h2>
        <p>
          Enter the business number with its country code. Shoppers will see this number when they
          order.
        </p>
        {configured.isError ? (
          <button className="text-link" onClick={() => void configured.refetch()}>
            Retry loading checkout
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (value.trim() && !phoneDigits(value)) {
                toast.error("Include the country code and 8–15 digits.");
                return;
              }
              mutation.mutate({ data: { phone: value } });
            }}
          >
            <input
              type="tel"
              aria-label="WhatsApp order number"
              autoComplete="tel"
              required
              maxLength={35}
              placeholder="+961 …"
              disabled={configured.isPending || mutation.isPending}
              value={value}
              onChange={(e) => setEntry(e.target.value)}
            />
            <button
              className="primary-button"
              disabled={
                mutation.isPending || configured.isPending || !value.trim() || value === current
              }
            >
              {mutation.isPending ? "Saving…" : "Save number"}
            </button>
            {configured.data && (
              <button
                type="button"
                className="text-link"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ data: { phone: "" } })}
              >
                Pause orders
              </button>
            )}
          </form>
        )}
        {mutation.isError && (
          <p role="alert">Couldn’t save the number. Check the format and try again.</p>
        )}
      </div>
    </section>
  );
}
export function WhatsAppCheckout({ product }: { product: Product }) {
  const configured = useOrderNumber();
  const [qty, setQty] = useState(1);
  const link = orderLink(configured.data ?? "", product, qty);
  if (configured.isPending)
    return (
      <div aria-live="polite" className="unavailable">
        Checking availability…
      </div>
    );
  if (configured.isError)
    return (
      <div className="unavailable">
        Checkout couldn’t load.{" "}
        <button className="text-link" onClick={() => void configured.refetch()}>
          Retry
        </button>
      </div>
    );
  if (!link) return <div className="unavailable">WhatsApp orders are currently paused.</div>;
  return (
    <>
      <div className="wa-count">
        <div role="group" aria-label="Quantity">
          <button
            aria-label="Decrease quantity"
            disabled={qty === 1}
            onClick={() => setQty(qty - 1)}
          >
            <Minus size={16} />
          </button>
          <output>{qty}</output>
          <button
            aria-label="Increase quantity"
            disabled={qty >= 99}
            onClick={() => setQty(qty + 1)}
          >
            <Plus size={16} />
          </button>
        </div>
        <span aria-live="polite">
          Subtotal <strong>{money(qty * product.price_cents)}</strong>
        </span>
      </div>
      <div className="purchase-panel">
        <a href={link} rel="noreferrer noopener" className="primary-button wa-order">
          <span>
            <MessageCircle size={21} />
            Order on WhatsApp
          </span>
          <ArrowUpRight size={20} />
        </a>
      </div>
      <p className="wa-help">
        Review your message in WhatsApp, then tap Send. We’ll confirm the total and payment details
        in chat.
      </p>
    </>
  );
}
