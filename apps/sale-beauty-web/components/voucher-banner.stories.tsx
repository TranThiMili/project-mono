import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { VoucherBanner } from "./voucher-banner";

const meta = {
  title: "VoucherBanner",
  component: VoucherBanner,
  tags: ["ai-generated"],
  args: { code: "BEAUTY10", discount: 10 },
} satisfies Meta<typeof VoucherBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText(args.code)).toBeVisible();
  },
};

export const BigDiscount: Story = { args: { code: "VIP30", discount: 30 } };

// Màu nền #fbcfe8 trong voucher-banner.tsx phải được áp dụng thật
export const CssCheck: Story = {
  play: async ({ canvas }) => {
    const banner = canvas.getByRole("note");
    await expect(getComputedStyle(banner).backgroundColor).toBe("rgb(251, 207, 232)");
  },
};
