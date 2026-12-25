import React from "react";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import LocationAccess from "../apps/web/src/LocationAccess";
import RideRequestsPanel from "../apps/web/src/RideRequestsPanel";
const id = "123e4567-e89b-42d3-a456-426614174002";
const trip = {
  id: "123e4567-e89b-42d3-a456-426614174001",
  originProvince: "กรุงเทพมหานคร",
  destinationProvince: "เชียงใหม่",
  departureAt: "2030-01-02T03:30:00.000Z",
  seats: 3,
  vehicleModel: "Test car",
  vehicleColor: "ขาว",
  contributionSatang: 10025,
};
const fixture = {
  id,
  status: "pending",
  seatsRequested: 1,
  decidedAt: null,
  rejectionReason: null,
  offeredTrip: {
    ...trip,
    pickupPoint: "Station A",
    dropoffPoint: "Station B",
    luggageNotes: "",
    conditions: "",
  },
  passengerName: "Passenger tester",
  tripChanged: false,
  createdAt: "2026-12-25T00:00:00.000Z",
  updatedAt: "2026-12-25T00:00:00.000Z",
  trip: { ...trip, status: "active" },
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete (navigator as unknown as { geolocation?: unknown }).geolocation;
});
function setup() {
  const get = vi.fn((_ok, fail) => fail({ code: 1 }));
  vi.stubGlobal("isSecureContext", true);
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition: get },
  });
  const fetch = vi.fn(async (_url: string, init?: RequestInit) =>
    init?.method === "POST"
      ? Response.json({
          request: {
            ...fixture,
            status: "accepted",
            decidedAt: "2026-12-25T00:00:00.000Z",
          },
        })
      : Response.json({ requests: [fixture], nextCursor: null }),
  );
  vi.stubGlobal("fetch", fetch);
  render(
    <LocationAccess>
      <RideRequestsPanel
        account={{
          user: {
            id: "123e4567-e89b-42d3-a456-426614174000",
            displayName: "Driver tester",
          },
          csrfToken: "b".repeat(64),
          loginAvailable: true,
        }}
        revision={0}
        onChange={() => {}}
      />
    </LocationAccess>,
  );
  return { get, fetch };
}
it("blocks driver acceptance without fresh location and permits retry after permission", async () => {
  const { get, fetch } = setup();
  fireEvent.click(screen.getByRole("button", { name: "คำขอที่เข้ามา" }));
  fireEvent.click(
    await screen.findByRole("button", {
      name: "ตอบรับ 1 ที่นั่ง",
    }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "ยืนยันตอบรับ 1 ที่นั่ง" }),
  );
  await screen.findByRole("alert");
  expect(get).toHaveBeenCalledTimes(1);
  expect(
    fetch.mock.calls.filter(([, init]) => init?.method === "POST"),
  ).toHaveLength(0);
  get.mockImplementation((ok) =>
    ok({ coords: { latitude: 13.7, longitude: 100.5 } }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "ยืนยันตอบรับ 1 ที่นั่ง" }),
  );
  await waitFor(() =>
    expect(
      fetch.mock.calls.filter(([, init]) => init?.method === "POST"),
    ).toHaveLength(1),
  );
});
it("does not require location to reject a request", async () => {
  const { get, fetch } = setup();
  fireEvent.click(screen.getByRole("button", { name: "คำขอที่เข้ามา" }));
  fireEvent.click(await screen.findByRole("button", { name: "ปฏิเสธคำขอ" }));
  fireEvent.click(screen.getByRole("button", { name: "ยืนยันปฏิเสธ" }));
  await waitFor(() =>
    expect(
      fetch.mock.calls.filter(([, init]) => init?.method === "POST"),
    ).toHaveLength(1),
  );
  expect(get).not.toHaveBeenCalled();
});
