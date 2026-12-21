import { render, screen } from "@testing-library/react";
import { it, expect } from "vitest";
import { Header } from "./header";

it("hiển thị tiêu đề và khẩu hiệu", () => {
  render(<Header title="Shop" tagline="Giảm giá" />);
  expect(screen.getByRole("heading", { name: "Shop" })).toBeInTheDocument();
  expect(screen.getByText("Giảm giá")).toBeInTheDocument();
});
