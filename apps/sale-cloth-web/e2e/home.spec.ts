import { test, expect } from "@playwright/test";

test("sale-cloth-web hiển thị tiêu đề và sản phẩm thời trang", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Sale Cloth");
  await expect(page.getByRole("heading", { name: "Sale Cloth", level: 1 })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.getByRole("heading", { name: "Quần jeans" })).toBeVisible();
});
