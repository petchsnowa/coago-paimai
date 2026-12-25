import React from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import MemberAccount from "../apps/web/src/MemberAccount";

afterEach(() => vi.unstubAllGlobals());
it("explains identity documents and LINE limitation to international visitors before signup", async () => {
  const fetcher = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        user: null,
        csrfToken: null,
        loginAvailable: true,
      }),
    ),
  );
  vi.stubGlobal("fetch", fetcher);
  render(<MemberAccount />);
  expect(screen.getByText(/Thai ID card or a passport/i)).toBeInTheDocument();
  expect(
    screen.getByText(/Passengers and drivers both need a camera portrait/i),
  ).toBeInTheDocument();
  expect(screen.getByText(/A LINE account is required/i)).toBeInTheDocument();
  expect(
    screen.getByText(/Do not upload real identity documents/i),
  ).toBeInTheDocument();
  expect(
    await screen.findByRole("link", { name: "เข้าสู่ระบบด้วย LINE" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "ส่งข้อมูลสมาชิกเพื่อตรวจสอบ" }),
  ).not.toBeInTheDocument();
});
