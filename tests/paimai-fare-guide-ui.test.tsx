import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FareGuideNotice, useFareGuide } from "../apps/web/src/FareGuide";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function Demo({ amount = 15100 }: { amount?: number }) {
  const result = useFareGuide(
    "originProvince=เชียงใหม่&destinationProvince=แม่ฮ่องสอน&pickupPoint=สถานี&dropoffPoint=ปาย&departureAt=2030-01-02T03:30:00Z",
    true,
  );
  return <FareGuideNotice result={result} contributionSatang={amount} />;
}
it("shows verified per-person guide and explicit over-cap warning", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        required: true,
        guide: {
          id: "test",
          fareSatang: 15000,
          sourceName: "ข้อมูลทดสอบ",
          sourceUrl: "https://example.test",
          verifiedDate: "2030-01-01",
          validThrough: "2030-01-03",
        },
      }),
    ),
  );
  render(<Demo />);
  expect(await screen.findByText(/150\.00 บาท\/คน/)).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent("เกินเพดาน");
});
it("does not display a guessed price when the server has no guide", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ required: true, guide: null })),
  );
  render(<Demo />);
  expect(
    await screen.findByText(/ยังไม่มีราคาอ้างอิงที่ตรวจสอบได้/),
  ).toBeVisible();
});
