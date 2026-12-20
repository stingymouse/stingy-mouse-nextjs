import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import GlobalError from "./global-error";

describe("GlobalError", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders fallback UI, logs the error, and calls retry when clicked", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();

    render(<GlobalError error={new Error("Root layout crash")} retry={retry} />);

    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Home" })).toHaveAttribute("href", "/home");

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("falls back to reset when retry is not provided", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const reset = vi.fn();

    render(<GlobalError error="boom" reset={reset} />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
