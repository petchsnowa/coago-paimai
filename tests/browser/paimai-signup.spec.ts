import { expect, test } from "@playwright/test";

test("LINE cancellation returns to Paimai and allows another attempt", async ({
  page,
}) => {
  let attempts = 0;
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/auth/line/start") {
      attempts++;
      return route.fulfill({
        status: 302,
        headers: { location: attempts === 1 ? "/paimai?auth=failed" : "/paimai" },
      });
    }
    return route.fulfill({
      json:
        path === "/api/auth/me"
          ? {
              user:
                attempts < 2
                  ? null
                  : {
                      id: "11111111-1111-4111-8111-111111111111",
                      displayName: "สมาชิกจำลอง",
                    },
              csrfToken: attempts < 2 ? null : "a".repeat(64),
              loginAvailable: true,
            }
          : { trips: [], nextCursor: null },
    });
  });

  const signIn = page.getByRole("link", { name: "เข้าสู่ระบบด้วย LINE" });
  const account = page.locator("#my-account");
  const menu = page.getByRole("button", { name: /^เมนู/ });
  async function revealAccount() {
    await expect(account).toBeAttached();
    if (await menu.isVisible()) {
      if ((await menu.getAttribute("aria-expanded")) === "false") {
        await menu.click();
      }
    }
    if ((await account.getAttribute("open")) === null) {
      await account.locator("summary").click();
    }
  }

  await page.goto("/paimai");
  await revealAccount();
  await signIn.click();
  await expect(page).toHaveURL(/\/paimai\?auth=failed$/);
  await expect(account.getByRole("alert")).toBeVisible();
  await expect(account.getByRole("alert")).toHaveText(
    "เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง",
  );
  await expect(account.getByText("สวัสดี สมาชิกจำลอง")).toHaveCount(0);
  await signIn.click();
  await expect(page).toHaveURL(/\/paimai$/);
  await revealAccount();
  await expect(account.getByText("สวัสดี สมาชิกจำลอง")).toBeVisible();
  await expect(account.getByRole("alert")).toHaveCount(0);
  expect(attempts).toBe(2);
});
