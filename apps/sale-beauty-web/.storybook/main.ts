import { defineMain } from "@storybook/nextjs-vite/node";
import { dirname } from "path";
import { fileURLToPath } from "url";

/** Lấy đường dẫn tuyệt đối của package (cần trong monorepo). */
function getAbsolutePath(value: string) {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

export default defineMain({
  stories: ["../components/**/*.stories.@(ts|tsx)"],
  addons: [
    getAbsolutePath("@storybook/addon-vitest"),
    getAbsolutePath("@storybook/addon-a11y"),
    getAbsolutePath("@storybook/addon-docs"),
  ],
  framework: getAbsolutePath("@storybook/nextjs-vite"),
  staticDirs: ["../public"],
});
