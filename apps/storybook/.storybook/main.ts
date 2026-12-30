import { defineMain } from "@storybook/nextjs-vite/node";
import { dirname } from "path";
import { fileURLToPath } from "url";

/** Lấy đường dẫn tuyệt đối của package (cần trong monorepo). */
function getAbsolutePath(value: string) {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

export default defineMain({
  // Một Storybook cho cả monorepo: mỗi thư mục là một nhóm trên thanh bên
  stories: [
    { directory: "../../../packages/ui/src", files: "**/*.stories.@(ts|tsx)", titlePrefix: "UI" },
    { directory: "../../sale-cloth-web/components", files: "**/*.stories.@(ts|tsx)", titlePrefix: "Sale Cloth" },
    { directory: "../../sale-beauty-web/components", files: "**/*.stories.@(ts|tsx)", titlePrefix: "Sale Beauty" },
  ],
  addons: [
    getAbsolutePath("@storybook/addon-vitest"),
    getAbsolutePath("@storybook/addon-a11y"),
    getAbsolutePath("@storybook/addon-docs"),
  ],
  framework: getAbsolutePath("@storybook/nextjs-vite"),
});
