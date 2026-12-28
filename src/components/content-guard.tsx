import { useEffect } from "react";

export function ContentGuard() {
  useEffect(() => {
    const editable = (e: Event) =>
      e.target instanceof Element &&
      e.target.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]');
    function discourage(e: Event) {
      if (!editable(e)) e.preventDefault();
    }
    function keys(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "p" || key === "s" || (!editable(e) && ["c", "x", "a"].includes(key)))
        e.preventDefault();
    }
    function visibility() {
      document.body.classList.toggle("shop-hidden", document.hidden);
    }
    const events = ["contextmenu", "dragstart", "copy", "cut", "selectstart"];
    events.forEach((name) => document.addEventListener(name, discourage, true));
    document.addEventListener("keydown", keys, true);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      events.forEach((name) => document.removeEventListener(name, discourage, true));
      document.removeEventListener("keydown", keys, true);
      document.removeEventListener("visibilitychange", visibility);
      document.body.classList.remove("shop-hidden");
    };
  }, []);
  return null;
}
