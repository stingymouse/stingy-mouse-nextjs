import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PanelWorkspaceShell } from "@/components/page/shared/panel-workspace-shell";

describe("PanelWorkspaceShell", () => {
  it("renders grouped navigation, active aria-current state, badges, headers, and handles section switches", () => {
    const onSelect = vi.fn();

    render(
      <PanelWorkspaceShell
        navLabel="Workspace navigation"
        sidebarHeader={<div>Console Header</div>}
        sidebarFooter={<div>Console Footer</div>}
        sectionTitle="Reviewing News"
        sectionDescription="Approve pending items."
        sectionIcon={<span>icon</span>}
        headerActions={<button type="button">Refresh</button>}
        activeKey="news"
        onSelect={onSelect}
        items={[
          {
            key: "news",
            group: "Moderation Queue",
            label: "Reviewing News",
            accessibleLabel: "Reviewing News",
            badge: 4,
            icon: <span>N</span>,
          },
          {
            key: "items",
            group: "Moderation Queue",
            label: "Reviewing Items",
            accessibleLabel: "Reviewing Items",
            badge: null,
          },
          {
            key: "users",
            group: "Directory",
            label: "Users",
            accessibleLabel: "Users",
            badge: "12",
          },
        ]}
      >
        <div>Active panel body</div>
      </PanelWorkspaceShell>,
    );

    expect(screen.getByRole("navigation", { name: "Workspace navigation" })).toBeInTheDocument();
    expect(screen.getByText("Console Header")).toBeInTheDocument();
    expect(screen.getByText("Console Footer")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Reviewing News" })).toBeInTheDocument();
    expect(screen.getByText("Approve pending items.")).toBeInTheDocument();
    expect(screen.getByText("Active panel body")).toBeInTheDocument();

    const newsButton = screen.getByRole("button", { name: "Reviewing News" });
    expect(newsButton).toHaveAttribute("aria-current", "page");

    const usersButton = screen.getByRole("button", { name: "Users" });
    expect(usersButton).not.toHaveAttribute("aria-current");
    fireEvent.click(usersButton);
    expect(onSelect).toHaveBeenCalledWith("users");
  });
});
