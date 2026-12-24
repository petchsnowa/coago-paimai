import { test, expect } from "@playwright/test";

const tripId = "123e4567-e89b-42d3-a456-426614174001";
const trip = {
  id: tripId,
  originProvince: "แม่ฮ่องสอน",
  destinationProvince: "กรุงเทพมหานคร",
  departureAt: "2030-01-02T03:30:00.000Z",
  seats: 2,
  vehicleModel: "Synthetic car",
  vehicleColor: "ขาว",
  contributionSatang: 20000,
};
for (const outcome of ["success", "full", "cancelled"] as const) {
  test(`restores Pai selection after synthetic LINE ${outcome}`, async ({
    page,
  }) => {
    let authenticated = false,
      returned = false,
      detailReads = 0,
      requestWrites = 0;
    await page.route("**/api/**", async (r) => {
      const req = r.request(),
        path = new URL(req.url()).pathname;
      if (path === "/api/auth/line/start") {
        returned = true;
        authenticated = outcome !== "cancelled";
        return r.fulfill({
          status: 302,
          headers: {
            location:
              outcome === "cancelled" ? "/paimai?auth=failed" : "/paimai",
          },
        });
      }
      if (path === "/api/auth/me")
        return r.fulfill({
          json: {
            user: authenticated
              ? {
                  id: "123e4567-e89b-42d3-a456-426614174000",
                  displayName: "Synthetic passenger",
                }
              : null,
            csrfToken: authenticated ? "a".repeat(64) : null,
            loginAvailable: true,
          },
        });
      if (path === "/api/discovery/trips/" + tripId) {
        detailReads++;
        if (returned && outcome === "full")
          return r.fulfill({ status: 404, json: { error: "trip_not_found" } });
        return r.fulfill({
          json: {
            trip: {
              ...trip,
              seats: returned ? 1 : 2,
              pickupPoint: "ปาย / Pai (TEST ONLY)",
              dropoffPoint: "TEST B",
              luggageNotes: "",
              conditions: "",
            },
          },
        });
      }
      if (path === "/api/discovery/trips/upcoming")
        return r.fulfill({
          json: {
            trips: returned && outcome === "full" ? [] : [trip],
            nextCursor: null,
          },
        });
      if (path === "/api/discovery/trips/activity")
        return r.fulfill({
          json: {
            updatedAt: new Date().toISOString(),
            totals: { trips: 0, vehicles: 0, seats: 0, pendingRequests: 0 },
            destinations: [],
          },
        });
      if (path.startsWith("/api/ride-requests")) {
        if (req.method() !== "GET") requestWrites++;
        return r.fulfill({
          json: path.includes("/for-trip/")
            ? { isOwner: false, canRequest: true, request: null }
            : { requests: [], nextCursor: null },
        });
      }
      if (path.startsWith("/api/trips"))
        return r.fulfill({ json: { trips: [], nextCursor: null } });
      return r.fulfill({ status: 404, json: { error: "not_found" } });
    });
    await page.goto("/paimai");
    await page
      .getByRole("button", { name: /^ดูรายละเอียดเที่ยว/ })
      .first()
      .click();
    const dialog = page.getByRole("dialog", {
      name: "รายละเอียดเที่ยวเดินทาง",
    });
    await expect(dialog).toContainText("ปาย / Pai (TEST ONLY)");
    await expect(dialog).toContainText("A LINE account is required");
    await dialog.getByRole("link", { name: "เข้าสู่ระบบเพื่อส่งคำขอ" }).click();
    if (outcome === "full") {
      await expect(dialog).toContainText("ที่นั่งเต็ม");
      await expect(
        dialog.getByRole("button", { name: "ส่งคำขอร่วมเดินทาง 1 ที่นั่ง" }),
      ).toHaveCount(0);
    } else if (outcome === "cancelled") {
      await expect(dialog).toContainText("Sign-in was not completed");
      await expect(
        dialog.getByRole("link", { name: "เข้าสู่ระบบเพื่อส่งคำขอ" }),
      ).toBeVisible();
    } else {
      await expect(dialog).toContainText("ปาย / Pai (TEST ONLY)");
      await expect(
        dialog.locator("dd").getByText("1 ที่นั่ง", { exact: true }),
      ).toBeVisible();
      await expect(
        dialog.getByRole("button", { name: "ส่งคำขอร่วมเดินทาง 1 ที่นั่ง" }),
      ).toBeVisible();
    }
    expect(detailReads).toBe(2);
    expect(requestWrites).toBe(0);
    expect(
      await page.evaluate(() =>
        sessionStorage.getItem("paimai:resume-trip:v1"),
      ),
    ).toBeNull();
  });
}
