import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useAuthMock, useLocaleMock, pushMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  pushMock: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => useLocaleMock(),
  useLocaleOrDefault: () => useLocaleMock().locale,
}));

vi.mock("@/components/page/news/news-save-page-client", () => ({
  NewsSavePageClient: ({
    initialType,
    onSelectTypeStep,
  }: {
    initialType?: string;
    onSelectTypeStep?: () => void;
  }) => (
    <div data-testid="news-save-editor" data-initial-type={initialType}>
      <button type="button" onClick={onSelectTypeStep}>
        news-change-type
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/item/item-save-page-client", () => ({
  ItemSavePageClient: ({ submissionMode }: { submissionMode?: string }) => (
    <div data-testid="item-save-editor" data-mode={submissionMode} />
  ),
}));

vi.mock("@/components/page/brand/brand-save-page-client", () => ({
  BrandSavePageClient: ({ submissionMode }: { submissionMode?: string }) => (
    <div data-testid="brand-save-editor" data-mode={submissionMode} />
  ),
}));

vi.mock("@/components/page/site/site-save-page-client", () => ({
  SiteSavePageClient: ({ submissionMode }: { submissionMode?: string }) => (
    <div data-testid="site-save-editor" data-mode={submissionMode} />
  ),
}));

vi.mock("@/components/page/event/event-create-panel", () => ({
  EventCreatePanel: ({ submissionMode }: { submissionMode?: string }) => (
    <div data-testid="event-save-editor" data-mode={submissionMode} />
  ),
}));

vi.mock("@/components/page/request/request-page-client", () => ({
  RequestPageClient: () => <div data-testid="request-save-editor" />,
}));

vi.mock("@/components/page/program/program-manager", () => ({
  ProgramManager: () => <div data-testid="program-manager" />,
}));

vi.mock("@/components/page/taxonomy/taxonomy-manager", () => ({
  TaxonomyManager: ({ kind, embedded }: { kind: string; embedded?: boolean }) => (
    <div data-testid={`taxonomy-manager-${kind}`} data-embedded={embedded ? "true" : "false"} />
  ),
}));

vi.mock("antd", () => ({
  Button: ({
    children,
    onClick,
  }: {
    children?: React.ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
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

import { EntityCreatePageClient } from "./entity-create-page-client";

describe("EntityCreatePageClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useLocaleMock.mockReturnValue({ locale: "en", setLocale: vi.fn() });
  });

  it("renders Step 1 (Type picker) on /entity-create and routes to selected entity type", () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "u-1", Permission: { type: "user" } },
      loading: false,
    });

    render(<EntityCreatePageClient initialType={null} />);

    expect(screen.getByTestId("save-steps")).toHaveAttribute("data-current", "0");
    expect(screen.getByTestId("entity-create-type-grid")).toBeInTheDocument();
    expect(screen.getByTestId("create-type-card-news")).toBeInTheDocument();
    expect(screen.getByTestId("create-type-card-discussion")).toBeInTheDocument();
    expect(screen.getByTestId("create-type-card-item")).toBeInTheDocument();
    expect(screen.getByTestId("create-type-card-brand")).toBeInTheDocument();
    expect(screen.getByTestId("create-type-card-site")).toBeInTheDocument();
    expect(screen.getByTestId("create-type-card-event")).toBeInTheDocument();
    expect(screen.getByTestId("create-type-card-request")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("create-type-card-news"));
    expect(pushMock).toHaveBeenCalledWith("/entity-create/news");
  });

  it("skips Step 1 when initialType is provided, shows type badge beside title, and lets users change type", () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
      loading: false,
    });

    const { rerender } = render(<EntityCreatePageClient initialType="news" />);
    expect(screen.queryByTestId("entity-create-type-grid")).not.toBeInTheDocument();
    expect(screen.getByTestId("editor-type-badge-news")).toHaveTextContent("News");
    expect(screen.getByTestId("news-save-editor")).toHaveAttribute("data-initial-type", "news");

    rerender(<EntityCreatePageClient initialType="discussion" />);
    expect(screen.getByTestId("editor-type-badge-discussion")).toHaveTextContent("Discussion");
    expect(screen.getByTestId("news-save-editor")).toHaveAttribute(
      "data-initial-type",
      "discussion",
    );

    fireEvent.click(screen.getByRole("button", { name: /Change type/i }));
    expect(pushMock).toHaveBeenCalledWith("/entity-create");

    rerender(<EntityCreatePageClient initialType="item" />);
    expect(screen.getByTestId("editor-type-badge-item")).toHaveTextContent("Item");
    expect(screen.getByTestId("item-save-editor")).toHaveAttribute("data-mode", "manage");

    rerender(<EntityCreatePageClient initialType="brand" />);
    expect(screen.getByTestId("editor-type-badge-brand")).toHaveTextContent("Brand");
    expect(screen.getByTestId("brand-save-editor")).toBeInTheDocument();

    rerender(<EntityCreatePageClient initialType="site" />);
    expect(screen.getByTestId("editor-type-badge-site")).toHaveTextContent("Site");
    expect(screen.getByTestId("site-save-editor")).toBeInTheDocument();

    rerender(<EntityCreatePageClient initialType="event" />);
    expect(screen.getByTestId("editor-type-badge-event")).toHaveTextContent("Event");
    expect(screen.getByTestId("event-save-editor")).toBeInTheDocument();
  });

  it("shows sign-in hint for guests and supports request route for standard users", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });

    const { rerender } = render(<EntityCreatePageClient initialType={null} />);
    expect(screen.getByRole("link", { name: /Sign in/i })).toHaveAttribute(
      "href",
      "/login?redirect=%2Fentity-create",
    );
    expect(screen.queryByTestId("create-type-card-item")).not.toBeInTheDocument();

    useAuthMock.mockReturnValue({
      profile: { pkey: "u-2", Permission: { type: "user" } },
      loading: false,
    });
    rerender(<EntityCreatePageClient initialType="request" />);
    expect(screen.getByTestId("editor-type-badge-request")).toHaveTextContent("Request");
    expect(screen.getByTestId("request-save-editor")).toBeInTheDocument();
  });

  it("shows the program and taxonomy editors only to catalog moderators", () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-2", Permission: { type: "moderator" } },
      loading: false,
    });
    const { rerender } = render(<EntityCreatePageClient initialType={null} />);

    expect(screen.getByTestId("create-type-card-program")).toBeInTheDocument();
    expect(screen.getByTestId("create-type-card-item-family")).toBeInTheDocument();
    expect(screen.getByTestId("create-type-card-item-category")).toBeInTheDocument();

    useAuthMock.mockReturnValue({
      profile: { pkey: "u-3", Permission: { type: "user" } },
      loading: false,
    });
    rerender(<EntityCreatePageClient initialType={null} />);
    expect(screen.queryByTestId("create-type-card-program")).not.toBeInTheDocument();
    expect(screen.queryByTestId("create-type-card-item-family")).not.toBeInTheDocument();
    expect(screen.queryByTestId("create-type-card-item-category")).not.toBeInTheDocument();

    useAuthMock.mockReturnValue({ profile: null, loading: false });
    rerender(<EntityCreatePageClient initialType={null} />);
    expect(screen.queryByTestId("create-type-card-program")).not.toBeInTheDocument();
  });

  it("routes the program and taxonomy types to their embedded editors", () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-3", Permission: { type: "moderator" } },
      loading: false,
    });

    const { rerender } = render(<EntityCreatePageClient initialType="program" />);
    expect(screen.getByTestId("program-manager")).toBeInTheDocument();

    rerender(<EntityCreatePageClient initialType="item-family" />);
    expect(screen.getByTestId("taxonomy-manager-family")).toHaveAttribute(
      "data-embedded",
      "true",
    );

    rerender(<EntityCreatePageClient initialType="item-category" />);
    expect(screen.getByTestId("taxonomy-manager-category")).toBeInTheDocument();
  });
});
