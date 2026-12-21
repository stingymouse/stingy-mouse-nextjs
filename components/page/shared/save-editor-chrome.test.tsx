import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("antd", () => ({
  Button: ({
    children,
    onClick,
    disabled,
    loading,
  }: {
    children?: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    loading?: boolean;
  }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-loading={loading ? "true" : "false"}
    >
      {children}
    </button>
  ),
  Steps: ({
    current,
    items,
  }: {
    current: number;
    items: Array<{ title: string }>;
  }) => (
    <ol data-testid="save-steps" data-current={String(current)}>
      {items.map((item) => (
        <li key={item.title}>{item.title}</li>
      ))}
    </ol>
  ),
}));

import {
  SaveEditorActionsRow,
  SaveEditorErrorAlert,
  SaveEditorNotices,
  SaveEditorPreviewBanner,
  SaveEditorSection,
  SaveEditorSteps,
  SaveEditorSurface,
} from "./save-editor-chrome";

describe("save-editor-chrome", () => {
  it("renders surface, notices, steps, sections, preview banner, and actions", () => {
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    const onSubmit = vi.fn();

    render(
      <SaveEditorSurface>
        <SaveEditorNotices
          showSignInNotice
          signInPrompt="Sign in to continue."
          showRequestNotice
          requestPrompt="Sent to review queue."
        />
        <SaveEditorSteps currentStep={1} />
        <SaveEditorPreviewBanner />
        <SaveEditorSection
          step="01"
          title="Details"
          description="Fill required fields."
        >
          <div>Field body</div>
        </SaveEditorSection>
        <SaveEditorActionsRow
          footerAction={<span>Draft note</span>}
          showPrevious
          showNext
          onPrevious={onPrevious}
          onNext={onNext}
          onSubmit={onSubmit}
        />
      </SaveEditorSurface>,
    );

    expect(screen.getByText("Sign in to continue.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open login" })).toHaveAttribute("href", "/login");
    expect(screen.getByText("Review Queue")).toBeInTheDocument();
    expect(screen.getByText("Sent to review queue.")).toBeInTheDocument();
    expect(screen.getByTestId("save-steps")).toHaveAttribute("data-current", "1");
    expect(screen.getByText("Live preview")).toBeInTheDocument();
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Details" })).toBeInTheDocument();
    expect(screen.getByText("Fill required fields.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(onPrevious).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("renders and dismisses SaveEditorErrorAlert cleanly", () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<SaveEditorErrorAlert error={null} onDismiss={onDismiss} />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(<SaveEditorErrorAlert error="Duplicate entry" onDismiss={onDismiss} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Duplicate entry");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss error" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    rerender(<SaveEditorErrorAlert error="No dismiss" />);
    expect(screen.queryByRole("button", { name: "Dismiss error" })).not.toBeInTheDocument();
  });

  it("renders minimal chrome states without optional props", () => {
    render(
      <SaveEditorSurface>
        <SaveEditorNotices
          showSignInNotice={false}
          signInPrompt="Hidden"
          showRequestNotice={false}
          requestPrompt="Hidden"
        />
        <SaveEditorSection title="Plain Section">
          <span>Body</span>
        </SaveEditorSection>
        <SaveEditorActionsRow />
      </SaveEditorSurface>,
    );

    expect(screen.queryByText("Hidden")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Plain Section" })).toBeInTheDocument();
  });
});
