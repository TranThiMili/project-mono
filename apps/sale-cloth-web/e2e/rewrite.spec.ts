import { test, expect } from "@playwright/test";

test("/beauty được rewrite sang sale-beauty-web nhưng URL giữ nguyên", async ({ page }) => {
  await page.goto("/beauty");
  await expect(page).toHaveURL("http://localhost:3000/beauty");
  await expect(page.getByRole("heading", { name: "Sale Beauty", level: 1 })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(3);
});
