import { test, expect } from "@playwright/test";
test("Paimai separates search, wanted and driver posting on desktop/mobile", async ({
  page,
}) => {
  await page.route("**/api/**", (r) => {
    const path = new URL(r.request().url()).pathname;
    return r.fulfill({
      json: path.endsWith("/auth/me")
        ? { user: null, csrfToken: null, loginAvailable: true }
        : path.includes("/wanted")
          ? { posts: [], nextCursor: null }
          : { trips: [], nextCursor: null },
    });
  });
  await page.goto("/paimai");
  await expect(
    page.getByRole("heading", { name: "วันนี้จะไปที่ไหน" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "ประกาศหารถร่วมทาง" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: /กระดานประกาศหารถร่วมทาง/ }).click();
  await expect(page).toHaveURL(/\/paimai\/announcements$/);
  await expect(
    page.getByRole("heading", { name: "ประกาศหารถร่วมทาง" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "วันนี้จะไปที่ไหน" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "กลับไปหารถ" }).click();
  await expect(page).toHaveURL(/\/paimai#find-trips$/);
  await page
    .getByRole("link", { name: /แชร์ที่นั่งรถ เปิดที่นั่งว่าง/ })
    .click();
  await expect(page).toHaveURL(/\/paimai\/post$/);
  await expect(
    page.getByRole("heading", { name: "แชร์ที่นั่งรถ", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("กรุณาเข้าสู่ระบบก่อนแชร์ที่นั่งรถ"),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
