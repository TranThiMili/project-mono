import { render, screen } from "@testing-library/react";
import { it, expect } from "vitest";
import { ProductCard, formatPrice } from "./product-card";

it("hiển thị tên, mô tả và giá", () => {
  render(<ProductCard product={{ id: "1", name: "Áo thun", description: "Cotton", price: 199000 }} />);
  expect(screen.getByRole("heading", { name: "Áo thun" })).toBeInTheDocument();
  expect(screen.getByText("Cotton")).toBeInTheDocument();
  expect(screen.getByText(/199\.000/)).toBeInTheDocument();
});

it("định dạng giá VND", () => {
  expect(formatPrice(1000)).toMatch(/1\.000/);
});
