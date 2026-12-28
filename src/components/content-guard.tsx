import { useEffect } from "react";

// The OS can capture the screen without sending a keyboard event to the page.
function captureShortcut(event: KeyboardEvent) {
  if (event.key === "PrintScreen" || event.code === "PrintScreen") return true;
  if (!event.shiftKey) return false;
  if (event.metaKey && (/^Digit[3456]$/.test(event.code) || /^[3456]$/.test(event.key)))
    return true;
  return (
    (event.metaKey || event.ctrlKey) && (event.code === "KeyS" || event.key.toLowerCase() === "s")
  );
}

export function ContentGuard() {
  useEffect(() => {
    const editable = (e: Event) =>
      e.target instanceof Element &&
      e.target.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]');
    function discourage(e: Event) {
      if (!editable(e)) e.preventDefault();
    }
    let unfocused = false;
    let timer: number | undefined;
    function syncCover() {
      document.body.classList.toggle(
        "shop-hidden",
        document.hidden || unfocused || timer !== undefined,
      );
    }
    function leave() {
      unfocused = true;
      syncCover();
    }
    function resume() {
      unfocused = false;
      syncCover();
    }
    function capture(e: KeyboardEvent) {
      if (!captureShortcut(e)) return;
      e.preventDefault();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = undefined;
        syncCover();
      }, 2000);
      syncCover();
    }
    function keys(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "p" || key === "s" || (!editable(e) && ["c", "x", "a"].includes(key)))
        e.preventDefault();
    }
    const events = ["contextmenu", "dragstart", "copy", "cut", "selectstart"];
    events.forEach((name) => document.addEventListener(name, discourage, true));
    document.addEventListener("keydown", keys, true);
    // Some browsers only report Print Screen on key release.
    window.addEventListener("keydown", capture, true);
    window.addEventListener("keyup", capture, true);
    window.addEventListener("blur", leave);
    window.addEventListener("focus", resume);
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", syncCover);
    syncCover();
    return () => {
      events.forEach((name) => document.removeEventListener(name, discourage, true));
      document.removeEventListener("keydown", keys, true);
      window.removeEventListener("keydown", capture, true);
      window.removeEventListener("keyup", capture, true);
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", resume);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", syncCover);
      window.clearTimeout(timer);
      document.body.classList.remove("shop-hidden");
    };
  }, []);
  return null;
}
