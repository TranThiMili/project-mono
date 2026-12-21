import type { Meta, StoryObj } from "@storybook/react-vite";
import { Header } from "./header";

const meta = {
  title: "UI/Header",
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
