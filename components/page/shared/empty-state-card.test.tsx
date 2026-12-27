import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AppEmpty } from "@/components/page/shared/app-empty";
import {
  EmptyStateCard,
  SLEEPING_MOUSE_ICON_SRC,
  SleepingMouseIllustration,
} from "@/components/page/shared/empty-state-card";
import { renderAppEmpty } from "@/components/providers/antd-provider";

describe("sleeping mouse empty states", () => {
  it("renders the sleeping mouse illustration inside EmptyStateCard", () => {
    const { container } = render(
      <EmptyStateCard action={<button type="button">Reset</button>}>
        No deals matched your filter.
      </EmptyStateCard>,
    );

    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("src", SLEEPING_MOUSE_ICON_SRC);
    expect(img).toHaveAttribute("aria-hidden", "true");
    expect(img).toHaveAttribute("alt", "");
    expect(screen.getByText("No deals matched your filter.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset" })).toBeInTheDocument();
  });

  it("supports sm, md, and lg sleeping mouse sizes", () => {
    const { container, rerender } = render(<SleepingMouseIllustration size="sm" />);
    expect(container.querySelector("img")).toHaveAttribute("width", "44");

    rerender(<SleepingMouseIllustration size="md" />);
    expect(container.querySelector("img")).toHaveAttribute("width", "64");

    rerender(<SleepingMouseIllustration size="lg" />);
    expect(container.querySelector("img")).toHaveAttribute("width", "76");
  });

  it("renders AppEmpty with the sleeping mouse illustration and custom styles", () => {
    const { container } = render(
      <AppEmpty
        description="Nothing queued yet"
        styles={{ image: { marginBottom: 12 } }}
      />,
    );

    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("src", "/assets/theme-mouse/404.svg");
    expect(img).toHaveAttribute("width", "64");
    expect(screen.getByText("Nothing queued yet")).toBeInTheDocument();
  });

  it("renders compact AppEmpty for small dropdowns and returns null for Table.filter", () => {
    expect(renderAppEmpty("Table.filter")).toBeNull();

    const { container: selectContainer } = render(<>{renderAppEmpty("Select")}</>);
    expect(selectContainer.querySelector("img")).toHaveAttribute("width", "44");

    const { container: tableContainer } = render(<>{renderAppEmpty("Table")}</>);
    expect(tableContainer.querySelector("img")).toHaveAttribute("width", "64");
  });
});
