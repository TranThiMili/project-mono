import { test, expect } from "@playwright/test";

test("sale-beauty-web hiển thị tiêu đề và sản phẩm mỹ phẩm", async ({ page }) => {
  await page.goto("/beauty");
  await expect(page).toHaveTitle("Sale Beauty");
  await expect(page.getByRole("heading", { name: "Sale Beauty", level: 1 })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.getByRole("heading", { name: "Son môi matte" })).toBeVisible();
});
