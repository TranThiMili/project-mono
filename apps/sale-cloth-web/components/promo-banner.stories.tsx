import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { PromoBanner } from "./promo-banner";

const meta = {
  title: "PromoBanner",
  component: PromoBanner,
  tags: ["ai-generated"],
  args: { text: "Freeship đơn từ 500k" },
} satisfies Meta<typeof PromoBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithLink: Story = {
  args: { href: "/sale" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: /freeship/i })).toHaveAttribute("href", "/sale");
  },
};

// Màu nền #fde68a trong promo-banner.tsx phải được áp dụng thật
export const CssCheck: Story = {
  play: async ({ canvas }) => {
    const banner = canvas.getByRole("note");
    await expect(getComputedStyle(banner).backgroundColor).toBe("rgb(253, 230, 138)");
  },
};
