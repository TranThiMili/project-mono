import { render, screen, fireEvent } from "@testing-library/react";
import { vi, it, expect } from "vitest";
import { Button } from "./button";

it("gọi onClick khi bấm", () => {
  const fn = vi.fn();
  render(<Button onClick={fn}>Bấm</Button>);
  fireEvent.click(screen.getByText("Bấm"));
  expect(fn).toHaveBeenCalledOnce();
});
