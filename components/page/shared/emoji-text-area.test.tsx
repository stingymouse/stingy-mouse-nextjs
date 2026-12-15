import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en" }),
}));

import { EmojiTextArea } from "@/components/page/shared/emoji-text-area";

function getTextarea(container: HTMLElement) {
  return container.querySelector("textarea") as HTMLTextAreaElement;
}

describe("EmojiTextArea", () => {
  it("forwards typing and inserts picked emoji at the caret", () => {
    const onValueChange = vi.fn();
    const { container, rerender } = render(
      <EmojiTextArea
        value="ab"
        onValueChange={onValueChange}
        placeholder="Write"
      />,
    );

    fireEvent.change(getTextarea(container), { target: { value: "abc" } });
    expect(onValueChange).toHaveBeenLastCalledWith("abc");

    rerender(
      <EmojiTextArea value="abc" onValueChange={onValueChange} placeholder="Write" />,
    );
    const textarea = getTextarea(container);
    textarea.focus();
    textarea.setSelectionRange(1, 1);

    fireEvent.click(screen.getByRole("button", { name: "Insert emoji" }));
    fireEvent.click(screen.getByRole("button", { name: "fire" }));

    expect(onValueChange).toHaveBeenLastCalledWith("a🔥bc");
  });

  it("expands typed shortcodes on blur and forwards the blur event", () => {
    const onValueChange = vi.fn();
    const onBlur = vi.fn();
    const { container } = render(
      <EmojiTextArea
        value="great :fire: deal :nope:"
        onValueChange={onValueChange}
        onBlur={onBlur}
      />,
    );

    fireEvent.blur(getTextarea(container));

    expect(onValueChange).toHaveBeenCalledWith("great 🔥 deal :nope:");
    expect(onBlur).toHaveBeenCalled();
  });

  it("supports antd Form mode via onChange with a synthetic event", () => {
    const onChange = vi.fn();
    const { container } = render(
      <EmojiTextArea value="ok" onChange={onChange} placeholder="Write" />,
    );

    const textarea = getTextarea(container);
    textarea.focus();
    textarea.setSelectionRange(2, 2);

    fireEvent.click(screen.getByRole("button", { name: "Insert emoji" }));
    fireEvent.click(screen.getByRole("button", { name: "check" }));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({ value: "ok✅" }),
      }),
    );
  });

  it("filters the panel by keyword and shows the empty state", () => {
    render(<EmojiTextArea value="" onValueChange={vi.fn()} placeholder="Write" />);

    fireEvent.click(screen.getByRole("button", { name: "Insert emoji" }));
    expect(screen.getByRole("dialog", { name: "Insert emoji" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "thumbs-up" }).length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText("Search emoji"), {
      target: { value: "shipping" },
    });
    expect(screen.queryByRole("button", { name: "thumbs-up" })).toBeNull();
    expect(screen.getByRole("button", { name: "package" })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Search emoji"), {
      target: { value: "zzzzz" },
    });
    expect(screen.getByText("No emojis match")).toBeTruthy();
  });

  it("closes the panel on outside click without picking", () => {
    const onValueChange = vi.fn();
    render(<EmojiTextArea value="" onValueChange={onValueChange} placeholder="Write" />);

    fireEvent.click(screen.getByRole("button", { name: "Insert emoji" }));
    fireEvent.mouseDown(document.body);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });
});