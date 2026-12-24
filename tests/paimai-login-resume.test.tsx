import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import SearchTrips from "../apps/web/src/SearchTrips";
import RideRequestAction from "../apps/web/src/RideRequestAction";
import type { AuthState } from "@coago/contracts";

const tripId = "123e4567-e89b-42d3-a456-426614174001";
const account: AuthState = {
  user: {
    id: "123e4567-e89b-42d3-a456-426614174000",
    displayName: "Synthetic",
  },
  csrfToken: "a".repeat(64),
  loginAvailable: true,
};
const guest: AuthState = { user: null, csrfToken: null, loginAvailable: true };
const trip = {
  id: tripId,
  originProvince: "แม่ฮ่องสอน",
  destinationProvince: "กรุงเทพมหานคร",
  departureAt: "2030-01-02T03:30:00.000Z",
  seats: 1,
  vehicleModel: "Test car",
  vehicleColor: "ขาว",
  contributionSatang: 10025,
  pickupPoint: "Pai (TEST ONLY)",
  dropoffPoint: "TEST B",
  luggageNotes: "",
  conditions: "",
};
const key = "paimai:resume-trip:v1";
function saved(id = tripId, expiresAt = Date.now() + 60000) {
  sessionStorage.setItem(key, JSON.stringify({ id, expiresAt }));
}
function fakeApi(missing = false) {
  const f = vi.fn(async (url: string, _init?: RequestInit) => {
    void _init;
    if (url === "/api/discovery/trips/upcoming")
      return new Response(JSON.stringify({ trips: [], nextCursor: null }));
    if (url === "/api/discovery/trips/" + tripId)
      return missing
        ? new Response("{}", { status: 404 })
        : new Response(JSON.stringify({ trip }));
    if (url === "/api/ride-requests/for-trip/" + tripId)
      return new Response(
        JSON.stringify({ isOwner: false, canRequest: true, request: null }),
      );
    throw new Error("Unexpected API");
  });
  vi.stubGlobal("fetch", f);
  return f;
}
beforeEach(() => {
  sessionStorage.clear();
  window.history.replaceState({}, "", "/paimai");
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
  });
});
afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it("remembers the selected trip before LINE and clarifies the pilot for foreign visitors", () => {
  render(
    <RideRequestAction account={guest} tripId={tripId} onChange={() => {}} />,
  );
  expect(screen.getByText(/LINE account is required/i)).toBeInTheDocument();
  const link = screen.getByRole("link", { name: "เข้าสู่ระบบเพื่อส่งคำขอ" });
  expect(link).toHaveAttribute("href", "/api/auth/line/start");
  fireEvent.click(link);
  expect(JSON.parse(sessionStorage.getItem(key) ?? "{}").id).toBe(tripId);
});
it("restores the selected trip after login, retrieves current availability, never posts automatically", async () => {
  saved();
  const fetcher = fakeApi();
  const { rerender } = render(<SearchTrips account={null} />);
  rerender(<SearchTrips account={account} />);
  await screen.findByText("Pai (TEST ONLY)");
  await screen.findByRole("button", { name: "ส่งคำขอร่วมเดินทาง 1 ที่นั่ง" });
  expect(fetcher).toHaveBeenCalledWith(
    "/api/discovery/trips/" + tripId,
    expect.anything(),
  );
  expect(fetcher).toHaveBeenCalledWith(
    "/api/ride-requests/for-trip/" + tripId,
    expect.anything(),
  );
  expect(fetcher.mock.calls.some(([, init]) => init?.method === "POST")).toBe(
    false,
  );
  expect(sessionStorage.getItem(key)).toBeNull();
});
it("shows search recovery when the previously selected trip became unavailable", async () => {
  saved();
  const fetcher = fakeApi(true);
  render(<SearchTrips account={account} />);
  await screen.findByText(/เที่ยวนี้ปิดประกาศหรือออกเดินทางแล้ว/);
  expect(
    screen.queryByRole("button", { name: "ส่งคำขอร่วมเดินทาง 1 ที่นั่ง" }),
  ).not.toBeInTheDocument();
  expect(
    fetcher.mock.calls.some(([url]) => url.includes("/api/ride-requests")),
  ).toBe(false);
});
it("restores the chosen trip on a cancelled login, but does not submit or reopen twice", async () => {
  saved();
  window.history.replaceState({}, "", "/paimai?auth=failed");
  const fetcher = fakeApi();
  render(<SearchTrips account={guest} />);
  await screen.findByText("Pai (TEST ONLY)");
  expect(screen.getByText(/Sign-in was not completed/i)).toBeInTheDocument();
  expect(
    fetcher.mock.calls.some(([url]) => url.includes("/api/ride-requests")),
  ).toBe(false);
  expect(sessionStorage.getItem(key)).toBeNull();
});
it.each([
  ["invalid-id", Date.now() + 60000],
  [tripId, Date.now() - 1],
])("clears invalid or expired selection", async (id, expiresAt) => {
  saved(id, expiresAt);
  const fetcher = fakeApi();
  render(<SearchTrips account={account} />);
  await waitFor(() => expect(sessionStorage.getItem(key)).toBeNull());
  expect(
    fetcher.mock.calls.some(([url]) => url !== "/api/discovery/trips/upcoming"),
  ).toBe(false);
});

it("does not lose the selected trip during React StrictMode initial mount", async () => {
  saved();
  fakeApi();
  render(
    <React.StrictMode>
      <SearchTrips account={account} />
    </React.StrictMode>,
  );
  await screen.findByText("Pai (TEST ONLY)");
  await screen.findByRole("button", { name: "ส่งคำขอร่วมเดินทาง 1 ที่นั่ง" });
  expect(sessionStorage.getItem(key)).toBeNull();
});
