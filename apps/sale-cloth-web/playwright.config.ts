import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  webServer: [
    {
      command: "pnpm build && pnpm start",
      url: "http://localhost:3000",
      reuseExistingServer: true,
      timeout: 180_000,
    },
    {
      // sale-beauty-web được build sẵn nhờ turbo.json của app này
      command: "pnpm --filter sale-beauty-web start",
      url: "http://localhost:3001/beauty",
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
  use: { baseURL: "http://localhost:3000" },
});
