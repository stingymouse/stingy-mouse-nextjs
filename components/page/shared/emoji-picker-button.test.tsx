import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en" }),
}));

import { EmojiPickerButton } from "@/components/page/shared/emoji-picker-button";

describe("EmojiPickerButton", () => {
  it("opens the panel, filters by search, and reports the picked emoji", () => {
    const onPick = vi.fn();
    render(<EmojiPickerButton onPick={onPick} />);

    const trigger = screen.getByRole("button", { name: "Insert emoji" });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Insert emoji" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "thumbs-up" }).length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText("Search emoji"), {
      target: { value: "shipping" },
    });
    expect(screen.queryByRole("button", { name: "thumbs-up" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "package" }));
    expect(onPick).toHaveBeenCalledWith("📦");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the empty state and closes on outside click", () => {
    const onPick = vi.fn();
    render(<EmojiPickerButton onPick={onPick} />);

    fireEvent.click(screen.getByRole("button", { name: "Insert emoji" }));
    fireEvent.change(screen.getByLabelText("Search emoji"), {
      target: { value: "zzzzz" },
    });
    expect(screen.getByText("No emojis match")).toBeTruthy();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onPick).not.toHaveBeenCalled();
  });
});