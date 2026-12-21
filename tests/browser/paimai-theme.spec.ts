import { expect, test } from "@playwright/test";

test("Paimai shares its navy palette across the menu, trip and account views", async ({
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
  const rides = page.locator(".services-hub__card--rides");
  await expect(rides).toHaveCSS("background-color", "rgb(237, 241, 247)");
  await expect(rides.getByRole("link")).toHaveCSS(
    "background-color",
    "rgb(16, 26, 47)",
  );
  await expect(page.locator(".services-hub__card--food")).toHaveCSS(
    "background-color",
    "rgb(237, 241, 247)",
  );
  await page.goto("/paimai");
  const tile = page.locator(".dashboard-tile").first();
  await expect(tile).toHaveCSS("background-color", "rgb(237, 241, 247)");
  await expect(tile).toHaveCSS("color", "rgb(16, 26, 47)");
  await tile.focus();
  await expect(tile).toHaveCSS("outline-color", "rgb(0, 108, 175)");
  for (const path of ["/account", "/root"]) {
    await page.goto(path);
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(247, 249, 253)",
    );
    await expect(page.locator("body")).toHaveCSS("color", "rgb(16, 26, 47)");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.goto("/ridekodai");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(253, 252, 248)",
  );
  await expect(page.locator(".services-hub__demo")).toBeVisible();
});

test("Coago home stacks Paimai above RideKoDai without changing their links", async ({
  page,
}) => {
  await page.goto("/");
  const rides = page.locator(".services-hub__card--rides");
  const food = page.locator(".services-hub__card--food");
  await expect(rides).toBeVisible();
  await expect(food).toBeVisible();
  await expect(rides.getByRole("link")).toHaveAttribute("href", "/paimai");
  await expect(food.getByRole("link")).toHaveAttribute("href", "/ridekodai");

  const first = await rides.boundingBox();
  const second = await food.boundingBox();
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  expect(second!.y).toBeGreaterThanOrEqual(first!.y + first!.height);
  expect(second!.x).toBeCloseTo(first!.x, 0);
  expect(second!.width).toBeCloseTo(first!.width, 0);
});
