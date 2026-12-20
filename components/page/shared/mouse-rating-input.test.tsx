import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MouseRatingInput } from "./mouse-rating-input";

describe("MouseRatingInput", () => {
  it("supports keyboard whole-star activation and arrow key half-star stepping", () => {
    const onChange = vi.fn();
    render(<MouseRatingInput value={3} onChange={onChange} />);

    expect(screen.getByRole("group", { name: "Rating: 3.0 out of 5" })).toBeInTheDocument();

    const fourthButton = screen.getByRole("button", { name: "Set rating to 4" });
    // Keyboard activation dispatches click with detail === 0.
    fireEvent.click(fourthButton, { detail: 0, clientX: 0 });
    expect(onChange).toHaveBeenCalledWith(4);

    fireEvent.keyDown(fourthButton, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith(3.5);

    fireEvent.keyDown(fourthButton, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenCalledWith(2.5);
  });

  it("ignores pointer and keyboard interaction when disabled", () => {
    const onChange = vi.fn();
    render(<MouseRatingInput value={2} onChange={onChange} disabled />);

    const secondButton = screen.getByRole("button", { name: "Set rating to 2" });
    fireEvent.click(secondButton, { detail: 0 });
    fireEvent.keyDown(secondButton, { key: "ArrowRight" });
    expect(onChange).not.toHaveBeenCalled();
  });
});
