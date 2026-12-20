import React from "react";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import App from "../apps/web/src/App";

it("keeps the Coago homepage a service menu without loading travel data", () => {
  window.history.replaceState({}, "", "/");
  const fetch = vi.fn(async () =>
    Response.json({ user: null, csrfToken: null, loginAvailable: false }),
  );
  vi.stubGlobal("fetch", fetch);
  try {
    render(<App />);
    expect(screen.getByRole("link", { name: "เข้า Paimai" })).toHaveAttribute(
      "href",
      "/paimai",
    );
    expect(
      screen.queryByRole("navigation", { name: "ทางลัดการใช้บริการ" }),
    ).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
