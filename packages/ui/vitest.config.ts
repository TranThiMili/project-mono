import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Chỉ test đơn vị (jsdom). Test story chạy ở apps/storybook.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    globals: true,
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
