import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  useAuthMock,
  useLocaleMock,
  usePathnameMock,
  routerReplaceMock,
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
  messageSuccessMock,
  messageErrorMock,
  messageInfoMock,
  panelPropsRef,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  usePathnameMock: vi.fn(),
  routerReplaceMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn((payload: unknown) =>
    payload && typeof payload === "object" && "data" in payload
      ? ((payload as { data?: unknown }).data ?? null)
      : payload,
  ),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
  messageInfoMock: vi.fn(),
  panelPropsRef: {
    current: {} as Record<string, Record<string, unknown>>,
  },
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
  usePathname: () => usePathnameMock(),
  useRouter: () => ({
    replace: routerReplaceMock,
    push: vi.fn(),
  }),
}));

vi.mock("antd", () => {
  const Option = ({
    value,
    children,
  }: {
    value: string;
    children?: React.ReactNode;
  }) => <option value={value}>{children}</option>;

  const Select = Object.assign(
    ({
      value,
      onChange,
      options,
      placeholder,
      allowClear,
      mode,
      children,
    }: {
      value?: string | string[] | null;
      onChange?: (value: string | string[] | undefined) => void;
      options?: Array<{ value: string; label: string }>;
      placeholder?: string;
      allowClear?: boolean;
      mode?: "multiple" | "tags";
      children?: React.ReactNode;
    }) => {
      const isMultiple = mode === "multiple" || mode === "tags";
      const normalizedValue = isMultiple
        ? Array.isArray(value)
          ? value
          : []
        : (typeof value === "string" ? value : "");
      return (
        <div data-testid={`select-wrapper-${placeholder ?? "default"}`}>
          <select
            aria-label={placeholder ?? "select"}
            multiple={isMultiple}
            value={normalizedValue}
            onChange={(event) => {
              if (isMultiple) {
                const selected = Array.from(event.target.selectedOptions)
                  .map((option) => option.value)
                  .filter(Boolean);
                onChange?.(selected);
              } else {
                onChange?.(event.target.value || undefined);
              }
            }}
          >
            {!isMultiple ? <option value="">--</option> : null}
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          {allowClear ? (
            <button
              type="button"
              data-testid={`clear-${placeholder ?? "select"}`}
              onClick={() => onChange?.(isMultiple ? [] : undefined)}
            >
              clear
            </button>
          ) : null}
        </div>
      );
    },
    { Option },
  );

  const Input = Object.assign(
    ({
      value,
      onChange,
      onKeyDown,
      placeholder,
      disabled,
      "aria-label": ariaLabel,
    }: {
      value?: string;
      onChange?: (event: { target: { value: string } }) => void;
      onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
      placeholder?: string;
      disabled?: boolean;
      "aria-label"?: string;
    }) => (
      <input
        value={value ?? ""}
        placeholder={placeholder}
        aria-label={ariaLabel}
        disabled={disabled}
        onKeyDown={onKeyDown}
        onChange={(event) => onChange?.({ target: { value: event.target.value } })}
      />
    ),
    {
      TextArea: ({
        value,
        onChange,
        placeholder,
      }: {
        value?: string;
        onChange?: (event: { target: { value: string } }) => void;
        placeholder?: string;
      }) => (
        <textarea
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(event) => onChange?.({ target: { value: event.target.value } })}
        />
      ),
    },
  );

  const stableAppMessage = {
    success: messageSuccessMock,
    error: messageErrorMock,
    info: messageInfoMock,
  };

  return {
    App: {
      useApp: () => ({
        message: stableAppMessage,
      }),
    },
    Avatar: ({ children }: { children?: React.ReactNode }) => <div data-testid="avatar">{children}</div>,
    Button: ({
      children,
      onClick,
      disabled,
      icon,
      "aria-label": ariaLabel,
    }: {
      children?: React.ReactNode;
      onClick?: () => void;
      disabled?: boolean;
      icon?: React.ReactNode;
      "aria-label"?: string;
    }) => (
      <button type="button" onClick={onClick} disabled={disabled} aria-label={ariaLabel}>
        {icon}
        {children}
      </button>
    ),
    Checkbox: ({
      checked,
      onChange,
      children,
    }: {
      checked?: boolean;
      onChange?: (event: { target: { checked: boolean } }) => void;
      children?: React.ReactNode;
    }) => (
      <label>
        <input
          type="checkbox"
          checked={Boolean(checked)}
          onChange={(event) => onChange?.({ target: { checked: event.target.checked } })}
        />
        {children}
      </label>
    ),
    Drawer: ({
      open,
      title,
      onClose,
      children,
    }: {
      open?: boolean;
      title?: React.ReactNode;
      onClose?: () => void;
      children?: React.ReactNode;
    }) =>
      open ? (
        <div data-testid="watch-item-drawer">
          <h2>{title}</h2>
          <button type="button" onClick={onClose}>
            close-drawer
          </button>
          {children}
        </div>
      ) : null,
    Input,
    Modal: ({
      open,
      title,
      onOk,
      onCancel,
      children,
    }: {
      open?: boolean;
      title?: React.ReactNode;
      onOk?: () => void;
      onCancel?: () => void;
      children?: React.ReactNode;
    }) =>
      open ? (
        <div data-testid="antd-modal" data-modal-title={String(title ?? "")}>
          <h3>{title}</h3>
          {children}
          {onOk ? (
            <button type="button" onClick={onOk}>
              modal-ok
            </button>
          ) : null}
          {onCancel ? (
            <button type="button" onClick={onCancel}>
              modal-cancel
            </button>
          ) : null}
        </div>
      ) : null,
    Select,
    Switch: ({
      checked,
      onChange,
      "aria-label": ariaLabel,
    }: {
      checked?: boolean;
      onChange?: (checked: boolean) => void;
      "aria-label"?: string;
    }) => (
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        aria-label={ariaLabel}
        onClick={() => onChange?.(!checked)}
      >
        {checked ? "ON" : "OFF"}
      </button>
    ),
    Tabs: ({
      activeKey,
      items = [],
      onChange,
      renderTabBar,
      className,
    }: {
      activeKey?: string;
      items?: Array<{
        key: string;
        label?: React.ReactNode;
        children?: React.ReactNode;
      }>;
      onChange?: (key: string) => void;
      renderTabBar?: (
        props: Record<string, unknown>,
        DefaultTabBar: React.ComponentType<Record<string, unknown>>,
      ) => React.ReactNode;
      className?: string;
    }) => {
      const DefaultTabBar = () => (
        <div role="tablist">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={item.key === activeKey}
              onClick={() => onChange?.(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      );
      const activeItem = items.find((item) => item.key === activeKey) ?? items[0];
      return (
        <div className={className}>
          {renderTabBar ? renderTabBar({}, DefaultTabBar) : <DefaultTabBar />}
          <div>{activeItem?.children}</div>
        </div>
      );
    },
    Tag: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
    Tooltip: ({
      title,
      children,
    }: {
      title?: React.ReactNode;
      children?: React.ReactNode;
    }) => (
      <div>
        <div data-testid="tooltip-title">{title}</div>
        {children}
      </div>
    ),
  };
});

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => useLocaleMock(),
  useLocaleOrDefault: () => useLocaleMock().locale,
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  unwrapBackendData: (payload: unknown) => unwrapBackendDataMock(payload),
}));

vi.mock("@/components/page/shared/page-intro", () => ({
  PageIntro: ({
    eyebrow,
    title,
    description,
    subtitle,
  }: {
    eyebrow?: React.ReactNode;
    title?: React.ReactNode;
    description?: React.ReactNode;
    subtitle?: React.ReactNode;
  }) => (
    <div data-testid="page-intro">
      <div>{eyebrow}</div>
      <div>{title}</div>
      <div>{description}</div>
      <div>{subtitle}</div>
    </div>
  ),
}));

vi.mock("@/components/page/shared/app-button-link", () => ({
  AppButtonLink: ({
    href,
    children,
  }: {
    href: string;
    children?: React.ReactNode;
  }) => <a href={href}>{children}</a>,
}));

vi.mock("@/components/page/brand/brand-save-page-client", () => ({
  BrandSavePageClient: ({
    initialId,
    onViewBrand,
    onSubmitted,
  }: {
    initialId?: string | null;
    onViewBrand?: () => void;
    onSubmitted?: () => void;
  }) => (
    <div data-testid="brand-editor" data-initial-id={initialId ?? ""}>
      <button type="button" onClick={onViewBrand}>
        brand-view
      </button>
      <button type="button" onClick={onSubmitted}>
        brand-submitted
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/item/item-save-page-client", () => ({
  ItemSavePageClient: ({
    initialId,
    submissionMode,
    onViewItem,
  }: {
    initialId?: string | null;
    submissionMode?: string;
    onViewItem?: () => void;
  }) => (
    <div
      data-testid="item-editor"
      data-initial-id={initialId ?? ""}
      data-submission-mode={submissionMode ?? "manage"}
    >
      <button type="button" onClick={onViewItem}>
        item-view
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/site/site-save-page-client", () => ({
  SiteSavePageClient: ({
    initialId,
    submissionMode,
    onSubmitted,
    onViewSite,
  }: {
    initialId?: string | null;
    submissionMode?: string;
    onSubmitted?: () => void;
    onViewSite?: () => void;
  }) => (
    <div
      data-testid="site-editor"
      data-initial-id={initialId ?? ""}
      data-submission-mode={submissionMode ?? "manage"}
    >
      <button type="button" onClick={onViewSite}>
        site-view
      </button>
      <button type="button" onClick={onSubmitted}>
        site-submitted
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/news/news-save-page-client", () => ({
  NewsSavePageClient: ({
    initialId,
    onViewNews,
  }: {
    initialId?: string | null;
    onViewNews?: () => void;
  }) => (
    <div data-testid="news-editor" data-initial-id={initialId ?? ""}>
      <button type="button" onClick={onViewNews}>
        news-view
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/event/event-create-panel", () => ({
  EventCreatePanel: ({
    initialId,
    onSubmitted,
  }: {
    initialId?: string | null;
    onSubmitted?: () => void;
  }) => (
    <div data-testid="event-editor" data-initial-id={initialId ?? ""}>
      <button type="button" onClick={onSubmitted}>
        event-submitted
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/settings/watch-item-management-panel", () => ({
  WatchItemManagementPanel: ({ itemId }: { itemId: string }) => (
    <div data-testid="watch-item-panel">{itemId}</div>
  ),
}));

vi.mock("@/components/page/settings/settings-panels", () => ({
  SettingsSignInPrompt: () => <div data-testid="signin-prompt">Sign in required</div>,
  SettingsStatsPanel: (props: Record<string, unknown>) => {
    panelPropsRef.current.stats = props;
    const formatDate = props.formatDate as (v: unknown, l: string) => string | null;
    return (
      <div data-testid="stats-panel">
        count:{(props.activities as unknown[]).length}
        <span>{formatDate("invalid-date", "en") ?? "no-date"}</span>
        <span>{formatDate(123, "en") ?? "non-string"}</span>
        <span>{formatDate("2026-05-21T10:00:00.000Z", "en")}</span>
      </div>
    );
  },
  SettingsEntityListPanel: (props: Record<string, unknown>) => {
    panelPropsRef.current[`entity-${String(props.kind)}`] = props;
    return (
      <div data-testid={`entity-panel-${String(props.kind)}`}>
        items:{(props.items as unknown[]).length}
      </div>
    );
  },
  SettingsWatchItemsPanel: (props: Record<string, unknown>) => {
    panelPropsRef.current.watchItems = props;
    return <div data-testid="watch-items-panel">items:{(props.items as unknown[]).length}</div>;
  },
  SettingsPostedNewsTable: (props: Record<string, unknown>) => {
    panelPropsRef.current.posted = props;
    return <div data-testid="posted-panel">items:{(props.items as unknown[]).length}</div>;
  },
  SettingsMessagesPanel: (props: Record<string, unknown>) => {
    panelPropsRef.current.messages = props;
    const setSelectedThreadId = props.setSelectedThreadId as (id: string) => void;
    const setThreadText = props.setThreadText as (v: string) => void;
    const onSendMessage = props.onSendMessage as () => void;
    return (
      <div data-testid="messages-panel">
        threads:{(props.threads as unknown[]).length}|msgs:{(props.threadMessages as unknown[]).length}
        <button type="button" onClick={() => setSelectedThreadId("thread-2")}>
          select-thread-2
        </button>
        <input
          aria-label="thread-input"
          value={String(props.threadText ?? "")}
          onChange={(e) => setThreadText(e.target.value)}
        />
        <button type="button" onClick={onSendMessage}>
          send-thread-msg
        </button>
      </div>
    );
  },
  SettingsUnpublishedEntitiesPanel: (props: Record<string, unknown>) => {
    panelPropsRef.current.unpublished = props;
    const items = props.items as Array<{
      key: string;
      kind: string;
      entity: Record<string, unknown>;
    }>;
    const onSelectEntity = props.onSelectEntity as (item: unknown) => void;
    const renderEntityCreator = props.renderEntityCreator as (
      entity: Record<string, unknown>,
      fallback: string,
    ) => React.ReactNode;
    return (
      <div data-testid="unpublished-panel">
        count:{items.length}
        {items.map((item) => (
          <div key={item.key}>
            <button type="button" onClick={() => onSelectEntity(item)}>
              open-{item.key}
            </button>
            <div data-testid={`creator-${item.key}`}>
              {renderEntityCreator(item.entity, "Unknown")}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onSelectEntity({ key: "bad", kind: "item", entity: {} })}
        >
          open-missing-id
        </button>
      </div>
    );
  },
  SettingsRequestsPanel: (props: Record<string, unknown>) => {
    panelPropsRef.current.requests = props;
    const requests = props.requests as Array<Record<string, unknown>>;
    const formatRequestTitle = props.formatRequestTitle as (r: Record<string, unknown>) => string;
    const renderRequestOwner = props.renderRequestOwner as (r: Record<string, unknown>) => React.ReactNode;
    const formatRequestStatus = props.formatRequestStatus as (r: Record<string, unknown>) => React.ReactNode;
    const onOpenRequestEditor = props.onOpenRequestEditor as (r: Record<string, unknown>) => void;
    const onRequestCommentDraftChange = props.onRequestCommentDraftChange as (
      id: string,
      value: string,
    ) => void;
    const onReviewRequestAction = props.onReviewRequestAction as (
      r: Record<string, unknown>,
      status: "accepted" | "denied",
      msg: string,
    ) => void;
    const onSaveReviewerComment = props.onSaveReviewerComment as (r: Record<string, unknown>) => void;
    const setRequestStatusFilters = props.setRequestStatusFilters as (f: string[]) => void;

    return (
      <div data-testid="requests-panel">
        count:{requests.length}
        <button type="button" onClick={() => setRequestStatusFilters([])}>
          clear-req-filters
        </button>
        {requests.map((req) => (
          <div key={String(req.pkey)} data-testid={`req-row-${String(req.pkey)}`}>
            <span>{formatRequestTitle(req)}</span>
            <span>{formatRequestStatus(req)}</span>
            <span data-testid={`req-owner-${String(req.pkey)}`}>{renderRequestOwner(req)}</span>
            <button type="button" onClick={() => onOpenRequestEditor(req)}>
              edit-req-{String(req.pkey)}
            </button>
            <button
              type="button"
              onClick={() => onRequestCommentDraftChange(String(req.pkey), "Draft note")}
            >
              draft-comment-{String(req.pkey)}
            </button>
            <button
              type="button"
              onClick={() => onReviewRequestAction(req, "accepted", "Accepted!")}
            >
              accept-req-{String(req.pkey)}
            </button>
            <button
              type="button"
              onClick={() => onReviewRequestAction(req, "denied", "Denied!")}
            >
              deny-req-{String(req.pkey)}
            </button>
            <button type="button" onClick={() => onSaveReviewerComment(req)}>
              save-comment-{String(req.pkey)}
            </button>
          </div>
        ))}
      </div>
    );
  },
  SettingsUsersPanel: (props: Record<string, unknown>) => {
    panelPropsRef.current.users = props;
    const users = props.users as Array<Record<string, unknown>>;
    const onSearchDraftChange = props.onSearchDraftChange as (v: string) => void;
    const onSearch = props.onSearch as (v: string) => void;
    const onPageChange = props.onPageChange as (p: number) => void;
    const onPermissionChange = props.onPermissionChange as (
      u: Record<string, unknown>,
      p: string,
    ) => void;
    const resolveCurrentPermissionPkey = props.resolveCurrentPermissionPkey as (
      u: Record<string, unknown>,
    ) => string | null;
    const isPermissionChangeDisabled = props.isPermissionChangeDisabled as (
      u: Record<string, unknown>,
    ) => boolean;
    const resolvePermissionFilterValue = props.resolvePermissionFilterValue as (
      u: Record<string, unknown>,
    ) => string;

    return (
      <div data-testid="users-panel">
        count:{users.length}|options:{(props.permissionOptions as unknown[]).length}
        <input
          aria-label="users-search-draft"
          value={String(props.searchDraft ?? "")}
          onChange={(e) => onSearchDraftChange(e.target.value)}
        />
        <button type="button" onClick={() => onSearch("alice ")}>
          submit-user-search
        </button>
        <button type="button" onClick={() => onPageChange(2)}>
          users-page-2
        </button>
        {users.map((u) => (
          <div key={String(u.pkey)}>
            <span>
              {String(u.pkey)}:{String(resolveCurrentPermissionPkey(u))}:
              {String(isPermissionChangeDisabled(u))}:{resolvePermissionFilterValue(u)}
            </span>
            <button type="button" onClick={() => onPermissionChange(u, "perm-mod")}>
              change-perm-{String(u.pkey)}
            </button>
          </div>
        ))}
      </div>
    );
  },
}));

import { getCommonMessages } from "@/i18n/get-common-messages";
import { SettingsPageClient } from "./settings-page-client";

const settingsMessages = getCommonMessages("en").settings;

function createDefaultBackendMock() {
  return async (path: string) => {
    if (path === "/user-type/") {
      return { data: [{ pkey: "student", name: "Student" }, { pkey: "teacher", name: null }] };
    }
    if (path === "/program/list") {
      return {
        data: [
          {
            pkey: "prog-payboo",
            entity_id: "site-bh",
            entity_type: "s",
            name: "B&H Payboo",
            type: "credit_card",
            benefit_type: "tax_exempt",
            offering_name: "B&H Photo",
            active: true,
          },
          {
            pkey: "prog-redcard",
            entity_id: "site-target",
            entity_type: "s",
            name: "Target Circle Card",
            type: "credit_card",
            benefit_type: "percent_off",
            benefit_value: 5,
            offering_name: "Target",
            active: true,
          },
        ],
      };
    }
    if (path === "/program/mine") {
      return {
        data: [{ pkey: "prog-payboo", name: "B&H Payboo" }],
      };
    }
    if (path === "/permission/") {
      return {
        data: [
          { pkey: "perm-user", name: "User", type: "user" },
          { pkey: "perm-prime", name: "Prime User", type: "prime_user" },
          { pkey: "perm-mod", name: "Moderator", type: "moderator" },
          { pkey: "perm-admin", name: "Admin", type: "admin" },
        ],
      };
    }
    if (path === "/user/activities") {
      return { data: [{ pkey: "act-1" }] };
    }
    if (path === "/user-watch/liked-news") {
      return { data: [{ pkey: "news-1", title: "Deal 1" }], totalCount: 1 };
    }
    if (path === "/user-watch/watch-item") {
      return { data: [{ pkey: "item-1", name: "Mouse" }], totalCount: 1 };
    }
    if (path === "/user-watch/watch-brand") {
      return { data: [{ pkey: "brand-1", name: "Sony" }], totalCount: 1 };
    }
    if (path === "/user-watch/watch-site") {
      return { data: [{ pkey: "site-1", name: "Amazon" }], totalCount: 1 };
    }
    if (path === "/user/posted-news") {
      return { data: [{ pkey: "posted-1", title: "My Deal" }], totalCount: 1 };
    }
    if (path === "/user-message/threads") {
      return { data: [{ pkey: "thread-1", name: "Bob", email: "bob@example.com" }] };
    }
    if (path === "/user-message/detail") {
      return { data: [{ pkey: "msg-1", content: "Hello", sender_id: "user-1" }] };
    }
    if (path === "/request/get" || path === "/admin/requests") {
      return { data: [], totalCount: 0 };
    }
    if (path.endsWith("/list-unpublished")) {
      return { data: [], totalCount: 0 };
    }
    if (path === "/user/list" || path === "/search/type-pkeys") {
      return { data: [], totalCount: 0 };
    }
    return { data: {} };
  };
}

describe("SettingsPageClient", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    panelPropsRef.current = {};
    useAuthMock.mockReset();
    useLocaleMock.mockReset();
    usePathnameMock.mockReset();
    routerReplaceMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    unwrapBackendDataMock.mockClear();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
    messageInfoMock.mockReset();

    useLocaleMock.mockReturnValue({ locale: "en", setLocale: vi.fn() });
    usePathnameMock.mockReturnValue("/user-panel");
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
  });

  it("renders signed-out sign-in prompt and loading skeleton", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false, refreshProfile: vi.fn().mockResolvedValue(undefined) });
    const { rerender } = render(<SettingsPageClient initialTab="stats" />);
    expect(screen.getByTestId("signin-prompt")).toBeInTheDocument();
    expect(screen.queryByTestId("page-intro")).not.toBeInTheDocument();

    useAuthMock.mockReturnValue({ profile: null, loading: true, refreshProfile: vi.fn().mockResolvedValue(undefined) });
    rerender(<SettingsPageClient initialTab="stats" />);
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });

  it("handles profile editing, tax tooltip, notifications, newsletter, avatar upload, and account deletion", async () => {
    const refreshProfile = vi.fn().mockResolvedValue(undefined);
    useLocaleMock.mockReturnValue({ locale: "en", setLocale: vi.fn() });
    useAuthMock.mockReturnValue({
      profile: {
        pkey: "user-1",
        name: "Alice",
        email: "alice@example.com",
        type: "student",
        zipcode: "94105",
        state: "ca",
        State_sales_tax: {
          pkey: "ca",
          name: "California",
          state_rate: 7.25,
          average_local_rate: 1.5,
        },
        notification: 1,
        newsletter: 0,
        email_verified: true,
        provider: "google.com",
        Permission: { name: "User", type: "user" },
        created_at: "2025-01-10T00:00:00.000Z",
        last_signed_in_time: "2026-05-01T12:00:00.000Z",
      },
      loading: false,
      refreshProfile,
    });

    fetchBackendWithAuthMock.mockImplementation(createDefaultBackendMock());
    const { container } = render(<SettingsPageClient initialTab="message" />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/user-type/");
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/program/list", expect.anything());
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/program/mine", expect.anything());
      expect(screen.getByTestId("messages-panel")).toHaveTextContent("threads:1|msgs:1");
    });

    // Tax tooltip shows California rates resolved from ZIP code
    expect(screen.getByText("7.25%")).toBeInTheDocument();
    expect(screen.getByText("1.5%")).toBeInTheDocument();
    expect(screen.getByText("8.75%")).toBeInTheDocument();

    // Name edit: discard, empty validation, save success, save failure
    const nameInput = screen.getByDisplayValue("Alice");
    fireEvent.change(nameInput, { target: { value: "Alice Temp" } });
    fireEvent.click(screen.getByRole("button", { name: "Discard name changes" }));
    expect(screen.getByDisplayValue("Alice")).toBeInTheDocument();

    fireEvent.change(nameInput, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save name" }));
    expect(messageErrorMock).toHaveBeenCalled();

    fireEvent.change(nameInput, { target: { value: "Alice New" } });
    fireEvent.click(screen.getByRole("button", { name: "Save name" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/profile",
        expect.objectContaining({ method: "PUT", body: JSON.stringify({ name: "Alice New" }) }),
      );
      expect(refreshProfile).toHaveBeenCalled();
      expect(messageSuccessMock).toHaveBeenCalled();
    });

    // Name save failure
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("save failed"));
    fireEvent.click(screen.getByRole("button", { name: "Save name" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledTimes(2);
    });

    // Occupation select success & rollback on error
    const occupationSelect = screen.getByLabelText(
      settingsMessages.profileForm.occupationPlaceholder,
    );
    fireEvent.change(occupationSelect, { target: { value: "teacher" } });
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/profile",
        expect.objectContaining({ body: JSON.stringify({ type: "teacher" }) }),
      );
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("patch failed"));
    fireEvent.click(
      screen.getByTestId(`clear-${settingsMessages.profileForm.occupationPlaceholder}`),
    );
    await waitFor(() => {
      expect(occupationSelect).toHaveValue("teacher");
    });

    // ZIP code edit: discard, invalid length validation, save success
    const zipInput = screen.getByLabelText(settingsMessages.profileForm.zipcodePlaceholder);
    expect(zipInput).toHaveValue("94105");
    fireEvent.change(zipInput, { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "Discard ZIP code changes" }));
    expect(zipInput).toHaveValue("94105");

    fireEvent.change(zipInput, { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "Save ZIP code" }));
    expect(messageErrorMock).toHaveBeenCalledWith(settingsMessages.profileForm.zipcodeInvalid);

    fireEvent.change(zipInput, { target: { value: "10001" } });
    fireEvent.click(screen.getByRole("button", { name: "Save ZIP code" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/profile",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ zipcode: "10001" }),
        }),
      );
    });

    // Programs multi-select syncs via PUT /program/mine and links to /programs
    expect(
      screen.getByRole("link", { name: new RegExp(settingsMessages.profileForm.programsBrowseLink) }),
    ).toHaveAttribute("href", "/programs");
    const programsSelect = screen.getByLabelText(
      settingsMessages.profileForm.programsPlaceholder,
    ) as HTMLSelectElement;
    Array.from(programsSelect.options).forEach((option) => {
      option.selected = option.value === "prog-payboo" || option.value === "prog-redcard";
    });
    fireEvent.change(programsSelect);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/program/mine",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ program_ids: ["prog-payboo", "prog-redcard"] }),
        }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith(
        settingsMessages.profileForm.programsUpdated,
      );
    });

    // Program rollback on error
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("programs failed"));
    fireEvent.click(screen.getByTestId(`clear-${settingsMessages.profileForm.programsPlaceholder}`));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(
        settingsMessages.profileForm.programsUpdateError,
      );
    });

    // Newsletter opt-in is hidden for now
    expect(screen.queryByRole("checkbox")).toBeNull();

    // Notification switches live in the Notifications tab header
    fireEvent.click(screen.getByRole("tab", { name: /Notifications/i }));

    // In-app notification switch success & error rollback
    const inAppSwitch = screen.getByRole("switch", {
      name: settingsMessages.inAppNotifications,
    });
    fireEvent.click(inAppSwitch);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/notification",
        expect.objectContaining({ body: JSON.stringify({ notification: 0 }) }),
      );
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("notif failed"));
    fireEvent.click(inAppSwitch);
    await waitFor(() => {
      expect(inAppSwitch).toHaveAttribute("aria-checked", "true");
    });

    // Out-of-app notification switch success & error rollback
    const externalSwitch = screen.getByRole("switch", {
      name: settingsMessages.externalNotifications,
    });
    expect(externalSwitch).toHaveAttribute("aria-checked", "true");
    fireEvent.click(externalSwitch);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/notification",
        expect.objectContaining({
          body: JSON.stringify({ external_notification: 0 }),
        }),
      );
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("ext notif failed"));
    fireEvent.click(externalSwitch);
    await waitFor(() => {
      expect(externalSwitch).toHaveAttribute("aria-checked", "true");
    });

    // Avatar upload validation errors, missing url, failed PUT, and success
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    // Trigger click on avatar button
    const avatarButton = fileInput.nextElementSibling as HTMLButtonElement;
    fireEvent.click(avatarButton);

    // No file
    fireEvent.change(fileInput, { target: { files: [] } });
    // Invalid MIME
    fireEvent.change(fileInput, {
      target: { files: [new File(["abc"], "pic.gif", { type: "image/gif" })] },
    });
    // Oversized file (>2MB)
    const bigFile = new File([new Uint8Array(2 * 1024 * 1024 + 10)], "big.png", {
      type: "image/png",
    });
    fireEvent.change(fileInput, { target: { files: [bigFile] } });
    // Missing extension ("pic.")
    fireEvent.change(fileInput, {
      target: { files: [new File(["abc"], "pic.", { type: "image/png" })] },
    });

    // Valid file: missing upload URL
    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: "" });
    fireEvent.change(fileInput, {
      target: { files: [new File(["abc"], "avatar.png", { type: "image/png" })] },
    });
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/profile-image-upload-url",
        expect.objectContaining({ method: "POST" }),
      );
    });

    // Valid file: upload PUT returns !ok
    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: "Server Error",
    });
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: "https://cdn.example.com/u/avatar.png?sig=123",
    });
    fireEvent.change(fileInput, {
      target: { files: [new File(["abc"], "avatar.png", { type: "image/png" })] },
    });
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    // Valid file: full success
    globalThis.fetch = vi.fn().mockResolvedValueOnce({ ok: true, status: 200, statusText: "OK" });
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: "https://cdn.example.com/u/avatar.png?sig=123",
    });
    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: {} });
    fireEvent.change(fileInput, {
      target: { files: [new File(["abc"], "avatar.jpg", { type: "image/jpeg" })] },
    });
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/profile",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ icon: "https://cdn.example.com/u/avatar.png" }),
        }),
      );
    });

    // Combined feedback / close account modal lives inside the Requests tab
    expect(screen.queryByRole("button", { name: /Close account/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Requests/i }));
    expect(screen.queryByRole("button", { name: /Close account/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Send request/i }));
    expect(screen.getByTestId("antd-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "modal-cancel" }));
    expect(screen.queryByTestId("antd-modal")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Send request/i }));
    fireEvent.change(screen.getByLabelText("Please select a category"), {
      target: { value: "delete-account" },
    });
    fireEvent.change(screen.getByLabelText("Please select a reason"), {
      target: { value: "concern of privacy" },
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("delete failed"));
    fireEvent.click(screen.getByRole("button", { name: "modal-ok" }));
    await waitFor(() => {
      expect(messageInfoMock).toHaveBeenCalled();
    });

    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: {} });
    fireEvent.click(screen.getByRole("button", { name: "modal-ok" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/delete-account",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ reason: "concern of privacy" }),
        }),
      );
      expect(screen.queryByTestId("antd-modal")).not.toBeInTheDocument();
    });
  });

  it("switches through user watch tabs, posted news, messages, non-admin requests, watchOnly drawer, and handles tab load errors", async () => {
    useAuthMock.mockReturnValue({
      profile: {
        pkey: "user-1",
        email: "user@example.com",
        icon: "https://cdn.example.com/icon.png",
        email_verified: false,
      },
      loading: false,
      refreshProfile: vi.fn().mockResolvedValue(undefined),
    });
    usePathnameMock.mockReturnValue("/user-panel/item/item-1/overview");
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/request/get") {
        return {
          data: [
            {
              pkey: "req-1",
              title: "Request to create: Pending Item",
              type: "item",
              status: "pending",
              User_User_request_reviewerToUser: { pkey: "rev-1", name: "Reviewer One" },
            },
            {
              pkey: "req-2",
              title: "Request to create: Accepted Site",
              type: "site",
              status: "accepted",
              custom_reviewer: { email: "rev2@example.com" },
            },
            {
              pkey: "req-3",
              title: "No Reviewer",
              status: "denied",
              custom_reviewer_null: "ignored",
              empty_reviewer: {},
            },
          ],
          totalCount: 3,
        };
      }
      return createDefaultBackendMock()(path);
    });

    render(<SettingsPageClient initialTab="item" watchOnly />);

    await waitFor(() => {
      expect(screen.getByTestId("watch-item-drawer")).toBeInTheDocument();
      expect(screen.getByTestId("watch-item-panel")).toHaveTextContent("item-1");
    });

    fireEvent.click(screen.getByRole("button", { name: "close-drawer" }));
    expect(routerReplaceMock).toHaveBeenCalledWith("/user-panel/item");

    // Switch through news, brand, site tabs in watchOnly mode
    fireEvent.click(screen.getByRole("tab", { name: /Liked news/i }));
    await waitFor(() => {
      expect(screen.getByTestId("entity-panel-news")).toHaveTextContent("items:1");
    });
    fireEvent.click(screen.getByRole("tab", { name: /Brand/i }));
    await waitFor(() => {
      expect(screen.getByTestId("entity-panel-brand")).toHaveTextContent("items:1");
    });
    fireEvent.click(screen.getByRole("tab", { name: /Site/i }));
    await waitFor(() => {
      expect(screen.getByTestId("entity-panel-site")).toHaveTextContent("items:1");
    });

    // Now render full non-admin settings view to exercise posted, message, and user request tabs
    usePathnameMock.mockReturnValue("/user-panel");
    render(<SettingsPageClient initialTab="message" />);

    await waitFor(() => {
      expect(screen.getByTestId("messages-panel")).toHaveTextContent("threads:1|msgs:1");
    });

    // Send empty message (no-op) then valid message success and failure
    fireEvent.click(screen.getByRole("button", { name: "send-thread-msg" }));
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalledWith("/user-message/post", expect.anything());

    fireEvent.change(screen.getByLabelText("thread-input"), { target: { value: "Hi Bob!" } });
    fireEvent.click(screen.getByRole("button", { name: "send-thread-msg" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user-message/post",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ id: "thread-1", content: "Hi Bob!" }),
        }),
      );
      expect(messageSuccessMock).toHaveBeenCalled();
    });

    // Switch thread with detail load failure, and send message failure
    fetchBackendWithAuthMock.mockImplementationOnce(async () => {
      throw new Error("detail failed");
    });
    fireEvent.click(screen.getByRole("button", { name: "select-thread-2" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalled();
    });

    fireEvent.change(screen.getByLabelText("thread-input"), { target: { value: "Fail msg" } });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("send failed"));
    fireEvent.click(screen.getByRole("button", { name: "send-thread-msg" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledTimes(2);
    });

    // Posted news tab
    fireEvent.click(screen.getByRole("tab", { name: /Posted News/i }));
    await waitFor(() => {
      expect(screen.getByTestId("posted-panel")).toHaveTextContent("items:1");
    });

    // Requests tab (non-admin)
    fireEvent.click(screen.getByRole("tab", { name: /Requests/i }));
    await waitFor(() => {
      // Filtered to pending by default
      expect(screen.getByTestId("requests-panel")).toHaveTextContent("count:1");
    });
    fireEvent.click(screen.getByRole("button", { name: "clear-req-filters" }));
    await waitFor(() => {
      expect(screen.getByTestId("requests-panel")).toHaveTextContent("count:3");
    });
    expect(screen.getByTestId("req-owner-req-1")).toHaveTextContent("Reviewer One");
    expect(screen.getByTestId("req-owner-req-2")).toHaveTextContent("rev2@example.com");
    expect(screen.getByTestId("req-owner-req-3")).toHaveTextContent("No reviewer assigned yet.");

    // Non-admin opening draft editors (covers non-admin item & site branches in requestEditorModal)
    fireEvent.click(screen.getByRole("button", { name: "edit-req-req-1" }));
    expect(screen.getByTestId("item-editor")).toHaveAttribute("data-submission-mode", "request");
    fireEvent.click(screen.getByRole("button", { name: "modal-cancel" }));

    fireEvent.click(screen.getByRole("button", { name: "edit-req-req-2" }));
    expect(screen.getByTestId("site-editor")).toHaveAttribute("data-submission-mode", "request");
    fireEvent.click(screen.getByRole("button", { name: "modal-cancel" }));
  });

  it("loads liked news and removes a like using canonical endpoints", async () => {
    useAuthMock.mockReturnValue({
      profile: {
        pkey: "user-1",
        email: "user@example.com",
        email_verified: true,
      },
      loading: false,
      refreshProfile: vi.fn().mockResolvedValue(undefined),
    });
    usePathnameMock.mockReturnValue("/watch");
    const defaultBackend = createDefaultBackendMock();
    let removed = false;
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/news/like/news-1") {
        removed = true;
        return { data: {} };
      }
      if (path === "/user-watch/liked-news" && removed) {
        return { data: [], totalCount: 0 };
      }
      return defaultBackend(path);
    });

    render(<SettingsPageClient initialTab="news" watchOnly />);

    await waitFor(() => {
      const props = panelPropsRef.current["entity-news"] as {
        items?: Array<Record<string, unknown>>;
      };
      expect(props.items?.[0]?.title).toBe("Deal 1");
    });

    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
      "/user-watch/liked-news",
      expect.objectContaining({ method: "POST" }),
    );

    const newsPanelProps = panelPropsRef.current["entity-news"] as {
      items?: Array<Record<string, unknown>>;
      onUnlike?: (id: string) => void;
    };
    expect(typeof newsPanelProps.onUnlike).toBe("function");

    act(() => {
      newsPanelProps.onUnlike?.("news-1");
    });

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/news/like/news-1", {
        method: "PUT",
        body: JSON.stringify({ enabled: false }),
      });
      expect(messageSuccessMock).toHaveBeenCalledWith(
        settingsMessages.watchList.uninterestSuccess,
      );
    });
    await waitFor(() => {
      expect(panelPropsRef.current["entity-news"].items).toEqual([]);
    });
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalledWith(
      "/user-watch/watch-news", expect.anything(),
    );
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalledWith(
      expect.stringMatching(/^\/user-mood-entity\//), expect.anything(),
    );
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalledWith(
      "/user-watch/watch", expect.objectContaining({
        body: expect.stringContaining('"type":"news"'),
      }),
    );
  });

  it("reports a liked-news load failure without falling back to legacy news watches", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "user-1", email: "user@example.com", email_verified: true },
      loading: false,
      refreshProfile: vi.fn().mockResolvedValue(undefined),
    });
    usePathnameMock.mockReturnValue("/user-panel/news");
    const defaultBackend = createDefaultBackendMock();
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user-watch/liked-news") throw new Error("Liked news unavailable");
      return defaultBackend(path);
    });

    render(<SettingsPageClient initialTab="news" watchOnly />);

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(settingsMessages.watchList.newsLoadError);
    });
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalledWith(
      "/user-watch/watch-news", expect.anything(),
    );
    expect(panelPropsRef.current["entity-news"].items).toEqual([]);
  });

});
