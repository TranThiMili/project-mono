import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProductCard } from "./product-card";

const meta = {
  title: "UI/ProductCard",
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
