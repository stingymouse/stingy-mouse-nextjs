import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useAuthMock,
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
  messageSuccessMock,
  messageErrorMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn((value: { data?: unknown }) => value.data),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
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

vi.mock("antd", () => {
  const Table = <T extends Record<string, unknown>>({
    dataSource = [],
    columns = [],
    rowKey,
    expandable,
    locale,
  }: {
    dataSource?: T[];
    columns?: Array<{
      key?: string;
      dataIndex?: string;
      render?: (value: unknown, record: T) => React.ReactNode;
      title?: React.ReactNode;
    }>;
    rowKey?: string | ((record: T) => string);
    expandable?: {
      expandedRowRender?: (record: T) => React.ReactNode;
    };
    locale?: { emptyText?: React.ReactNode };
  }) => {
    if (!dataSource.length) {
      return <div>{locale?.emptyText ?? null}</div>;
    }

    return (
      <div>
        {dataSource.map((record, rowIndex) => {
          const resolvedKey =
            typeof rowKey === "function"
              ? rowKey(record)
              : typeof rowKey === "string" && record[rowKey] != null
                ? String(record[rowKey])
                : String(record.pkey ?? rowIndex);

          return (
            <div key={resolvedKey}>
              {columns.map((column, columnIndex) => {
                const value = column.dataIndex ? record[column.dataIndex] : undefined;
                return (
                  <div key={column.key ?? column.dataIndex ?? columnIndex}>
                    {column.render
                      ? column.render(value, record)
                      : value == null
                        ? null
                        : String(value)}
                  </div>
                );
              })}
              {expandable?.expandedRowRender ? (
                <div>{expandable.expandedRowRender(record)}</div>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  };

  return {
    Button: ({
      children,
      onClick,
      disabled,
    }: {
      children?: React.ReactNode;
      onClick?: () => void;
      disabled?: boolean;
    }) => (
      <button type="button" onClick={onClick} disabled={disabled}>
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
          checked={checked}
          onChange={(event) => onChange?.({ target: { checked: event.target.checked } })}
        />
        {children}
      </label>
    ),
    Empty: ({ description }: { description?: React.ReactNode }) => <div>{description}</div>,
    Input: Object.assign(
      ({
        value,
        onChange,
        placeholder,
        disabled,
        "aria-label": ariaLabel,
      }: {
        value?: string;
        onChange?: (event: { target: { value: string } }) => void;
        placeholder?: string;
        disabled?: boolean;
        "aria-label"?: string;
      }) => (
        <input
          aria-label={ariaLabel}
          value={value ?? ""}
          onChange={(event) => onChange?.({ target: { value: event.target.value } })}
          placeholder={placeholder}
          disabled={disabled}
        />
      ),
      {
        TextArea: ({
          value,
          onChange,
          placeholder,
          disabled,
          "aria-label": ariaLabel,
        }: {
          value?: string;
          onChange?: (event: { target: { value: string } }) => void;
          placeholder?: string;
          disabled?: boolean;
          "aria-label"?: string;
        }) => (
          <textarea
            aria-label={ariaLabel}
            value={value ?? ""}
            onChange={(event) => onChange?.({ target: { value: event.target.value } })}
            placeholder={placeholder}
            disabled={disabled}
          />
        ),
      },
    ),
    App: {
      useApp: () => ({
        message: {
          success: messageSuccessMock,
          error: messageErrorMock,
        },
      }),
    },
    message: {
      success: messageSuccessMock,
      error: messageErrorMock,
    },
    Select: ({
      value,
      options = [],
      onChange,
      "aria-label": ariaLabel,
    }: {
      value?: string;
      options?: Array<{ value: string; label: string }>;
      onChange?: (value: string) => void;
      "aria-label"?: string;
    }) => (
      <span>
        <button
          type="button"
          aria-label={ariaLabel}
          onClick={() => {
            const next = options.find((option) => option.value !== value) ?? options[0];
            if (next) {
              onChange?.(next.value);
            }
          }}
        >
          {value ?? "select"}
        </button>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            data-testid={`select-opt-${ariaLabel ?? "default"}-${option.value}`}
            onClick={() => onChange?.(option.value)}
            hidden
          />
        ))}
      </span>
    ),
    Switch: ({
      checked,
      disabled,
      onChange,
      "aria-label": ariaLabel,
    }: {
      checked?: boolean;
      disabled?: boolean;
      onChange?: (value: boolean) => void;
      "aria-label"?: string;
    }) => (
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
      >
        {checked ? "on" : "off"}
      </button>
    ),
    Popconfirm: ({
      onConfirm,
      children,
    }: {
      title?: React.ReactNode;
      onConfirm?: () => void;
      children?: React.ReactNode;
    }) => (
      <span>
        {children}
        <button type="button" aria-label="confirm" onClick={() => onConfirm?.()}>
          confirm
        </button>
      </span>
    ),
    Table,
    Modal: ({
      open,
      title,
      children,
      onCancel,
    }: {
      open?: boolean;
      title?: React.ReactNode;
      children?: React.ReactNode;
      onCancel?: () => void;
    }) =>
      open ? (
        <div role="dialog">
          <div>{title}</div>
          {children}
          <button type="button" aria-label="close-modal" onClick={() => onCancel?.()}>
            close
          </button>
        </div>
      ) : null,
    Tag: ({
      children,
      color,
    }: {
      children?: React.ReactNode;
      color?: string;
    }) => <span data-color={color}>{children}</span>,
    Tabs: ({
      activeKey,
      items = [],
      onChange,
      tabBarExtraContent,
    }: {
      activeKey?: string;
      items?: Array<{ key: string; label: React.ReactNode; children: React.ReactNode }>;
      onChange?: (key: string) => void;
      tabBarExtraContent?: React.ReactNode;
    }) => {
      const activeItem = items.find((item) => item.key === activeKey) ?? items[0];
      return (
        <div>
          <div>{tabBarExtraContent}</div>
          {items.map((item) => (
            <button key={item.key} type="button" onClick={() => onChange?.(item.key)}>
              {typeof item.label === "string" ? item.label : item.key}
            </button>
          ))}
          <div>{activeItem?.children}</div>
        </div>
      );
    },
  };
});

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/page/shared/page-intro", () => ({
  PageIntro: ({ title }: { title?: React.ReactNode }) => <div>{title}</div>,
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  unwrapBackendData: (value: unknown) => unwrapBackendDataMock(value as { data?: unknown }),
}));

vi.mock("@/components/page/taxonomy/taxonomy-manager", () => ({
  TaxonomyManager: ({
    kind,
    embedded,
  }: {
    kind: string;
    embedded?: boolean;
  }) => (
    <div
      data-testid={`taxonomy-manager-${kind}`}
      data-embedded={embedded ? "true" : "false"}
    />
  ),
}));

vi.mock("@/components/page/admin/admin-scraping-targets-panel", () => ({
  AdminScrapingTargetsPanel: ({
    refreshNonce,
  }: {
    refreshNonce?: number;
  }) => (
    <div
      data-testid="admin-scraping-targets-panel"
      data-refresh={String(refreshNonce ?? 0)}
    />
  ),
}));

import { AdminPageClient } from "./admin-page-client";

describe("AdminPageClient", () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    unwrapBackendDataMock.mockClear();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
  });

  it("exposes embedded taxonomy managers on the family and category tabs", () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });

    render(<AdminPageClient initialTab="family" />);

    expect(screen.getByTestId("taxonomy-manager-family")).toBeTruthy();
    expect(
      screen.getByTestId("taxonomy-manager-family").getAttribute("data-embedded"),
    ).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Item categories" }));

    expect(screen.getByTestId("taxonomy-manager-category")).toBeTruthy();
    expect(
      screen.getByTestId("taxonomy-manager-category").getAttribute("data-embedded"),
    ).toBe("true");
  });

  it("shows the sign-in prompt when the viewer is signed out", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });

    render(<AdminPageClient initialTab="news" />);

    expect(
      screen.getByText(/Sign in with an admin or moderator account to access this page\./i),
    ).toBeInTheDocument();
  });

  it("shows the no-access prompt for non-moderators", () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "user-1", Permission: { type: "user" } },
      loading: false,
    });

    render(<AdminPageClient initialTab="news" />);

    expect(
      screen.getByText(/Your current account does not have moderator access/i),
    ).toBeInTheDocument();
  });

  it("loads requests for moderators and refetches when the filter changes", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        {
          pkey: "request-1",
          type: "family",
          title: "Need a family",
          description: "Please add this family.",
          completed: false,
          reviewer_comment: "initial comment",
        },
      ],
    });

    render(<AdminPageClient initialTab="request" />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/requests/incomplete");
    });
    expect(screen.getByText("Need a family")).toBeInTheDocument();
    expect(screen.getByDisplayValue("initial comment")).toBeInTheDocument();

    act(() => {
      // The filter Select is labeled "Filter requests"; clicking it (via the
      // antd mock) switches to another option and triggers the refetch.
      fireEvent.click(screen.getByRole("button", { name: "Filter requests" }));
    });

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/requests");
    });
  });

  it("shows loading state while auth is resolving", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: true });

    render(<AdminPageClient initialTab="" />);

    expect(screen.getByText(/Loading moderation tools/i)).toBeInTheDocument();
  });

  it("manages unpublished news, items, events, and requests including publish/archive/complete actions and error states", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/news/list-unpublished") {
        return {
          data: [
            { pkey: "n-1", title: "Pending Deal", created_at: "2026-05-20T12:00:00.000Z" },
            { title: "Nameless Date", created_at: "bad-date" },
          ],
        };
      }
      if (path === "/item/list-unpublished") {
        return {
          data: [
            {
              pkey: "i-1",
              name: "Draft Mouse",
              media: ["https://cdn.example.com/mouse.png"],
              created_at: "2026-05-20T12:00:00.000Z",
            },
            {
              pkey: "i-2",
              name: "No Image Item",
            },
          ],
        };
      }
      if (path === "/event/list-unpublished") {
        return {
          data: [
            {
              pkey: "e-1",
              name: "Summer Sale",
              start_time: "2026-06-01T10:00:00.000Z",
              User: { pkey: "u-1", name: "Alice" },
            },
            {
              start_time: null,
            },
          ],
        };
      }
      if (path.startsWith("/admin/requests")) {
        return {
          data: [
            {
              pkey: "req-1",
              type: "brand",
              title: "Add Brand",
              description: "Please add brand",
              completed: false,
              reviewer_comment: "first",
              User: { pkey: "u-1", name: "Alice" },
            },
            {
              pkey: "req-2",
              type: "site",
              title: "Completed Req",
              completed: true,
              User: { email: "bob@example.com" },
            },
            {
              pkey: "req-3",
              type: "item",
              title: "No User Req",
              completed: false,
            },
          ],
        };
      }
      return { data: {} };
    });

    render(<AdminPageClient initialTab="" />);

    // News tab loads by default
    await waitFor(() => {
      expect(screen.getByText("Pending Deal")).toBeInTheDocument();
    });
    expect(screen.getByText("N/A")).toBeInTheDocument();

    // Toggle include archived
    fireEvent.click(screen.getByLabelText("Include archived"));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/news/list-unpublished",
        expect.objectContaining({
          body: expect.stringContaining('"includeArchived":true'),
        }),
      );
    });

    // Publish, archive, and action failure on news
    fireEvent.click(screen.getAllByRole("button", { name: "Publish" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/publish-news/n-1", { method: "POST" });
      expect(messageSuccessMock).toHaveBeenCalledWith("News published.");
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Archive" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/archive-news/n-1", { method: "POST" });
      expect(messageSuccessMock).toHaveBeenCalledWith("News archived.");
    });

    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("action failed"));
    fireEvent.click(screen.getAllByRole("button", { name: "Publish" })[0]);
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("The action could not be completed.");
    });

    // Switch to Items tab
    fireEvent.click(screen.getByRole("button", { name: "Reviewing Items" }));
    await waitFor(() => {
      expect(screen.getByText("Draft Mouse")).toBeInTheDocument();
    });
    expect(screen.getByText("No image")).toBeInTheDocument();
    expect(screen.getByText("No timestamp")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Publish" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/publish-item/i-1", { method: "POST" });
      expect(messageSuccessMock).toHaveBeenCalledWith("Item published.");
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Archive" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/archive-item/i-1", { method: "POST" });
      expect(messageSuccessMock).toHaveBeenCalledWith("Item archived.");
    });

    // Switch to Events tab
    fireEvent.click(screen.getByRole("button", { name: "Events" }));
    await waitFor(() => {
      expect(screen.getByText("Summer Sale")).toBeInTheDocument();
    });
    expect(screen.getByRole("link", { name: "Alice" })).toHaveAttribute("href", "/user/u-1");
    expect(screen.getByText("Unknown")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Publish" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/publish-event/e-1", { method: "POST" });
      expect(messageSuccessMock).toHaveBeenCalledWith("Event published.");
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Archive" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/archive-event/e-1", { method: "POST" });
      expect(messageSuccessMock).toHaveBeenCalledWith("Event archived.");
    });

    // Switch to Requests tab: edit comment, complete request success & error
    fireEvent.click(screen.getByRole("button", { name: "Requests" }));
    await waitFor(() => {
      expect(screen.getByText("Add Brand")).toBeInTheDocument();
    });
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("bob@example.com")).toBeInTheDocument();
    expect(screen.getAllByText("No request description.").length).toBeGreaterThan(0);

    const textareas = screen.getAllByPlaceholderText("Reviewer comment");
    fireEvent.change(textareas[0], { target: { value: "Approved note" } });

    const completeButtons = screen.getAllByRole("button", { name: "Mark as complete" });
    fireEvent.click(completeButtons[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/admin/complete-request",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ pkey: "req-1", comment: "Approved note" }),
        }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Request marked complete.");
    });

    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("complete fail"));
    fireEvent.click(completeButtons[0]);
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't update that request.");
    });
  });

  it("manages users tab for admins and enforces read-only controls for moderators", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/permission") {
        return {
          data: [
            { pkey: "p-user", name: "User", type: "user" },
            { pkey: "p-mod", type: "moderator" },
            { pkey: "p-raw" },
          ],
        };
      }
      if (path === "/user/list") {
        return {
          data: [
            {
              pkey: "u-1",
              name: "Alex",
              email: "alex@example.com",
              last_signed_in_time: "2026-05-20T12:00:00.000Z",
              Permission: { name: "User" },
              active: true,
            },
            {
              pkey: "u-2",
              email: "no-name@example.com",
              active: false,
            },
            {
              active: false,
            },
          ],
        };
      }
      return { data: {} };
    });

    const { rerender } = render(<AdminPageClient initialTab="user" />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/permission");
      expect(screen.getByRole("link", { name: "Alex" })).toHaveAttribute("href", "/user/u-1");
    });

    // Update user permission: success & error
    fireEvent.click(screen.getByRole("button", { name: "p-user" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/permission/u-1/p-mod",
        { method: "PUT" },
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Permission updated.");
    });

    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("perm err"));
    fireEvent.click(screen.getByRole("button", { name: "p-user" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't update that permission.");
    });

    // Deactivate active user & activate inactive user & error
    fireEvent.click(screen.getByRole("switch", { name: "Active status for Alex" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/deactivate/u-1",
        { method: "POST" },
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("User status updated.");
    });

    fireEvent.click(screen.getByRole("switch", { name: "Active status for no-name@example.com" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/activate/u-2",
        { method: "POST" },
      );
    });

    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("status err"));
    fireEvent.click(screen.getByRole("switch", { name: "Active status for Alex" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't update that user.");
    });

    // Re-render as non-admin moderator: plain permission label, disabled switches, no /permission call
    fetchBackendWithAuthMock.mockClear();
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
      loading: false,
    });
    rerender(<AdminPageClient initialTab="user" />);

    await waitFor(() => {
      expect(screen.getByText("User")).toBeInTheDocument();
    });
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalledWith("/permission");
    expect(screen.getByRole("switch", { name: "Active status for Alex" })).toBeDisabled();
  });

  it("displays error toasts when tab data endpoints fail to load", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockRejectedValue(new Error("backend down"));

    render(<AdminPageClient initialTab="news" />);

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load unpublished news.");
    });

    fireEvent.click(screen.getByRole("button", { name: "Reviewing Items" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load unpublished items.");
    });
    expect(screen.getByText("No unpublished items.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Events" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load unpublished events.");
    });

    fireEvent.click(screen.getByRole("button", { name: "Requests" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load requests.");
    });

    fireEvent.click(screen.getByRole("button", { name: "Users" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load users.");
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load permission options.");
    });
  });

  it("shows who submitted unpublished news and items", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/news/list-unpublished") {
        return {
          data: [
            {
              pkey: "news-1",
              title: "Great deal",
              created_at: "2026-02-01T10:00:00.000Z",
              User_News_user_idToUser: { name: "Casey", email: "casey@example.com" },
            },
          ],
        };
      }
      if (path === "/item/list-unpublished") {
        return {
          data: [
            {
              pkey: "item-1",
              name: "Toy",
              created_at: "2026-02-02T10:00:00.000Z",
              User_Item_user_idToUser: { email: "dana@example.com" },
            },
          ],
        };
      }
      return { data: {} };
    });

    render(<AdminPageClient initialTab="news" />);

    await waitFor(() => {
      expect(screen.getByText("Casey")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Reviewing Items" }));

    await waitFor(() => {
      expect(screen.getByText("Submitted by dana@example.com")).toBeInTheDocument();
    });
  });

  it("browses entities with filters, history, and archive/delete actions", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(
      async (path: string, init?: { body?: string }) => {
        if (path === "/entity-admin/list") {
          const body = JSON.parse(init?.body ?? "{}") as { types?: string[] };
          if (body.types?.includes("news")) {
            return {
              data: [
                {
                  pkey: "n-9",
                  type: "news",
                  title: "Filtered Deal",
                  published: true,
                  created_at: "2026-05-20T12:00:00.000Z",
                },
              ],
              totalCount: 1,
            };
          }
          return {
            data: [
              {
                pkey: "n-1",
                type: "news",
                title: "Deal One",
                published: true,
                created_at: "2026-05-20T12:00:00.000Z",
              },
              {
                pkey: "i-1",
                type: "item",
                name: "Mouse",
                published: false,
                created_at: "2026-05-19T12:00:00.000Z",
              },
              {
                pkey: "b-1",
                type: "brand",
                name: "Sony",
                published: true,
                created_at: "2026-05-18T12:00:00.000Z",
              },
              {
                pkey: "e-1",
                type: "event",
                name: "Launch Party",
                published: true,
                created_at: "2026-05-17T12:00:00.000Z",
              },
            ],
            totalCount: 4,
          };
        }
        if (path === "/entity-admin/history/i-1") {
          return { data: [] };
        }
        if (path.startsWith("/entity-admin/history/")) {
          return {
            data: [
              {
                pkey: "h-1",
                action: "published",
                actor: "Mod Joe",
                summary: "manual",
                timestamp: "2026-05-21T09:00:00.000Z",
              },
              {
                pkey: "h-2",
                action: "created",
                actor: null,
                summary: null,
                timestamp: "2026-05-18T09:00:00.000Z",
              },
            ],
          };
        }
        return { data: {} };
      },
    );

    render(<AdminPageClient initialTab="entities" />);

    await waitFor(() => {
      expect(screen.getByText("Deal One")).toBeInTheDocument();
      expect(screen.getByText("Mouse")).toBeInTheDocument();
      expect(screen.getByText("Sony")).toBeInTheDocument();
      expect(screen.getByText("Launch Party")).toBeInTheDocument();
    });
    expect(screen.getAllByText("Published").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Unpublished")).toBeInTheDocument();

    // News rows archive and brand rows delete through existing admin endpoints
    const confirmButtons = screen.getAllByRole("button", { name: "confirm" });
    act(() => {
      fireEvent.click(confirmButtons[0]);
    });
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/archive-news/n-1", { method: "POST" });
      expect(messageSuccessMock).toHaveBeenCalledWith("Entity archived.");
    });

    act(() => {
      fireEvent.click(screen.getAllByRole("button", { name: "confirm" })[2]);
    });
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/delete-brand/b-1", { method: "POST" });
      expect(messageSuccessMock).toHaveBeenCalledWith("Entity deleted.");
    });

    // History modal for the first entity
    fireEvent.click(screen.getAllByRole("button", { name: "History" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/entity-admin/history/n-1");
      expect(screen.getByText(/Mod Joe/)).toBeInTheDocument();
      expect(screen.getByText(/System/)).toBeInTheDocument();
    });
    expect(screen.getByRole("dialog")).toHaveTextContent("published");
    fireEvent.click(screen.getByRole("button", { name: "close-modal" }));

    // A second entity with no history shows the empty state
    fireEvent.click(screen.getAllByRole("button", { name: "History" })[1]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/entity-admin/history/i-1");
      expect(screen.getByText("No history recorded yet.")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "close-modal" }));

    // Type filter reloads through the unified list endpoint
    fireEvent.click(screen.getByRole("button", { name: "Filter entities by type" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/entity-admin/list",
        expect.objectContaining({
          body: expect.stringContaining('"types":["news"]'),
        }),
      );
      expect(screen.getByText("Filtered Deal")).toBeInTheDocument();
    });

    // Name filter sends the search term to the unified endpoint
    fireEvent.change(screen.getByRole("textbox", { name: "Filter entities by name" }), {
      target: { value: "deal" },
    });
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/entity-admin/list",
        expect.objectContaining({
          body: expect.stringContaining('"name":"deal"'),
        }),
      );
    });

    // A failing reload surfaces the load-error toast
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("offline"));
    fireEvent.change(screen.getByRole("textbox", { name: "Filter entities by name" }), {
      target: { value: "deals" },
    });
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load entities.");
    });
  });

  it("blocks program creation without a name or offering", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/list") {
        return { data: [] };
      }
      return { data: {} };
    });

    render(<AdminPageClient initialTab="programs" />);

    await waitFor(() => {
      expect(screen.getByText("No programs yet.")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Create program" }));
    expect(messageErrorMock).toHaveBeenCalledWith(
      "Program name and offering are required.",
    );
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalledWith(
      "/program/create",
      expect.anything(),
    );
  });

  it("manages programs in the programs tab", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/list") {
        return {
          data: [
            {
              pkey: "prog-1",
              name: "Tax Pay Card",
              type: "credit_card",
              benefit_type: "tax_exempt",
              entity_id: "site-1",
              entity_type: "s",
              offering_name: "BHPhoto",
              active: true,
            },
            {
              pkey: "prog-2",
              name: "Costco Access",
              type: "membership",
              benefit_type: "info",
              entity_id: "site-2",
              entity_type: "s",
              offering_name: "Costco",
              active: false,
            },
          ],
        };
      }
      if (path === "/brand/list") {
        return { data: [{ pkey: "brand-1", name: "Nike" }] };
      }
      if (path === "/site/list") {
        return {
          data: [
            { pkey: "site-1", name: "BHPhoto" },
            { pkey: "site-2", name: "Costco" },
          ],
        };
      }
      return { data: { ok: true } };
    });

    render(<AdminPageClient initialTab="programs" />);

    await waitFor(() => {
      expect(screen.getByText("Tax Pay Card")).toBeInTheDocument();
      expect(screen.getByText("Costco Access")).toBeInTheDocument();
    });
    expect(screen.getAllByText(/^credit card$/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^membership$/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Saves sales tax")).toBeInTheDocument();
    expect(screen.getByText("Info only")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tax Pay Card" })).toHaveAttribute(
      "href",
      "/programs/prog-1",
    );
    expect(screen.getByRole("link", { name: "BHPhoto" })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );

    // Activate the inactive program
    const switches = screen.getAllByRole("switch");
    act(() => {
      fireEvent.click(switches[1]);
    });
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/program/prog-2", {
        method: "PUT",
        body: JSON.stringify({ active: true }),
      });
      expect(messageSuccessMock).toHaveBeenCalledWith("Program activated.");
    });

    // Create a new percent_off program with benefit value, sign-up URL, and steps
    fireEvent.change(screen.getByRole("textbox", { name: "Program name" }), {
      target: { value: "5% Back Card" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Program offering" }));
    fireEvent.click(
      screen.getByTestId("select-opt-Program benefit type-percent_off"),
    );
    // Missing positive benefit value triggers validation error
    fireEvent.click(screen.getByRole("button", { name: "Create program" }));
    expect(messageErrorMock).toHaveBeenCalledWith(
      "Please enter a positive benefit value.",
    );

    fireEvent.change(screen.getByLabelText("Program benefit value"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Program sign-up URL" }), {
      target: { value: "https://example.com/signup" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Program description" }), {
      target: { value: "Save 5% on every order." },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Program sign-up steps" }), {
      target: { value: "1. Apply online\n2. Add card to wallet" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create program" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/program/create", {
        method: "POST",
        body: JSON.stringify({
          entity_type: "brand",
          entity_id: "brand-1",
          name: "5% Back Card",
          type: "credit_card",
          benefit_type: "percent_off",
          benefit_value: 5,
          signup_url: "https://example.com/signup",
          signup_steps: "1. Apply online\n2. Add card to wallet",
          description: "Save 5% on every order.",
        }),
      });
      expect(messageSuccessMock).toHaveBeenCalledWith("Program created.");
    });

    // Delete the first program
    act(() => {
      fireEvent.click(screen.getAllByRole("button", { name: "confirm" })[0]);
    });
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/program/prog-1", {
        method: "DELETE",
      });
      expect(messageSuccessMock).toHaveBeenCalledWith("Program deleted.");
    });
  });

  it("lists brands and sites for admins and deletes through the cascade endpoints", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/brand/list") {
        return {
          data: [
            {
              pkey: "brand-1",
              name: "Nike",
              published: true,
              created_at: "2026-01-01T00:00:00.000Z",
            },
          ],
        };
      }
      if (path === "/site/list") {
        return {
          data: [
            {
              pkey: "site-1",
              name: "Acme",
              published: true,
              created_at: "2026-01-02T00:00:00.000Z",
            },
          ],
        };
      }
      if (path === "/brand/list-unpublished" || path === "/site/list-unpublished") {
        return { data: [] };
      }
      return { data: { deleted: true } };
    });

    render(<AdminPageClient initialTab="catalog" />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/brand/list",
        expect.objectContaining({ method: "POST" }),
      );
      expect(screen.getByText("Nike")).toBeInTheDocument();
      expect(screen.getByText("Acme")).toBeInTheDocument();
    });

    const confirmButtons = screen.getAllByRole("button", { name: "confirm" });
    act(() => {
      fireEvent.click(confirmButtons[0]);
    });

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/delete-brand/brand-1", { method: "POST" });
      expect(messageSuccessMock).toHaveBeenCalledWith("Brand deleted.");
    });

    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: "confirm" })).toHaveLength(2);
    });
    act(() => {
      fireEvent.click(screen.getAllByRole("button", { name: "confirm" })[1]);
    });

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/delete-site/site-1", { method: "POST" });
      expect(messageSuccessMock).toHaveBeenCalledWith("Site deleted.");
    });
  });

  it("toggles published state for brands and sites from the catalog", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/brand/list") {
        return {
          data: [
            {
              pkey: "brand-1",
              name: "Nike",
              published: true,
              created_at: "2026-01-01T00:00:00.000Z",
            },
          ],
        };
      }
      if (path === "/brand/list-unpublished") {
        return {
          data: [
            {
              pkey: "brand-2",
              name: "Draft Brand",
              published: false,
              created_at: "2026-01-03T00:00:00.000Z",
            },
          ],
        };
      }
      if (path === "/site/list") {
        return {
          data: [
            {
              pkey: "site-1",
              name: "Acme",
              published: true,
              created_at: "2026-01-02T00:00:00.000Z",
            },
          ],
        };
      }
      if (path === "/site/list-unpublished") {
        return { data: [] };
      }
      return { data: { toggled: true } };
    });

    render(<AdminPageClient initialTab="catalog" />);

    await waitFor(() => {
      expect(screen.getByText("Nike")).toBeInTheDocument();
      expect(screen.getByText("Draft Brand")).toBeInTheDocument();
      expect(screen.getAllByText("Published")).toHaveLength(2);
      expect(screen.getByText("Unpublished")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/brand/published/brand-2", {
        method: "PUT",
        body: JSON.stringify({ published: true }),
      });
      expect(messageSuccessMock).toHaveBeenCalledWith("Brand published.");
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Unpublish" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/brand/published/brand-1", {
        method: "PUT",
        body: JSON.stringify({ published: false }),
      });
      expect(messageSuccessMock).toHaveBeenCalledWith("Brand unpublished.");
    });
  });

  it("reports a load failure for the brands and sites tab", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockRejectedValue(new Error("offline"));

    render(<AdminPageClient initialTab="catalog" />);

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load brands and sites.");
    });
    expect(screen.getByText("No brands.")).toBeInTheDocument();
    expect(screen.getByText("No sites.")).toBeInTheDocument();
  });

  it("hides the catalog tab from moderators", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });

    render(<AdminPageClient initialTab="news" />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalled();
    });
    expect(screen.queryByRole("button", { name: "Brands & Sites" })).toBeNull();

    // Moderators can open and refresh the Scraping Targets overview tab
    fireEvent.click(screen.getByRole("button", { name: "Scraping Targets" }));
    expect(
      screen.getByTestId("admin-scraping-targets-panel"),
    ).toHaveAttribute("data-refresh", "0");
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(
      screen.getByTestId("admin-scraping-targets-panel"),
    ).toHaveAttribute("data-refresh", "1");
  });

  it("filters requests by type, saves comments, denies requests, and jumps to target management tabs", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path.startsWith("/admin/requests")) {
        return {
          data: [
            {
              pkey: "req-cat",
              type: "category",
              title: "Add Smart Home category",
              description: "Please add Smart Home > Doorbells",
              status: "pending",
              completed: false,
              created_at: "2026-12-20T10:00:00Z",
              User: { pkey: "u-1", name: "Alice" },
            },
            {
              pkey: "req-prog",
              type: "program",
              title: "Update Payboo perks",
              description: "Clarify online tax savings",
              status: "denied",
              completed: true,
              created_at: "2026-12-19T10:00:00Z",
              User: { pkey: "u-2", name: "Bob" },
            },
          ],
        };
      }
      return { data: {} };
    });

    render(<AdminPageClient initialTab="request" />);

    await waitFor(() => {
      expect(screen.getByText("Add Smart Home category")).toBeInTheDocument();
      expect(screen.getByText("Update Payboo perks")).toBeInTheDocument();
    });

    expect(screen.getByText("Item Category")).toBeInTheDocument();
    expect(screen.getByText("Program")).toBeInTheDocument();
    expect(screen.getByText("Denied")).toBeInTheDocument();

    // Filter requests by category type
    fireEvent.click(
      screen.getByTestId("select-opt-Filter requests by type-category"),
    );
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/admin/requests/incomplete?requestType=category",
      );
      expect(screen.queryByText("Update Payboo perks")).not.toBeInTheDocument();
    });

    // Save reviewer comment
    const commentBox = screen.getByPlaceholderText("Reviewer comment");
    fireEvent.change(commentBox, { target: { value: "Reviewing category tree" } });
    fireEvent.click(screen.getByRole("button", { name: "Save comment" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/admin/save-request-comment",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            pkey: "req-cat",
            comment: "Reviewing category tree",
          }),
        }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Reviewer comment saved.");
    });

    // Deny request via Popconfirm confirm button
    fireEvent.change(screen.getByPlaceholderText("Reviewer comment"), {
      target: { value: "Out of scope" },
    });
    fireEvent.click(screen.getByRole("button", { name: "confirm" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/admin/complete-request",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            pkey: "req-cat",
            comment: "Out of scope",
            status: "denied",
          }),
        }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Request denied.");
    });

    // Filter requests by Fulfilled (accepted) and Denied statuses
    fireEvent.click(screen.getByTestId("select-opt-Filter requests-accepted"));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/admin/requests/accepted?requestType=category",
      );
    });

    fireEvent.click(screen.getByTestId("select-opt-Filter requests-denied"));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/admin/requests/denied?requestType=category",
      );
    });

    // Quick-jump to Item categories tab
    fireEvent.click(
      screen.getByRole("button", { name: "Manage in Item categories" }),
    );
    expect(screen.getByTestId("taxonomy-manager-category")).toBeInTheDocument();
  });
});
