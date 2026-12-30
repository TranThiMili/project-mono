import type { Meta, StoryObj } from "@storybook/react";
import { expect } from "storybook/test";
import { Header } from "./header";

const meta = {
  title: "Header",
  component: Header,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: { title: "Sale Shop", tagline: "Giảm giá mỗi ngày" },
  argTypes: { color: { control: "color" } },
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Cloth: Story = { args: { title: "Sale Cloth", color: "#1e3a8a" } };
export const Beauty: Story = { args: { title: "Sale Beauty", color: "#9d174d" } };
export const NoTagline: Story = { args: { tagline: undefined } };

// Lớp reset của Tailwind đưa h1 về cỡ chữ của thân trang; component phải giữ cỡ và độ đậm của riêng nó
export const TitleKeepsHeadingStyle: Story = {
  play: async ({ canvas }) => {
    const title = canvas.getByRole("heading", { level: 1 });
    await expect(getComputedStyle(title).fontSize).toBe("32px");
    await expect(getComputedStyle(title).fontWeight).toBe("700");
  },
};
