import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import App from "../apps/web/src/App";

const mockFetch = () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("/api/auth/me"))
        return Response.json({
          user: null,
          csrfToken: null,
          loginAvailable: true,
        });
      if (url.includes("/api/discovery/wanted"))
        return Response.json({ posts: [], nextCursor: null });
      return Response.json({ trips: [], nextCursor: null });
    }),
  );
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  window.history.replaceState({}, "", "/");
});
it("keeps search separate from wanted announcements and links to their own page", async () => {
  mockFetch();
  window.history.replaceState({}, "", "/paimai");
  render(<App />);
  await waitFor(() =>
    expect(
      screen.getByRole("heading", { name: "วันนี้จะไปที่ไหน" }),
    ).toBeVisible(),
  );
  expect(
    screen.queryByRole("heading", { name: "ประกาศหารถร่วมทาง" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "ประกาศหารถ" })).toHaveAttribute(
    "href",
    "/paimai/announcements",
  );
});
it("shows only the announcements view on its direct URL with a return to search", async () => {
  mockFetch();
  window.history.replaceState({}, "", "/paimai/announcements");
  render(<App />);
  await screen.findByRole("heading", { name: "ประกาศหารถร่วมทาง" });
  expect(
    screen.queryByRole("heading", { name: "วันนี้จะไปที่ไหน" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "กลับไปหารถ" })).toHaveAttribute(
    "href",
    "/paimai#find-trips",
  );
});
it("preserves the legacy LINE rich-menu announcement anchor", async () => {
  mockFetch();
  window.history.replaceState({}, "", "/paimai#wanted-board");
  render(<App />);
  await screen.findByRole("heading", { name: "ประกาศหารถร่วมทาง" });
  expect(
    screen.queryByRole("heading", { name: "วันนี้จะไปที่ไหน" }),
  ).not.toBeInTheDocument();
});
it("opens a separate driver post view for a guest without exposing the form", async () => {
  mockFetch();
  window.history.replaceState({}, "", "/paimai/post");
  render(<App />);
  await screen.findByRole("heading", { name: "แชร์ที่นั่งรถ" });
  expect(
    screen.queryByRole("heading", { name: "วันนี้จะไปที่ไหน" }),
  ).not.toBeInTheDocument();
  expect(screen.getByText("กรุณาเข้าสู่ระบบก่อนแชร์ที่นั่งรถ")).toBeVisible();
});

it("shows an explicit GPS prerequisite on the first Paimai screen when required", async () => {
  vi.stubEnv("VITE_LOCATION_REQUIRED", "true");
  mockFetch();
  window.history.replaceState({}, "", "/paimai");
  render(<App />);
  expect(
    await screen.findByRole("button", { name: "เปิด GPS เพื่อใช้งาน" }),
  ).toBeVisible();
  vi.unstubAllEnvs();
});
