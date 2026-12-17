import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { authState } = vi.hoisted(() => ({
  authState: {
    current: {
      user: null as { uid: string } | null,
      profile: null as Record<string, unknown> | null,
      profileError: false,
      loading: false,
      configured: true,
    },
  },
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => authState.current,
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

import { PostDealCta } from "./home-analytics-section";

describe("PostDealCta", () => {
  beforeEach(() => {
    authState.current = {
      user: null,
      profile: null,
      profileError: false,
      loading: false,
      configured: true,
    };
  });

  it("renders the post-a-deal link for signed-in users", () => {
    authState.current.user = { uid: "u-1" };

    render(<PostDealCta label="Post a Deal" />);

    const link = screen.getByRole("link", { name: "Post a Deal" });
    expect(link).toHaveAttribute("href", "/entity-create");
  });

  it("hides the CTA for signed-out visitors", () => {
    const { container } = render(<PostDealCta label="Post a Deal" />);

    expect(container).toBeEmptyDOMElement();
  });

  it("hides the CTA while auth is still resolving to avoid a flash", () => {
    authState.current.loading = true;

    const { container } = render(<PostDealCta label="Post a Deal" />);

    expect(container).toBeEmptyDOMElement();
  });
});