import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MarkdownContent, MarkdownEditorPreview } from "./markdown-content";

vi.mock("antd", () => ({
  Form: {
    Item: ({
      label,
      children,
    }: {
      label?: React.ReactNode;
      children?: React.ReactNode;
    }) => (
      <div>
        {label ? <div>{label}</div> : null}
        {children}
      </div>
    ),
  },
}));

describe("MarkdownContent", () => {
  it("adds external link attributes but leaves internal links alone", () => {
    render(
      <MarkdownContent content="[External](https://example.com) and [Internal](/settings)" />,
    );

    expect(screen.getByRole("link", { name: "External" })).toHaveAttribute(
      "target",
      "_blank",
    );
    expect(screen.getByRole("link", { name: "External" })).toHaveAttribute(
      "rel",
      "noreferrer noopener",
    );
    expect(screen.getByRole("link", { name: "Internal" })).not.toHaveAttribute("target");
  });

  it("renders preview content only when there is non-empty markdown to show", () => {
    const { rerender } = render(
      <MarkdownEditorPreview
        editor={<div>Editor body</div>}
        preview={"   "}
        previewLabel="Preview"
      />,
    );

    expect(screen.getByText("Editor body")).toBeInTheDocument();
    expect(screen.queryByText("Preview")).not.toBeInTheDocument();

    rerender(
      <MarkdownEditorPreview
        editor={<div>Editor body</div>}
        preview="**Preview body**"
        previewLabel="Preview"
      />,
    );

    expect(screen.getByText("Preview")).toBeInTheDocument();
    expect(screen.getByText("Preview body").tagName).toBe("STRONG");
  });
});
