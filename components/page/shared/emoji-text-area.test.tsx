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

  it("wraps the selected text with Markdown markers", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({ value: "ab", onValueChange });
    textarea.focus();
    textarea.setSelectionRange(0, 2);

    fireEvent.click(screen.getByRole("button", { name: "Bold" }));

    expect(onValueChange).toHaveBeenLastCalledWith("**ab**");
  });

  it("toggles the markers off when the selection is already wrapped", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({ value: "**ab**", onValueChange });
    textarea.focus();
    textarea.setSelectionRange(0, 6);

    fireEvent.click(screen.getByRole("button", { name: "Bold" }));

    expect(onValueChange).toHaveBeenLastCalledWith("ab");
  });

  it("inserts markers at the caret when nothing is selected", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({ value: "ab", onValueChange });
    textarea.focus();
    textarea.setSelectionRange(1, 1);

    fireEvent.click(screen.getByRole("button", { name: "Italic" }));

    expect(onValueChange).toHaveBeenLastCalledWith("a**b");
  });

  it("prefixes the current line as a heading", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({ value: "hello\nworld", onValueChange });
    textarea.focus();
    textarea.setSelectionRange(0, 5);

    fireEvent.click(screen.getByRole("button", { name: "Heading 1" }));

    expect(onValueChange).toHaveBeenLastCalledWith("# hello\nworld");
  });

  it("prefixes every touched line of a multi-line selection", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({ value: "a\nb", onValueChange });
    textarea.focus();
    textarea.setSelectionRange(0, 3);

    fireEvent.click(screen.getByRole("button", { name: "Bulleted list" }));

    expect(onValueChange).toHaveBeenLastCalledWith("- a\n- b");
  });

  it("turns the selection into a Markdown link", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({ value: "docs", onValueChange });
    textarea.focus();
    textarea.setSelectionRange(0, 4);

    fireEvent.click(screen.getByRole("button", { name: "Link" }));

    expect(onValueChange).toHaveBeenLastCalledWith("[docs]()");
  });

  it("shows the formatting toolbar only while the editor is editable", () => {
    const enabled = renderTextArea({ value: "", onValueChange: vi.fn() });
    expect(screen.getByRole("group", { name: "Formatting" })).toBeTruthy();
    enabled.unmount();

    renderTextArea({ value: "", onValueChange: vi.fn(), disabled: true });
    expect(screen.queryByRole("group", { name: "Formatting" })).toBeNull();

    renderTextArea({ value: "", onValueChange: vi.fn(), readOnly: true });
    expect(screen.queryByRole("group", { name: "Formatting" })).toBeNull();
  });

  it("applies strikethrough, heading 2, numbered list, and quote formats", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({ value: "ab", onValueChange });
    textarea.focus();
    textarea.setSelectionRange(0, 2);

    fireEvent.click(screen.getByRole("button", { name: "Strikethrough" }));
    expect(onValueChange).toHaveBeenLastCalledWith("~~ab~~");

    onValueChange.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Heading 2" }));
    expect(onValueChange).toHaveBeenLastCalledWith("## ab");

    onValueChange.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Numbered list" }));
    expect(onValueChange).toHaveBeenLastCalledWith("1. ab");

    onValueChange.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Blockquote" }));
    expect(onValueChange).toHaveBeenLastCalledWith("> ab");
  });

  it("removes markers sitting just outside the selection", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({ value: "**ab**", onValueChange });
    textarea.focus();
    textarea.setSelectionRange(2, 4);

    fireEvent.click(screen.getByRole("button", { name: "Bold" }));

    expect(onValueChange).toHaveBeenLastCalledWith("ab");
  });

  it("toggles a prefix off across prefixed lines and keeps empty lines", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({ value: "# a\n\n# b", onValueChange });
    textarea.focus();
    textarea.setSelectionRange(0, 8);

    fireEvent.click(screen.getByRole("button", { name: "Heading 1" }));

    expect(onValueChange).toHaveBeenLastCalledWith("a\n\nb");
  });

  it("inserts an empty link template at the caret", () => {
    const onValueChange = vi.fn();
    const { textarea } = renderTextArea({ value: "", onValueChange });
    textarea.focus();
    textarea.setSelectionRange(0, 0);

    fireEvent.click(screen.getByRole("button", { name: "Link" }));

    expect(onValueChange).toHaveBeenLastCalledWith("[]()");
  });

  it("prevents the default mousedown so the textarea keeps focus", () => {
    renderTextArea({ value: "ab", onValueChange: vi.fn() });

    const boldButton = screen.getByRole("button", { name: "Bold" });
    const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    boldButton.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it("restores the selection range after the formatted value echoes back", () => {
    const onValueChange = vi.fn();
    const utils = renderTextArea({ value: "ab", onValueChange });
    utils.textarea.focus();
    utils.textarea.setSelectionRange(0, 2);

    fireEvent.click(screen.getByRole("button", { name: "Bold" }));
    expect(onValueChange).toHaveBeenLastCalledWith("**ab**");

    utils.rerender(
      <EmojiTextArea value="**ab**" onValueChange={onValueChange} placeholder="Write" />,
    );

    expect(utils.textarea.selectionStart).toBe(2);
    expect(utils.textarea.selectionEnd).toBe(4);
  });

  it("groups toolbar, borderless textarea, emoji trigger, and quick-picks inside one bordered editor container", () => {
    const { container } = renderTextArea({
      value: "hello",
      onValueChange: vi.fn(),
      quickPickChars: ["👍", "🔥"],
    });

    const editor = container.querySelector('[data-rich-text-editor="true"]');
    expect(editor).toBeTruthy();
    expect(editor?.className).toContain("border");
    expect(editor?.contains(screen.getByRole("group", { name: "Formatting" }))).toBe(true);
    expect(editor?.contains(screen.getByTitle("Insert emoji"))).toBe(true);
    expect(editor?.contains(screen.getByTitle("👍"))).toBe(true);
    expect(editor?.contains(getTextarea(container))).toBe(true);
  });
});