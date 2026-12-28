import { render, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ContentGuard } from "@/components/content-guard";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const covered = () => document.body.classList.contains("shop-hidden");
it("covers on reported capture shortcuts, including keyup-only Print Screen", () => {
  vi.useFakeTimers();
  render(<ContentGuard />);
  for (const event of [
    { key: "PrintScreen" },
    { key: "S", shiftKey: true, metaKey: true },
    { key: "#", code: "Digit3", metaKey: true, shiftKey: true },
    { key: "4", metaKey: true, shiftKey: true },
    { key: "S", ctrlKey: true, shiftKey: true },
  ]) {
    expect(fireEvent.keyDown(window, event)).toBe(false);
    expect(covered()).toBe(true);
    vi.advanceTimersByTime(2000);
    expect(covered()).toBe(false);
  }
  fireEvent.keyUp(window, { key: "PrintScreen" });
  expect(covered()).toBe(true);
});
it("keeps the cover during focus changes and returns to the same form", () => {
  vi.useFakeTimers();
  const view = render(
    <>
      <ContentGuard />
      <input aria-label="Address" defaultValue="Beirut" />
    </>,
  );
  const field = view.getByLabelText("Address");
  fireEvent.blur(field);
  expect(covered()).toBe(false);
  fireEvent.blur(window);
  expect(covered()).toBe(true);
  fireEvent.keyDown(window, { key: "PrintScreen" });
  vi.advanceTimersByTime(2200);
  expect(covered()).toBe(true);
  fireEvent.focus(window);
  expect(covered()).toBe(false);
  expect(field).toHaveValue("Beirut");
  expect(fireEvent.copy(field)).toBe(true);
});
it("does not reveal the page on early focus, and removes timers and handlers", () => {
  vi.useFakeTimers();
  const { unmount } = render(<ContentGuard />);
  fireEvent.keyDown(window, { key: "4", shiftKey: true });
  expect(covered()).toBe(false);
  fireEvent.keyUp(window, { key: "PrintScreen" });
  fireEvent.focus(window);
  expect(covered()).toBe(true);
  unmount();
  fireEvent.blur(window);
  expect(covered()).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});
