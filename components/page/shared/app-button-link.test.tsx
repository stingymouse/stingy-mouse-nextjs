import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { startGlobalLoadingMock } = vi.hoisted(() => ({
  startGlobalLoadingMock: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    scroll: _scroll,
    replace: _replace,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    scroll?: boolean;
    replace?: boolean;
  }) => {
    void _scroll;
    void _replace;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

vi.mock("@/lib/global-loading-events", () => ({
  startGlobalLoading: startGlobalLoadingMock,
}));

import { AppButtonLink } from "./app-button-link";
import {
  EntityDetailSkeleton,
  GenericPageSkeleton,
  HomeDashboardSkeleton,
  NewsListSkeleton,
} from "./route-skeletons";

describe("AppButtonLink", () => {
  it("renders internal, external, disabled, danger, and size variants", () => {
    startGlobalLoadingMock.mockReset();
    const onClick = vi.fn();

    render(
      <div>
        <AppButtonLink href="/news-list" type="primary" size="large" block onClick={onClick}>
          Primary Internal
        </AppButtonLink>
        <AppButtonLink href="/watch" type="text" size="small">
          Text Small
        </AppButtonLink>
        <AppButtonLink href="/about-us" type="link">
          Link Variant
        </AppButtonLink>
        <AppButtonLink href="/delete" type="primary" danger>
          Danger Primary
        </AppButtonLink>
        <AppButtonLink href="/cancel" danger>
          Danger Default
        </AppButtonLink>
        <AppButtonLink href="/disabled-route" disabled icon={<span>*</span>}>
          Disabled Route
        </AppButtonLink>
        <AppButtonLink href="https://example.com" target="_blank">
          External Blank
        </AppButtonLink>
        <AppButtonLink href="https://example.com/docs" target="_blank" rel="external">
          External With Rel
        </AppButtonLink>
        <AppButtonLink href="mailto:hello@stingymouse.com">
          Email Us
        </AppButtonLink>
      </div>,
    );

    const internal = screen.getByRole("link", { name: "Primary Internal" });
    fireEvent.click(internal);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(startGlobalLoadingMock).toHaveBeenCalledTimes(1);

    fireEvent.click(internal, { metaKey: true });
    expect(startGlobalLoadingMock).toHaveBeenCalledTimes(1);

    const disabled = screen.getByRole("link", { name: /disabled route/i });
    expect(disabled).toHaveAttribute("aria-disabled", "true");

    const externalBlank = screen.getByRole("link", { name: "External Blank" });
    expect(externalBlank).toHaveAttribute("rel", "noopener noreferrer");
    fireEvent.click(externalBlank);
    expect(startGlobalLoadingMock).toHaveBeenCalledTimes(1);

    const externalRel = screen.getByRole("link", { name: "External With Rel" });
    expect(externalRel).toHaveAttribute("rel", "external noopener noreferrer");

    const emailLink = screen.getByRole("link", { name: "Email Us" });
    fireEvent.click(emailLink);
    expect(startGlobalLoadingMock).toHaveBeenCalledTimes(1);
  });
});

describe("Route skeletons", () => {
  it("renders all accessible loading skeletons", () => {
    render(
      <div>
        <GenericPageSkeleton />
        <HomeDashboardSkeleton />
        <NewsListSkeleton />
        <EntityDetailSkeleton />
      </div>,
    );

    expect(screen.getAllByRole("status")).toHaveLength(4);
  });
});
