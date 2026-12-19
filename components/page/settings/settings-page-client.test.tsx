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
      children,
    }: {
      value?: string | null;
      onChange?: (value: string | undefined) => void;
      options?: Array<{ value: string; label: string }>;
      placeholder?: string;
      allowClear?: boolean;
      children?: React.ReactNode;
    }) => (
      <div data-testid={`select-wrapper-${placeholder ?? "default"}`}>
        <select
          aria-label={placeholder ?? "select"}
          value={value ?? ""}
          onChange={(event) => onChange?.(event.target.value || undefined)}
        >
          <option value="">--</option>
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
            onClick={() => onChange?.(undefined)}
          >
            clear
          </button>
        ) : null}
      </div>
    ),
    { Option },
  );

  const Input = Object.assign(
    ({
      value,
      onChange,
      placeholder,
      disabled,
    }: {
      value?: string;
      onChange?: (event: { target: { value: string } }) => void;
      placeholder?: string;
      disabled?: boolean;
    }) => (
      <input
        value={value ?? ""}
        placeholder={placeholder}
        disabled={disabled}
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
    }: {
      children?: React.ReactNode;
      onClick?: () => void;
      disabled?: boolean;
      icon?: React.ReactNode;
    }) => (
      <button type="button" onClick={onClick} disabled={disabled}>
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
    if (path === "/state-sales-tax/") {
      return {
        data: [
          { pkey: "ca", name: "California", state_rate: 7.25, average_local_rate: 1.5 },
          { pkey: "or", name: null, state_rate: 0, average_local_rate: 0 },
        ],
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
    if (path === "/user-watch/watch-news") {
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
    usePathnameMock.mockReturnValue("/settings");
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
  });

  it("renders signed-out sign-in prompt and loading skeleton", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false, refreshProfile: vi.fn() });
    const { rerender } = render(<SettingsPageClient initialTab="stats" />);
    expect(screen.getByTestId("signin-prompt")).toBeInTheDocument();
    expect(screen.queryByTestId("page-intro")).not.toBeInTheDocument();

    useAuthMock.mockReturnValue({ profile: null, loading: true, refreshProfile: vi.fn() });
    rerender(<SettingsPageClient initialTab="stats" />);
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });

  it("handles profile editing, tax tooltip, locale, notifications, newsletter, avatar upload, and account deletion", async () => {
    const refreshProfile = vi.fn().mockResolvedValue(undefined);
    const setLocale = vi.fn();
    useLocaleMock.mockReturnValue({ locale: "en", setLocale });
    useAuthMock.mockReturnValue({
      profile: {
        pkey: "user-1",
        name: "Alice",
        email: "alice@example.com",
        type: "student",
        state: "California",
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
    const { container } = render(<SettingsPageClient initialTab="stats" />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/user-type/");
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/state-sales-tax/");
      expect(screen.getByTestId("stats-panel")).toHaveTextContent("count:1");
    });

    // Tax tooltip shows California rates
    expect(screen.getByText("7.25%")).toBeInTheDocument();
    expect(screen.getByText("1.5%")).toBeInTheDocument();
    expect(screen.getByText("8.75%")).toBeInTheDocument();

    // Name edit: discard, empty validation, save success, save failure
    const nameInput = screen.getByDisplayValue("Alice");
    fireEvent.change(nameInput, { target: { value: "Alice Temp" } });
    fireEvent.click(screen.getByRole("button", { name: "close" }));
    expect(screen.getByDisplayValue("Alice")).toBeInTheDocument();

    fireEvent.change(nameInput, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "check" }));
    expect(messageErrorMock).toHaveBeenCalled();

    fireEvent.change(nameInput, { target: { value: "Alice New" } });
    fireEvent.click(screen.getByRole("button", { name: "check" }));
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
    fireEvent.click(screen.getByRole("button", { name: "check" }));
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

    // Locale change
    const localeSelect = screen.getByLabelText("select");
    fireEvent.change(localeSelect, { target: { value: "es" } });
    expect(setLocale).toHaveBeenCalledWith("es");

    // State change success & rollback on error
    const stateSelect = screen.getByLabelText(settingsMessages.profileForm.selectState);
    fireEvent.change(stateSelect, { target: { value: "or" } });
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/profile",
        expect.objectContaining({ body: JSON.stringify({ state: "or" }) }),
      );
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("state failed"));
    fireEvent.click(screen.getByTestId(`clear-${settingsMessages.profileForm.selectState}`));
    await waitFor(() => {
      expect(stateSelect).toHaveValue("or");
    });

    // Newsletter toggle success & error rollback
    const newsletterCheckbox = screen.getByRole("checkbox");
    fireEvent.click(newsletterCheckbox);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/newsletter",
        expect.objectContaining({ body: JSON.stringify({ newsletter: 1 }) }),
      );
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("newsletter failed"));
    fireEvent.click(newsletterCheckbox);
    await waitFor(() => {
      expect(newsletterCheckbox).not.toBeChecked();
    });

    // Notification switch success & error rollback
    const notifSwitch = screen.getByRole("switch");
    fireEvent.click(notifSwitch);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/notification",
        expect.objectContaining({ body: JSON.stringify({ notification: 0 }) }),
      );
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("notif failed"));
    fireEvent.click(notifSwitch);
    await waitFor(() => {
      expect(notifSwitch).toHaveAttribute("aria-checked", "true");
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

    // Delete account modal: cancel, failure, success
    fireEvent.click(screen.getByRole("button", { name: /Delete account/i }));
    expect(screen.getByTestId("antd-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "modal-cancel" }));
    expect(screen.queryByTestId("antd-modal")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Delete account/i }));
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
        expect.objectContaining({ method: "POST" }),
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
      refreshProfile: vi.fn(),
    });
    usePathnameMock.mockReturnValue("/settings/item/item-1/overview");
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
    expect(routerReplaceMock).toHaveBeenCalledWith("/settings/item");

    // Switch through news, brand, site tabs in watchOnly mode
    fireEvent.click(screen.getByRole("button", { name: /News/i }));
    await waitFor(() => {
      expect(screen.getByTestId("entity-panel-news")).toHaveTextContent("items:1");
    });
    fireEvent.click(screen.getByRole("button", { name: /Brand/i }));
    await waitFor(() => {
      expect(screen.getByTestId("entity-panel-brand")).toHaveTextContent("items:1");
    });
    fireEvent.click(screen.getByRole("button", { name: /Site/i }));
    await waitFor(() => {
      expect(screen.getByTestId("entity-panel-site")).toHaveTextContent("items:1");
    });

    // Now render full non-admin settings view to exercise posted, message, and user request tabs
    usePathnameMock.mockReturnValue("/settings");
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
    fireEvent.click(screen.getByRole("button", { name: /Posted News/i }));
    await waitFor(() => {
      expect(screen.getByTestId("posted-panel")).toHaveTextContent("items:1");
    });

    // Requests tab (non-admin)
    fireEvent.click(screen.getByRole("button", { name: /Requests/i }));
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

  it("handles admin workflow: unpublished entities, request editors & review actions, users pagination/search/permissions, and error states", async () => {
    useAuthMock.mockReturnValue({
      profile: {
        pkey: "admin-1",
        name: "Admin User",
        email: "admin@example.com",
        Permission: { pkey: "perm-admin", name: "Admin", type: "admin" },
      },
      loading: false,
      refreshProfile: vi.fn(),
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/news/list-unpublished") {
        return {
          data: [{ pkey: "unpub-news", title: "Draft News", User: { pkey: "u-1", name: "Alice" } }],
          totalCount: 1,
        };
      }
      if (path === "/item/list-unpublished") {
        return {
          data: [{ pkey: "unpub-item", name: "Draft Item", User: { email: "nonid@example.com" } }],
          totalCount: 1,
        };
      }
      if (path === "/brand/list-unpublished") {
        return { data: [{ pkey: "unpub-brand", name: "Draft Brand" }], totalCount: 1 };
      }
      if (path === "/site/list-unpublished") {
        return { data: [{ pkey: "unpub-site", name: "Draft Site" }], totalCount: 1 };
      }
      if (path === "/event/list-unpublished") {
        return { data: [{ pkey: "unpub-event", name: "Draft Event" }], totalCount: 1 };
      }
      if (path === "/admin/requests") {
        return {
          data: [
            {
              pkey: "r-brand-create",
              title: "Request to create: brand",
              type: "brand",
              status: "pending",
              User: { pkey: "sub-1", name: "Submitter One" },
            },
            {
              pkey: "r-brand-missing",
              title: "Request to change: brand",
              type: "brand",
              status: "pending",
              alt_user: { email: "alt@example.com" },
            },
            {
              pkey: "r-item-change",
              title: "Request to change: item",
              type: "item",
              entity_id: "i-1",
              status: "pending",
              description: "Name: Widget\nYear: 2026",
            },
            {
              pkey: "r-item-missing",
              title: "Request to change: item",
              type: "item",
              status: "pending",
            },
            {
              pkey: "r-site-create",
              title: "Request to create: site",
              type: "site",
              status: "pending",
              description: "Name: NewSite\nURL: https://newsite.com",
            },
            {
              pkey: "r-site-missing",
              title: "Request to change: site",
              type: "site",
              status: "pending",
            },
            {
              pkey: "r-news-create",
              title: "Request to create: news",
              type: "news",
              status: "pending",
              description: "Title: Hot Deal",
            },
            {
              pkey: "r-news-missing",
              title: "Request to change: news",
              type: "news",
              status: "pending",
            },
          ],
          totalCount: 8,
        };
      }
      if (path === "/user/list") {
        return {
          data: [
            { pkey: "admin-1", name: "Admin User", Permission: { pkey: "perm-admin", type: "admin" } },
            { pkey: "u-2", name: "Regular", Permission: { type: "user" } },
            { pkey: "u-3", name: "No Perm" },
          ],
          totalCount: 3,
        };
      }
      return createDefaultBackendMock()(path);
    });

    render(<SettingsPageClient initialTab="unpublished" />);

    await waitFor(() => {
      expect(screen.getByTestId("unpublished-panel")).toHaveTextContent("count:5");
    });

    // Creators rendering
    expect(screen.getByTestId("creator-news:unpub-news")).toHaveTextContent("Alice");
    expect(screen.getByTestId("creator-item:unpub-item")).toHaveTextContent("nonid@example.com");
    expect(screen.getByTestId("creator-brand:unpub-brand")).toHaveTextContent("Unknown");

    // Missing ID click does nothing
    fireEvent.click(screen.getByRole("button", { name: "open-missing-id" }));
    expect(screen.queryByTestId("antd-modal")).not.toBeInTheDocument();

    // Open and close all 5 entity editors
    fireEvent.click(screen.getByRole("button", { name: "open-item:unpub-item" }));
    expect(screen.getByTestId("item-editor")).toHaveAttribute("data-initial-id", "unpub-item");
    fireEvent.click(screen.getByRole("button", { name: "item-view" }));

    fireEvent.click(screen.getByRole("button", { name: "open-site:unpub-site" }));
    expect(screen.getByTestId("site-editor")).toHaveAttribute("data-initial-id", "unpub-site");
    fireEvent.click(screen.getByRole("button", { name: "site-submitted" }));

    fireEvent.click(screen.getByRole("button", { name: "open-brand:unpub-brand" }));
    expect(screen.getByTestId("brand-editor")).toHaveAttribute("data-initial-id", "unpub-brand");
    fireEvent.click(screen.getByRole("button", { name: "brand-view" }));

    fireEvent.click(screen.getByRole("button", { name: "open-event:unpub-event" }));
    expect(screen.getByTestId("event-editor")).toHaveAttribute("data-initial-id", "unpub-event");
    fireEvent.click(screen.getByRole("button", { name: "event-submitted" }));

    fireEvent.click(screen.getByRole("button", { name: "open-news:unpub-news" }));
    expect(screen.getByTestId("news-editor")).toHaveAttribute("data-initial-id", "unpub-news");
    fireEvent.click(screen.getByRole("button", { name: "modal-cancel" }));

    // Switch to admin Requests tab
    fireEvent.click(screen.getByRole("button", { name: /Other requests/i }));
    await waitFor(() => {
      expect(screen.getByTestId("requests-panel")).toHaveTextContent("count:8");
    });

    expect(screen.getByTestId("req-owner-r-brand-create")).toHaveTextContent("Submitter One");
    expect(screen.getByTestId("req-owner-r-brand-missing")).toHaveTextContent("alt@example.com");
    expect(screen.getByTestId("req-owner-r-item-change")).toHaveTextContent("Unknown");

    // Test all request editor open paths (valid + missing-id errors)
    fireEvent.click(screen.getByRole("button", { name: "edit-req-r-brand-missing" }));
    fireEvent.click(screen.getByRole("button", { name: "edit-req-r-item-missing" }));
    fireEvent.click(screen.getByRole("button", { name: "edit-req-r-site-missing" }));
    fireEvent.click(screen.getByRole("button", { name: "edit-req-r-news-missing" }));
    expect(messageErrorMock).toHaveBeenCalledTimes(4);

    fireEvent.click(screen.getByRole("button", { name: "edit-req-r-brand-create" }));
    expect(screen.getByTestId("brand-editor")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "brand-view" }));

    fireEvent.click(screen.getByRole("button", { name: "edit-req-r-item-change" }));
    expect(screen.getByTestId("item-editor")).toHaveAttribute("data-initial-id", "i-1");
    fireEvent.click(screen.getByRole("button", { name: "item-view" }));

    fireEvent.click(screen.getByRole("button", { name: "edit-req-r-site-create" }));
    expect(screen.getByTestId("site-editor")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "site-view" }));

    fireEvent.click(screen.getByRole("button", { name: "edit-req-r-news-create" }));
    expect(screen.getByTestId("news-editor")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "modal-cancel" }));

    // Draft comment, save comment (success + error), review accept/deny (success + error)
    fireEvent.click(screen.getByRole("button", { name: "draft-comment-r-brand-create" }));
    fireEvent.click(screen.getByRole("button", { name: "save-comment-r-brand-create" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/admin/save-request-comment",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ pkey: "r-brand-create", comment: "Draft note" }),
        }),
      );
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("comment fail"));
    fireEvent.click(screen.getByRole("button", { name: "save-comment-r-brand-create" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't save that reviewer comment.");
    });

    fireEvent.click(screen.getByRole("button", { name: "accept-req-r-brand-create" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/admin/complete-request",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            pkey: "r-brand-create",
            status: "accepted",
            comment: "Draft note",
          }),
        }),
      );
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("review fail"));
    fireEvent.click(screen.getByRole("button", { name: "deny-req-r-brand-create" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't update that request.");
    });

    // Switch to Users tab
    fireEvent.click(screen.getByRole("button", { name: /Users/i }));
    await waitFor(() => {
      expect(screen.getByTestId("users-panel")).toHaveTextContent("count:3|options:4");
    });

    // Self is disabled, u-2 resolves perm-user by type and is enabled, u-3 resolves null
    expect(screen.getByText("admin-1:perm-admin:true:admin")).toBeInTheDocument();
    expect(screen.getByText("u-2:perm-user:false:user")).toBeInTheDocument();
    expect(screen.getByText("u-3:null:false:user")).toBeInTheDocument();

    // Change permission success & failure
    fireEvent.click(screen.getByRole("button", { name: "change-perm-u-2" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/user/permission/u-2/perm-mod");
      expect(messageSuccessMock).toHaveBeenCalledWith("User permission updated.");
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("perm fail"));
    fireEvent.click(screen.getByRole("button", { name: "change-perm-u-2" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't update that user permission.");
    });

    // Pagination + search submit + debounced draft search
    fireEvent.click(screen.getByRole("button", { name: "users-page-2" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/list",
        expect.objectContaining({
          body: expect.stringContaining('"offset":10'),
        }),
      );
    });
    fireEvent.click(screen.getByRole("button", { name: "submit-user-search" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/list",
        expect.objectContaining({
          body: expect.stringContaining('"search":"alice"'),
        }),
      );
    });
    fireEvent.change(screen.getByLabelText("users-search-draft"), { target: { value: "bob" } });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/list",
        expect.objectContaining({
          body: expect.stringContaining('"search":"bob"'),
        }),
      );
    });

    // Toggle between Personal panel and Admin workflow (exercises adminWorkflowNeedsAttention)
    fireEvent.click(screen.getByRole("button", { name: "Personal panel" }));
    await waitFor(() => {
      expect(screen.getByTestId("stats-panel")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Admin workflow" }));
    await waitFor(() => {
      expect(screen.getByTestId("users-panel")).toBeInTheDocument();
    });
  });

  it("removes interest from a news item in the interested news list", async () => {
    useAuthMock.mockReturnValue({
      profile: {
        pkey: "user-1",
        email: "user@example.com",
        email_verified: true,
      },
      loading: false,
      refreshProfile: vi.fn(),
    });
    usePathnameMock.mockReturnValue("/watch");
    fetchBackendWithAuthMock.mockImplementation(createDefaultBackendMock());

    render(<SettingsPageClient initialTab="news" watchOnly />);

    await waitFor(() => {
      const props = panelPropsRef.current["entity-news"] as {
        items?: Array<Record<string, unknown>>;
      };
      expect(props.items?.[0]?.title).toBe("Deal 1");
    });

    const newsPanelProps = panelPropsRef.current["entity-news"] as {
      items?: Array<Record<string, unknown>>;
      onUninterest?: (id: string) => void;
    };
    expect(typeof newsPanelProps.onUninterest).toBe("function");

    act(() => {
      newsPanelProps.onUninterest?.("news-1");
    });

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/user-watch/watch", {
        method: "PUT",
        body: JSON.stringify({ id: "news-1", type: "news", enabled: false }),
      });
      expect(messageSuccessMock).toHaveBeenCalledWith(
        settingsMessages.watchList.uninterestSuccess,
      );
    });
  });

  it("restricts moderator assignable permissions and handles backend load failures gracefully", async () => {
    useAuthMock.mockReturnValue({
      profile: {
        pkey: "mod-1",
        name: "Moderator",
        Permission: { pkey: "perm-mod", name: "Moderator", type: "moderator" },
      },
      loading: false,
      refreshProfile: vi.fn(),
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user-type/" || path === "/state-sales-tax/") {
        return { data: [] };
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
      if (path === "/user/list") {
        return {
          data: [
            { pkey: "admin-1", name: "Super Admin", Permission: { pkey: "perm-admin", type: "admin" } },
          ],
          totalCount: 1,
        };
      }
      throw new Error(`failed: ${path}`);
    });

    render(<SettingsPageClient initialTab="users" />);

    await waitFor(() => {
      // Moderator only gets 3 assignable options (excludes admin), and cannot edit admin-1
      expect(screen.getByTestId("users-panel")).toHaveTextContent("count:1|options:3");
      expect(screen.getByText("admin-1:perm-admin:true:admin")).toBeInTheDocument();
    });

    // Trigger load errors on unpublished and requests tabs
    fireEvent.click(screen.getByRole("button", { name: /Pending publish/i }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load unpublished entities.");
    });

    fireEvent.click(screen.getByRole("button", { name: /Other requests/i }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalled();
    });

    // Switch to user scope and trigger error toasts for stats, watch, messages, posted
    messageErrorMock.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Personal panel" }));
    fireEvent.click(screen.getByRole("button", { name: new RegExp(settingsMessages.fullTabs.stats, "i") }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(settingsMessages.statsLoadError);
    });

    fireEvent.click(screen.getByRole("button", { name: new RegExp(settingsMessages.fullTabs.news, "i") }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(settingsMessages.watchList.newsLoadError);
    });

    fireEvent.click(screen.getByRole("button", { name: new RegExp(settingsMessages.fullTabs.message, "i") }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(settingsMessages.messages.loadThreadsError);
    });

    fireEvent.click(screen.getByRole("button", { name: new RegExp(settingsMessages.fullTabs.posted, "i") }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(settingsMessages.postedNewsLoadError);
    });
  });

  it("handles user list load failure on users tab", async () => {
    useAuthMock.mockReturnValue({
      profile: {
        pkey: "admin-1",
        Permission: { type: "admin" },
      },
      loading: false,
      refreshProfile: vi.fn(),
    });
    fetchBackendWithAuthMock.mockRejectedValue(new Error("boom"));

    render(<SettingsPageClient initialTab="users" />);

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load users.");
    });
  });
});
