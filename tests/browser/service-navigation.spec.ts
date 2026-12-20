import { expect, test } from "@playwright/test";

test("Coago service menu leads to the six Paimai shortcuts", async ({
  page,
}) => {
  await page.route("**/api/**", (route) =>
    route.fulfill({
      json: route.request().url().endsWith("/api/auth/me")
        ? { user: null, csrfToken: null, loginAvailable: true }
        : { trips: [], nextCursor: null },
    }),
  );
  await page.goto("/");
  const shortcuts = page.getByRole("navigation", {
    name: "ทางลัดการใช้บริการ",
  });
  await expect(shortcuts).toHaveCount(0);
  await page.locator(".services-hub__card--rides").getByRole("link").click();
  await expect(page).toHaveURL(/\/paimai$/);
  await expect(shortcuts.getByRole("link")).toHaveCount(6);
  await expect(page.locator(".services-hub")).toHaveCount(0);
  await expect(
    shortcuts.getByRole("link", { name: /ข้อมูลสมาชิก/ }),
  ).toHaveAttribute("href", "/account");
  await page.goto("/#my-journeys");
  await expect(page).toHaveURL(/\/paimai#my-journeys$/);
  await expect(shortcuts).toBeVisible();
  await page.getByRole("link", { name: /COAGO/ }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(shortcuts).toHaveCount(0);
});
