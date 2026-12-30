import type { Meta, StoryObj } from "@storybook/react";
import { expect } from "storybook/test";
import { ProductCard } from "./product-card";

const meta = {
  title: "ProductCard",
  component: ProductCard,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  args: {
    product: { id: "1", name: "Áo thun basic", description: "Cotton 100%", price: 199000 },
  },
} satisfies Meta<typeof ProductCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoDescription: Story = {
  args: { product: { id: "2", name: "Quần jeans", price: 399000 } },
};

// Lớp reset của Tailwind làm h2 mất độ đậm mặc định; component phải tự giữ
export const NameKeepsHeadingStyle: Story = {
  play: async ({ canvas }) => {
    const name = canvas.getByRole("heading", { level: 2 });
    await expect(getComputedStyle(name).fontSize).toBe("18px");
    await expect(getComputedStyle(name).fontWeight).toBe("700");
  },
};
