import { defineMain } from "@storybook/react-vite/node";

export default defineMain({
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
  framework: "@storybook/react-vite",
  // Gộp Storybook của hai app vào thanh bên. Khi deploy, đổi url sang địa chỉ thật.
  refs: {
    cloth: { title: "Sale Cloth", url: "http://localhost:6007" },
    beauty: { title: "Sale Beauty", url: "http://localhost:6008" },
  },
});
