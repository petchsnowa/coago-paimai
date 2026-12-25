import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import MatchedGps from "../apps/web/src/MatchedGps";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete (navigator as unknown as { geolocation?: unknown }).geolocation;
});
it("starts foreground monitoring only after a deliberate click, reports loss, and stops on unmount", () => {
  let success!: () => void, failure!: (e: { code: number }) => void;
  const watch = vi.fn((ok: () => void, fail: (e: { code: number }) => void) => {
      success = ok;
      failure = fail;
      return 42;
    }),
    clear = vi.fn();
  vi.stubGlobal("isSecureContext", true);
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { watchPosition: watch, clearWatch: clear },
  });
  const spy = vi.spyOn(Storage.prototype, "setItem");
  const view = render(<MatchedGps />);
  expect(watch).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("button", { name: "เปิด GPS ระหว่างเดินทาง" }),
  );
  expect(watch).toHaveBeenCalledTimes(1);
  React.act(() => success());
  expect(screen.getByText("GPS พร้อมใช้งานบนเครื่องนี้")).toBeVisible();
  React.act(() => failure({ code: 2 }));
  expect(screen.getByRole("alert")).toHaveTextContent("GPS ไม่พร้อม");
  expect(spy).not.toHaveBeenCalled();
  view.unmount();
  expect(clear).toHaveBeenCalledWith(42);
  spy.mockRestore();
});
