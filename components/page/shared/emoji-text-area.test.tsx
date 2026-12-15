import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en" }),
}));

import { EmojiTextArea } from "@/components/page/shared/emoji-text-area";

function getTextarea(container: HTMLElement) {
  return container.querySelector("textarea") as HTMLTextAreaElement;
}

function renderTextArea(
  props: Partial<React.ComponentProps<typeof EmojiTextArea>> = {},
) {
  const utils = render(<EmojiTextArea placeholder="Write" {...props} />);
  return { ...utils, textarea: getTextarea(utils.container) };
}

function openPicker() {
  fireEvent.click(screen.getByRole("button", { name: "Insert emoji" }));
}

describe("EmojiTextArea", () => {
  it("forwards typing and inserts picked emoji at the caret", () => {
    const onValueChange = vi.fn();
    const { rerender, textarea } = renderTextArea({
      value: "ab",
      onValueChange,
    });

    fireEvent.change(textarea, { target: { value: "abc" } });
    expect(onValueChange).toHaveBeenLastCalledWith("abc");

    rerender(
      <EmojiTextArea value="abc" onValueChange={onValueChange} placeholder="Write" />,
    );
    const current = getTextarea(document.body);
    current.focus();
    current.setSelectionRange(1, 1);

    openPicker();
    fireEvent.click(screen.getByRole("button", { name: "fire" }));

    expect(onValueChange).toHaveBeenLastCalledWith("a🔥bc");
  });

  it("expands typed shortcodes on blur and forwards the blur event", () => {
    const onValueChange = vi.fn();
    const onBlur = vi.fn();
    const { textarea } = renderTextArea({
      value: "great :fire: deal :nope:",
      onValueChange,
      onBlur,
    });

    fireEvent.blur(textarea);

    expect(onValueChange).toHaveBeenCalledWith("great 🔥 deal :nope:");
    expect(onBlur).toHaveBeenCalled();
  });

  it("supports antd Form mode via onChange with a synthetic event", () => {
    const onChange = vi.fn();
    const { textarea } = renderTextArea({ value: "ok", onChange });

    textarea.focus();
    textarea.setSelectionRange(2, 2);

    openPicker();
    fireEvent.click(screen.getByRole("button", { name: "check" }));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({ value: "ok✅" }),
      }),
    );
  });

  it("filters the panel by keyword and shows the empty state", () => {
    renderTextArea({ value: "", onValueChange: vi.fn() });

    openPicker();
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
    renderTextArea({ value: "", onValueChange });

    openPicker();
    fireEvent.mouseDown(document.body);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("inserts quick-pick emoji at the caret", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({
      value: "ab",
      onValueChange,
      quickPickChars: ["👍", "🔥"],
    });

    textarea.focus();
    textarea.setSelectionRange(1, 1);

    fireEvent.click(screen.getByTitle("🔥"));

    expect(onValueChange).toHaveBeenCalledWith("a🔥b");
  });
});