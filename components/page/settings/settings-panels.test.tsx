import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  SettingsEntityListPanel,
  SettingsMessagesPanel,
  SettingsPostedNewsTable,
  SettingsRequestsPanel,
  SettingsSignInPrompt,
  SettingsStatsPanel,
  SettingsUnpublishedEntitiesPanel,
  SettingsUsersPanel,
  SettingsWatchItemsPanel,
} from "./settings-panels";

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn() }),
  useLocaleOrDefault: () => "en",
}));

vi.mock("antd", () => {
  const Table = <T extends Record<string, unknown>>({
    dataSource = [],
    columns = [],
    rowKey,
    pagination,
    locale,
    expandable,
    onChange,
    onRow,
  }: {
    dataSource?: T[];
    columns?: Array<{
      key?: string;
      dataIndex?: string;
      render?: (value: unknown, record: T) => React.ReactNode;
      sorter?: (a: T, b: T) => number;
      onFilter?: (value: string | number | boolean, record: T) => boolean;
      filters?: Array<{ text: string; value: string }>;
    }>;
    rowKey?: string | ((record: T) => string);
    pagination?:
      | false
      | {
          current?: number;
          total?: number;
          onChange?: (page: number) => void;
        };
    locale?: { emptyText?: React.ReactNode };
    expandable?: {
      expandedRowRender?: (record: T) => React.ReactNode;
      rowExpandable?: (record: T) => boolean;
    };
    onChange?: (
      pagination: unknown,
      filters: Record<string, (string | number | boolean)[] | null>,
    ) => void;
    onRow?: (record: T) => {
      className?: string;
      onClick?: (event: React.MouseEvent<HTMLElement>) => void;
    };
  }) => {
    if (!dataSource.length) {
      return <div>{locale?.emptyText ?? null}</div>;
    }

    const sortableColumn = columns.find((column) => typeof column.sorter === "function");
    const filterableColumn = columns.find(
      (column) => typeof column.onFilter === "function" && column.filters?.length,
    );

    return (
      <div>
        {onChange ? (
          <>
            <button
              type="button"
              data-testid="table-filter-change"
              onClick={() => onChange({}, { status: ["accepted", "pending"] })}
            >
              trigger-change
            </button>
            <button
              type="button"
              data-testid="table-filter-clear"
              onClick={() => onChange({}, { status: null })}
            >
              trigger-clear
            </button>
          </>
        ) : null}
        {sortableColumn?.sorter && dataSource.length > 1 ? (
          <button
            type="button"
            data-testid="table-sort-trigger"
            onClick={() => {
              const sorted = [...dataSource].sort(sortableColumn.sorter);
              void sorted;
            }}
          >
            trigger-sort
          </button>
        ) : null}
        {filterableColumn?.onFilter && filterableColumn.filters?.length ? (
          <button
            type="button"
            data-testid="table-column-filter-trigger"
            onClick={() => {
              for (const filter of filterableColumn.filters ?? []) {
                for (const record of dataSource) {
                  filterableColumn.onFilter?.(filter.value, record);
                }
              }
            }}
          >
            trigger-column-filter
          </button>
        ) : null}
        {pagination && typeof pagination === "object" && pagination.onChange ? (
          <button
            type="button"
            data-testid="table-page-next"
            onClick={() => pagination.onChange?.((pagination.current ?? 1) + 1)}
          >
            next-page
          </button>
        ) : null}
        {dataSource.map((record, rowIndex) => {
          const resolvedKey =
            typeof rowKey === "function"
              ? rowKey(record)
              : typeof rowKey === "string" && record[rowKey] != null
                ? String(record[rowKey])
                : String(record.pkey ?? rowIndex);

          return (
            <div key={resolvedKey} data-row-key={resolvedKey} {...onRow?.(record)}>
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
              {expandable?.expandedRowRender &&
              (expandable.rowExpandable ? expandable.rowExpandable(record) : true) ? (
                <div>{expandable.expandedRowRender(record)}</div>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  };

  const TextArea = ({
    value,
    onChange,
    onKeyDown,
    placeholder,
    disabled,
    rows,
    "aria-label": ariaLabel,
  }: {
    value?: string;
    onChange?: (event: { target: { value: string } }) => void;
    onKeyDown?: React.KeyboardEventHandler<HTMLTextAreaElement>;
    placeholder?: string;
    disabled?: boolean;
    rows?: number;
    "aria-label"?: string;
  }) => (
    <textarea
      value={value}
      onChange={(event) => onChange?.({ target: { value: event.target.value } })}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      aria-label={ariaLabel}
      disabled={disabled}
      rows={rows}
    />
  );

  const Search = ({
    value,
    onChange,
    onSearch,
    placeholder,
  }: {
    value?: string;
    onChange?: (event: { target: { value: string } }) => void;
    onSearch?: (value: string) => void;
    placeholder?: string;
  }) => (
    <div>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange?.({ target: { value: event.target.value } })}
      />
      <button type="button" onClick={() => onSearch?.(String(value ?? ""))}>
        search-submit
      </button>
    </div>
  );

  const Select = ({
    value,
    placeholder,
    disabled,
    options = [],
    onClick,
    onChange,
  }: {
    value?: string;
    placeholder?: string;
    disabled?: boolean;
    options?: Array<{ label: string; value: string }>;
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
    onChange?: (value: string) => void;
  }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        const next = options.find((option) => option.value !== value) ?? options[0];
        if (next) {
          onChange?.(next.value);
        }
      }}
    >
      {value ?? placeholder ?? "select"}
    </button>
  );

  return {
    Empty: ({ description }: { description?: React.ReactNode }) => <div>{description}</div>,
    Table,
    Tag: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
    Tooltip: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    Avatar: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
    Input: { TextArea, Search },
    Button: ({
      children,
      onClick,
      disabled,
      icon,
    }: {
      children?: React.ReactNode;
      onClick?: React.MouseEventHandler<HTMLButtonElement>;
      disabled?: boolean;
      icon?: React.ReactNode;
    }) => (
      <button type="button" onClick={onClick} disabled={disabled}>
        {icon}
        {children}
      </button>
    ),
    Popconfirm: ({
      children,
      onConfirm,
    }: {
      children?: React.ReactNode;
      onConfirm?: React.MouseEventHandler<HTMLButtonElement>;
    }) => (
      <div>
        {children}
        <button type="button" onClick={onConfirm}>
          confirm
        </button>
      </div>
    ),
    Select,
  };
});

vi.mock("next/image", () => ({
  default: ({ alt }: { alt?: string }) => <span data-testid="next-image">{alt ?? ""}</span>,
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

vi.mock("@/components/page/shared/app-button-link", () => ({
  AppButtonLink: ({
    href,
    children,
  }: {
    href: string;
    children?: React.ReactNode;
  }) => <a href={href}>{children}</a>,
}));

const settingsMessages = getCommonMessages("en").settings;

describe("SettingsMessagesPanel", () => {
  it("shows the conversation loading copy instead of the select-thread placeholder while detail is loading", () => {
    render(
      <SettingsMessagesPanel
        loading={false}
        detailLoading
        threads={[{ pkey: "thread-1", name: "Alex", preview: "Latest reply" }]}
        selectedThreadId="thread-1"
        setSelectedThreadId={() => {}}
        threadMessages={[]}
        profileId="self-1"
        threadText=""
        setThreadText={() => {}}
        onSendMessage={() => {}}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );

    expect(screen.getByText(settingsMessages.messages.loadingConversation)).toBeInTheDocument();
    expect(screen.queryByText(settingsMessages.messages.selectThread)).not.toBeInTheDocument();
    expect(screen.queryByText(settingsMessages.messages.noMessages)).not.toBeInTheDocument();
  });

  it("renders thread messages through the markdown renderer", () => {
    render(
      <SettingsMessagesPanel
        loading={false}
        detailLoading={false}
        threads={[{ pkey: "thread-1", name: "Alex", preview: "Latest reply" }]}
        selectedThreadId="thread-1"
        setSelectedThreadId={() => {}}
        threadMessages={[
          {
            pkey: "message-1",
            content: "**Bold update** [docs](https://example.com)",
            sender_id: "self-1",
            timestamp: "2026-05-21T10:00:00.000Z",
          },
        ]}
        profileId="self-1"
        threadText=""
        setThreadText={() => {}}
        onSendMessage={() => {}}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );

    const boldText = screen.getByText("Bold update");
    const link = screen.getByRole("link", { name: "docs" });

    expect(boldText.tagName).toBe("STRONG");
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText("May 21")).toBeInTheDocument();
  });

  it("renders the unified rich-text composer with formatting toolbar and live markdown preview", () => {
    const setThreadText = vi.fn();
    render(
      <SettingsMessagesPanel
        loading={false}
        detailLoading={false}
        threads={[{ pkey: "thread-1", name: "Alex", preview: "Latest reply" }]}
        selectedThreadId="thread-1"
        setSelectedThreadId={() => {}}
        threadMessages={[]}
        profileId="self-1"
        threadText="**Previewed reply**"
        setThreadText={setThreadText}
        onSendMessage={() => {}}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );

    expect(screen.getByRole("group", { name: /Formatting/i })).toBeInTheDocument();
    expect(screen.getByText("Preview")).toBeInTheDocument();
    expect(screen.getByText("Previewed reply").tagName).toBe("STRONG");
  });

  it("renders request descriptions and reviewer comments through markdown in non-admin view", () => {
    render(
      <SettingsRequestsPanel
        loading={false}
        requests={[
          {
            pkey: "request-1",
            title: "Draft request",
            description: "**Need help** with [details](https://example.com)",
            reviewer_comment: "_Reviewed_",
            status: "accepted",
          },
        ]}
        settingsMessages={settingsMessages}
        isAdminRequestView={false}
        requestStatusFilters={[]}
        setRequestStatusFilters={() => {}}
        formatRequestTitle={(record) => record.title ?? "Untitled"}
        buildRequestHref={() => "/request/1"}
        canOpenRequestDraftEditor={() => false}
        onOpenRequestEditor={() => {}}
        renderRequestOwner={() => "Reviewer"}
        formatRequestStatus={(record) => record.status ?? "pending"}
        requestActionId={null}
        requestCommentDrafts={{}}
        onRequestCommentDraftChange={() => {}}
        onReviewRequestAction={() => {}}
        onSaveReviewerComment={() => {}}
      />,
    );

    expect(screen.getByRole("link", { name: "Draft request" })).toHaveAttribute("href", "/request/1");
    expect(screen.getByText("Need help").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: "details" })).toHaveAttribute("target", "_blank");
    expect(screen.getByText("Reviewed").tagName).toBe("EM");
  });

  it("forwards request status filter changes and admin reviewer comment edits", () => {
    const setRequestStatusFilters = vi.fn();
    const onRequestCommentDraftChange = vi.fn();
    const onReviewRequestAction = vi.fn();
    const onSaveReviewerComment = vi.fn();

    render(
      <SettingsRequestsPanel
        loading={false}
        requests={[
          {
            pkey: "request-1",
            title: "Draft request",
            description: "Body",
            reviewer_comment: "",
            status: "pending",
          },
        ]}
        settingsMessages={settingsMessages}
        isAdminRequestView
        requestStatusFilters={[]}
        setRequestStatusFilters={setRequestStatusFilters}
        formatRequestTitle={(record) => record.title ?? "Untitled"}
        buildRequestHref={() => null}
        canOpenRequestDraftEditor={() => true}
        onOpenRequestEditor={() => {}}
        renderRequestOwner={() => "Submitter"}
        formatRequestStatus={(record) => record.status ?? "pending"}
        requestActionId={null}
        requestCommentDrafts={{ "request-1": "Existing draft" }}
        onRequestCommentDraftChange={onRequestCommentDraftChange}
        onReviewRequestAction={onReviewRequestAction}
        onSaveReviewerComment={onSaveReviewerComment}
      />,
    );

    fireEvent.click(screen.getByTestId("table-filter-change"));
    expect(setRequestStatusFilters).toHaveBeenCalledWith(["accepted", "pending"]);

    fireEvent.click(screen.getByRole("button", { name: "check" }));
    expect(onReviewRequestAction).toHaveBeenCalledWith(
      expect.objectContaining({ pkey: "request-1" }),
      "accepted",
      "Request marked as accepted.",
    );

    fireEvent.click(screen.getByRole("button", { name: "close" }));
    fireEvent.click(screen.getByRole("button", { name: "confirm" }));
    expect(onReviewRequestAction).toHaveBeenCalledWith(
      expect.objectContaining({ pkey: "request-1" }),
      "denied",
      "Request denied.",
    );

    fireEvent.change(screen.getByPlaceholderText("Add reviewer comment"), {
      target: { value: "Updated draft" },
    });
    expect(onRequestCommentDraftChange).toHaveBeenCalledWith("request-1", "Updated draft");

    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSaveReviewerComment).toHaveBeenCalledWith(
      expect.objectContaining({ pkey: "request-1" }),
    );
  });

  it("renders status filter tabs with counts and filters rows by request type pills", () => {
    const setRequestStatusFilters = vi.fn();
    const allRequests = [
      {
        pkey: "req-1",
        title: "Add Costco deal",
        type: "item",
        status: "pending",
      },
      {
        pkey: "req-2",
        title: "Report broken link",
        type: "bug",
        status: "pending",
      },
      {
        pkey: "req-3",
        title: "Completed brand fix",
        type: "brand",
        status: "accepted",
      },
      {
        pkey: "req-4",
        title: "Denied request",
        type: "site",
        status: "denied",
      },
    ];

    render(
      <SettingsRequestsPanel
        loading={false}
        requests={allRequests.slice(0, 2)}
        allRequests={allRequests}
        settingsMessages={settingsMessages}
        isAdminRequestView={false}
        requestStatusFilters={["pending"]}
        setRequestStatusFilters={setRequestStatusFilters}
        formatRequestTitle={(record) => record.title ?? "Untitled"}
        buildRequestHref={() => null}
        canOpenRequestDraftEditor={() => false}
        onOpenRequestEditor={() => {}}
        renderRequestOwner={() => "Reviewer"}
        formatRequestStatus={(record) => record.status ?? "pending"}
        requestActionId={null}
        requestCommentDrafts={{}}
        onRequestCommentDraftChange={() => {}}
        onReviewRequestAction={() => {}}
        onSaveReviewerComment={() => {}}
      />,
    );

    expect(screen.getByRole("tab", { name: /Pending.*\(2\)/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Accepted.*\(1\)/ })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("tab", { name: /Denied.*\(1\)/ })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("tab", { name: /All.*\(4\)/ })).toHaveAttribute("aria-selected", "false");

    fireEvent.click(screen.getByRole("button", { name: /Bug.*\(1\)/i }));
    expect(screen.getByText("Report broken link")).toBeInTheDocument();
    expect(screen.queryByText("Add Costco deal")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Accepted.*\(1\)/ }));
    expect(setRequestStatusFilters).toHaveBeenCalledWith(["accepted"]);

    fireEvent.click(screen.getByRole("tab", { name: /All.*\(4\)/ }));
    expect(setRequestStatusFilters).toHaveBeenCalledWith([]);
  });

  it("selects unpublished entities from row clicks but ignores nested interactive controls", () => {
    const onSelectEntity = vi.fn();

    render(
      <SettingsUnpublishedEntitiesPanel
        loading={false}
        items={[
          {
            key: "item-1",
            kind: "item",
            entity: {
              pkey: "item-1",
              name: "Pending Item",
              created_at: "2026-05-21T10:00:00.000Z",
              updated_at: "2026-05-21T12:00:00.000Z",
            },
          },
        ]}
        locale="en"
        formatDate={() => "May 21"}
        onSelectEntity={onSelectEntity}
        renderEntityCreator={() => <button type="button">Owner action</button>}
        totalCount={1}
      />,
    );

    fireEvent.click(screen.getByText("Pending Item"));
    expect(onSelectEntity).toHaveBeenCalledWith(
      expect.objectContaining({ key: "item-1" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Owner action" }));
    expect(onSelectEntity).toHaveBeenCalledTimes(1);
  });

  it("forwards user search and permission change actions", () => {
    const onSearchDraftChange = vi.fn();
    const onSearch = vi.fn();
    const onPermissionChange = vi.fn();

    render(
      <SettingsUsersPanel
        loading={false}
        users={[
          {
            pkey: "user-1",
            name: "Alex",
            email: "alex@example.com",
            Permission: { pkey: "perm-default", type: "default", name: "Default" },
          },
          {
            pkey: "user-2",
            name: "Taylor",
            email: "taylor@example.com",
          },
        ]}
        locale="en"
        formatDate={() => "May 21"}
        searchDraft="alex"
        onSearchDraftChange={onSearchDraftChange}
        onSearch={onSearch}
        currentPage={1}
        totalUsers={2}
        permissionFilters={[{ text: "Default", value: "default" }]}
        resolvePermissionLabel={(record) =>
          typeof record?.name === "string" ? record.name : "User"
        }
        resolvePermissionFilterValue={() => "default"}
        resolveCurrentPermissionPkey={(record) =>
          record.pkey === "user-1" ? "perm-default" : null
        }
        isPermissionChangeDisabled={() => false}
        permissionActionId={null}
        permissionOptions={[
          { pkey: "perm-default", name: "Default", type: "default" },
          { pkey: "perm-moderator", name: "Moderator", type: "moderator" },
          { pkey: "perm-type", name: null, type: "reviewer" },
          { pkey: "perm-raw", name: null, type: null },
        ]}
        onPermissionChange={onPermissionChange}
        onPageChange={() => {}}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Search by name or email"), {
      target: { value: "alex updated" },
    });
    expect(onSearchDraftChange).toHaveBeenCalledWith("alex updated");

    fireEvent.click(screen.getByRole("button", { name: "search-submit" }));
    expect(onSearch).toHaveBeenCalledWith("alex");

    fireEvent.click(screen.getByRole("button", { name: "perm-default" }));
    expect(onPermissionChange).toHaveBeenCalledWith(
      expect.objectContaining({ pkey: "user-1" }),
      "perm-moderator",
    );
  });

  it("renders SettingsEntityListPanel across news, item, brand, site, and empty states", () => {
    const { rerender } = render(
      <SettingsEntityListPanel
        kind="news"
        items={[]}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );
    expect(screen.getByText(settingsMessages.watchList.empty)).toBeInTheDocument();

    rerender(
      <SettingsEntityListPanel
        kind="news"
        items={[
          {
            pkey: "news-1",
            title: "Deal One",
            media: ["https://cdn.example.com/deal.png"],
            price: 49.99,
            created_at: "2026-05-21T10:00:00.000Z",
          },
          {
            pkey: "news-2",
            title: "Deal Two",
          },
        ]}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={(val) => (val ? "May 21" : null)}
      />,
    );
    expect(screen.getByRole("heading", { name: "Deal One" })).toBeInTheDocument();
    expect(screen.getByText("$49.99")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Deal One" })).toHaveAttribute(
      "src",
      "https://cdn.example.com/deal.png",
    );
    expect(screen.getByText(settingsMessages.watchList.noImage)).toBeInTheDocument();

    rerender(
      <SettingsEntityListPanel
        kind="item"
        items={[{ pkey: "item-1", name: "Headphones" }]}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => null}
      />,
    );
    expect(screen.getByRole("link", { name: settingsMessages.watchList.manage })).toHaveAttribute(
      "href",
      "/home?item=item-1",
    );
    expect(
      screen.getByRole("link", { name: settingsMessages.watchList.notification }),
    ).toHaveAttribute("href", "/home?item=item-1");

    rerender(
      <SettingsEntityListPanel
        kind="brand"
        items={[{ pkey: "brand-1", name: "Sony" }]}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );
    expect(screen.getByRole("link", { name: /Sony/ })).toHaveAttribute("href", "/brand-detail/brand-1");

    rerender(
      <SettingsEntityListPanel
        kind="site"
        items={[{ pkey: "site-1", name: "Best Buy" }]}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );
    expect(screen.getByRole("link", { name: /Best Buy/ })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );
  });

  it("renders SettingsWatchItemsPanel for empty and populated watchlists", () => {
    const { rerender } = render(
      <SettingsWatchItemsPanel
        items={[]}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );
    expect(screen.getByText(settingsMessages.watchList.empty)).toBeInTheDocument();

    rerender(
      <SettingsWatchItemsPanel
        items={[
          {
            pkey: "item-1",
            name: "Camera",
            media: ["https://cdn.example.com/camera.png"],
            updated_at: "2026-05-21T10:00:00.000Z",
          },
          {
            pkey: "item-2",
            name: "Tripod",
          },
        ]}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={(val) => (val ? "May 21" : null)}
      />,
    );

    expect(screen.getByRole("link", { name: /Camera/ })).toHaveAttribute(
      "href",
      "/home?item=item-1",
    );
    expect(screen.getByRole("img", { name: "Camera" })).toHaveAttribute(
      "src",
      "https://cdn.example.com/camera.png",
    );
    expect(screen.getByText(settingsMessages.watchList.noImage)).toBeInTheDocument();

    // Compact list layout with both Link and button callback modes
    const onSelectItem = vi.fn();
    rerender(
      <SettingsWatchItemsPanel
        items={[{ pkey: "item-1", name: "Camera", updated_at: "2026-05-21T10:00:00.000Z" }]}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={(val) => (val ? "May 21" : null)}
        layout="list"
        onSelectItem={onSelectItem}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Camera/ }));
    expect(onSelectItem).toHaveBeenCalledWith(
      expect.objectContaining({ pkey: "item-1", name: "Camera" }),
    );
  });

  it("renders SettingsPostedNewsTable including sorting, published badges, and missing ids/dates", () => {
    const { rerender } = render(
      <SettingsPostedNewsTable items={[]} locale="en" formatDate={() => "May 21"} />,
    );
    expect(screen.getByText("No posted news yet.")).toBeInTheDocument();

    rerender(
      <SettingsPostedNewsTable
        items={[
          {
            pkey: "news-1",
            title: "Published Deal",
            updated_at: "2026-05-21T10:00:00.000Z",
            published: true,
          },
          {
            title: "Draft Without Id",
            updated_at: "invalid-date",
            published: false,
          },
          {
            pkey: "news-3",
            title: "No Date Deal",
            published: 1,
          },
        ]}
        locale="en"
        formatDate={(val) => (val === "2026-05-21T10:00:00.000Z" ? "May 21" : null)}
      />,
    );

    expect(screen.getByRole("link", { name: "Published Deal" })).toHaveAttribute(
      "href",
      "/news-detail/news-1",
    );
    expect(screen.getByText("Draft Without Id")).toBeInTheDocument();
    expect(screen.getAllByText("Published")).toHaveLength(2);
    expect(screen.getByText("Unpublished")).toBeInTheDocument();
    expect(screen.getAllByText("N/A")).toHaveLength(2);

    fireEvent.click(screen.getByTestId("table-sort-trigger"));
  });

  it("renders SettingsStatsPanel across all activity types, links, row keys, and filters", () => {
    const activities: Array<Record<string, unknown>> = [
      // watch: news, item, brand, site, missing
      {
        pkey: "act-w-news",
        entity_type: "w",
        timestamp: "2026-05-21T10:00:00.000Z",
        User_watch: { Entity: { News: { pkey: "n-1", title: "TV Deal" } } },
      },
      {
        id: "act-w-item",
        entity_type: "w",
        User_watch: { Entity: { Item: { pkey: "i-1", name: "OLED TV" } } },
      },
      {
        uuid: "act-w-brand",
        entity_type: "w",
        User_watch: { Entity: { Brand: { pkey: "b-1", name: "LG" } } },
      },
      {
        entity_type: "w",
        created_at: "2026-05-20T00:00:00.000Z",
        activity_type: "watch",
        target_id: "s-1",
        User_watch: { Entity: { Site: { pkey: "s-1", name: "Best Buy" } } },
      },
      {
        entity_type: "w",
        User_watch: {},
      },
      // price alert: with item, with item missing id, without item
      {
        pkey: "act-p-1",
        entity_type: "p",
        User_price_notification: { Item: { pkey: "i-2", name: "Mouse" } },
      },
      {
        pkey: "act-p-2",
        entity_type: "p",
        User_price_notification: {},
      },
      // reactions: comment liked/disliked with/without entity
      {
        pkey: "act-l-c1",
        entity_type: "l",
        User_mood_foreign_activity: {
          mood: 1,
          Activity: { User_comment: { Entity: { News: { pkey: "n-2", title: "Deal 2" } } } },
        },
      },
      {
        pkey: "act-l-c2",
        entity_type: "l",
        User_mood_foreign_activity: {
          mood: 0,
          Activity: { User_comment: { Entity: { News: { pkey: "n-3", title: "Deal 3" } } } },
        },
      },
      {
        pkey: "act-l-c3",
        entity_type: "l",
        User_mood_foreign_activity: { mood: true, Activity: { User_comment: {} } },
      },
      {
        pkey: "act-l-c4",
        entity_type: "l",
        User_mood_foreign_activity: { mood: false, Activity: { User_comment: {} } },
      },
      // reactions: review (rating with review string) liked/disliked with/without entity
      {
        pkey: "act-l-rv1",
        entity_type: "l",
        User_mood_foreign_activity: {
          mood: "1",
          Activity: {
            User_rating: { review: "Great!", Entity: { Item: { pkey: "i-3", name: "Keyboard" } } },
          },
        },
      },
      {
        pkey: "act-l-rv2",
        entity_type: "l",
        User_mood_foreign_activity: {
          mood: 0,
          Activity: {
            User_rating: { review: "Bad", Entity: { Item: { pkey: "i-4", name: "Webcam" } } },
          },
        },
      },
      {
        pkey: "act-l-rv3",
        entity_type: "l",
        User_mood_foreign_activity: { mood: 1, Activity: { User_rating: { review: "Ok" } } },
      },
      {
        pkey: "act-l-rv4",
        entity_type: "l",
        User_mood_foreign_activity: { mood: 0, Activity: { User_rating: { review: "No" } } },
      },
      // reactions: rating without review string liked/disliked with/without entity
      {
        pkey: "act-l-rt1",
        entity_type: "l",
        User_mood_foreign_activity: {
          mood: 1,
          Activity: { User_rating: { Entity: { Brand: { pkey: "b-2", name: "Apple" } } } },
        },
      },
      {
        pkey: "act-l-rt2",
        entity_type: "l",
        User_mood_foreign_activity: {
          mood: 0,
          Activity: { User_rating: { Entity: { Site: { pkey: "s-2", name: "Amazon" } } } },
        },
      },
      {
        pkey: "act-l-rt3",
        entity_type: "l",
        User_mood_foreign_activity: { mood: 1, Activity: { User_rating: {} } },
      },
      {
        pkey: "act-l-rt4",
        entity_type: "l",
        User_mood_foreign_activity: { mood: 0, Activity: { User_rating: {} } },
      },
      // reactions: mood activity with empty Activity, and mood entity liked/unliked with/without entity
      {
        pkey: "act-l-empty",
        entity_type: "l",
        User_mood_foreign_activity: { mood: 1, Activity: {} },
      },
      {
        pkey: "act-l-e1",
        entity_type: "l",
        User_mood_foreign_entity: { mood: 1, Entity: { Brand: { pkey: "b-3", name: "Dell" } } },
      },
      {
        pkey: "act-l-e2",
        entity_type: "l",
        User_mood_foreign_entity: { mood: 0, Entity: { Site: { pkey: "s-3", name: "Target" } } },
      },
      {
        pkey: "act-l-e3",
        entity_type: "l",
        User_mood_foreign_entity: { mood: 1, Entity: {} },
      },
      {
        pkey: "act-l-e4",
        entity_type: "l",
        User_mood_foreign_entity: { mood: 0, Entity: {} },
      },
      // unified User_reaction (Phase 3): entity and activity targets
      {
        pkey: "act-l-ur-1",
        entity_type: "l",
        User_reaction: { mood: 1, Entity: { Brand: { pkey: "b-9", name: "Lenovo" } } },
      },
      {
        pkey: "act-l-ur-2",
        entity_type: "l",
        User_reaction: {
          mood: 1,
          Activity: {
            User_comment: { Entity: { Item: { pkey: "i-9", name: "ThinkPad" } } },
          },
        },
      },
      // message: with named receiver, unnamed receiver without pkey, no receiver
      {
        pkey: "act-m-1",
        entity_type: "m",
        User_message: { User_UserToUser_message_receiver_id: { pkey: "u-2", name: "Sam" } },
      },
      {
        pkey: "act-m-2",
        entity_type: "m",
        User_message: { User_UserToUser_message_receiver_id: {} },
      },
      {
        pkey: "act-m-3",
        entity_type: "m",
        User_message: {},
      },
      // request: with type, without type, without User_request
      {
        pkey: "act-q-1",
        entity_type: "q",
        User_request: { type: "brand" },
      },
      {
        pkey: "act-q-2",
        entity_type: "q",
        User_request: {},
      },
      {
        pkey: "act-q-3",
        entity_type: "q",
      },
      // rating: with entity, entity missing pkey, without entity
      {
        pkey: "act-r-1",
        entity_type: "r",
        User_rating: { Entity: { Item: { pkey: "i-5", name: "Monitor" } } },
      },
      {
        pkey: "act-r-2",
        entity_type: "r",
        User_rating: { Entity: { Item: { name: "No ID Monitor" } } },
      },
      {
        pkey: "act-r-3",
        entity_type: "r",
      },
      // comment: with target and without target
      {
        pkey: "act-c-1",
        entity_type: "c",
        User_comment: { Entity: { News: { pkey: "n-4", title: "Commented Deal" } } },
      },
      {
        pkey: "act-c-2",
        entity_type: "c",
      },
      // experience: with named exp & target, unnamed exp, without exp
      {
        pkey: "act-e-1",
        entity_type: "e",
        User_entity_experience: {
          Experience: { name: "Fast shipping" },
          Entity: { Site: { pkey: "s-4", name: "Newegg" } },
        },
      },
      {
        pkey: "act-e-2",
        entity_type: "e",
        User_entity_experience: { Experience: {} },
      },
      {
        pkey: "act-e-3",
        entity_type: "e",
        User_entity_experience: {},
      },
      // vote expired: with news and without news
      {
        pkey: "act-v-1",
        entity_type: "v",
        User_vote_expire: { Entity: { News: { pkey: "n-5", title: "Old Deal" } } },
      },
      {
        pkey: "act-v-2",
        entity_type: "v",
      },
      // unknown entity_type
      {
        entity_type: "z",
        timestamp: "2026-05-22T00:00:00.000Z",
        type: "custom",
        entity_id: "ent-1",
      },
    ];

    render(
      <SettingsStatsPanel
        activities={activities}
        locale="en"
        loading={false}
        settingsMessages={settingsMessages}
        formatDate={(val) => (val ? "May 21" : null)}
      />,
    );

    expect(screen.getByText(settingsMessages.stats.recentActivities)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /TV Deal/ })).toHaveAttribute("href", "/news-detail/n-1");
    expect(screen.getByRole("link", { name: /Mouse/ })).toHaveAttribute(
      "href",
      "/home?item=i-2",
    );
    expect(screen.getByRole("link", { name: /Sam/ })).toHaveAttribute("href", "/user/u-2");
    expect(screen.getAllByRole("link").some((a) => a.getAttribute("href") === "/user-panel/request")).toBe(
      true,
    );
    expect(screen.getByRole("link", { name: /Fast shipping/ })).toHaveAttribute(
      "href",
      "/site-detail/s-4",
    );
    expect(screen.getAllByText(settingsMessages.activities.activityRecorded).length).toBeGreaterThan(0);
    expect(screen.getAllByText(settingsMessages.unknownDate).length).toBeGreaterThan(0);

    // Filter chips show counts and filter the activity table
    const watchFilterBtn = screen.getByRole("button", {
      name: new RegExp(settingsMessages.activities.types.watch),
    });
    expect(watchFilterBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(watchFilterBtn);
    expect(watchFilterBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("link", { name: /TV Deal/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Sam/ })).not.toBeInTheDocument();

    // Clicking the active filter toggles back to All
    fireEvent.click(watchFilterBtn);
    expect(watchFilterBtn).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("link", { name: /Sam/ })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("table-column-filter-trigger"));
  });

  it("renders SettingsMessagesPanel thread loading, empty states, thread switching, and message sending", () => {
    const setSelectedThreadId = vi.fn();
    const setThreadText = vi.fn();
    const onSendMessage = vi.fn();

    const { rerender } = render(
      <SettingsMessagesPanel
        loading
        detailLoading={false}
        threads={[]}
        selectedThreadId={null}
        setSelectedThreadId={setSelectedThreadId}
        threadMessages={[]}
        profileId="self-1"
        threadText=""
        setThreadText={setThreadText}
        onSendMessage={onSendMessage}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );

    expect(screen.getByText(settingsMessages.messages.loadingThreads)).toBeInTheDocument();
    expect(screen.getByText(settingsMessages.messages.selectThread)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: settingsMessages.messages.send })).toBeDisabled();

    rerender(
      <SettingsMessagesPanel
        loading={false}
        detailLoading={false}
        threads={[]}
        selectedThreadId="thread-1"
        setSelectedThreadId={setSelectedThreadId}
        threadMessages={[]}
        profileId="self-1"
        threadText=""
        setThreadText={setThreadText}
        onSendMessage={onSendMessage}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );
    expect(screen.getAllByText(settingsMessages.messages.noMessages)).toHaveLength(2);

    rerender(
      <SettingsMessagesPanel
        loading={false}
        detailLoading={false}
        threads={[
          {
            pkey: "thread-1",
            name: "Alex",
            icon: "https://cdn.example.com/a.png",
            preview: "Latest reply",
            unreadCount: 2,
          },
          { pkey: "thread-2", preview: "Second thread preview" },
          { pkey: "thread-3" },
        ]}
        selectedThreadId="thread-1"
        setSelectedThreadId={setSelectedThreadId}
        threadMessages={[
          { pkey: "m-1", sender_id: "other-1" },
        ]}
        profileId="self-1"
        threadText="Hello!"
        setThreadText={setThreadText}
        onSendMessage={onSendMessage}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );

    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Latest reply")).toBeInTheDocument();
    expect(
      screen.getAllByText(settingsMessages.messages.conversationFallback).length,
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /Second thread preview/ }));
    expect(setSelectedThreadId).toHaveBeenCalledWith("thread-2");

    fireEvent.change(screen.getByPlaceholderText(settingsMessages.messages.replyPlaceholder), {
      target: { value: "New reply" },
    });
    expect(setThreadText).toHaveBeenCalledWith("New reply");

    fireEvent.click(screen.getByRole("button", { name: settingsMessages.messages.send }));
    expect(onSendMessage).toHaveBeenCalledTimes(1);
  });

  it("renders SettingsSignInPrompt with login redirect link", () => {
    render(<SettingsSignInPrompt settingsMessages={settingsMessages} />);

    expect(screen.getByText(settingsMessages.signinPromptTitle)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: settingsMessages.signinPromptCta })).toHaveAttribute(
      "href",
      "/login?redirect=%2Fuser-panel",
    );
  });

  it("covers remaining SettingsRequestsPanel, SettingsUnpublishedEntitiesPanel, and SettingsUsersPanel branches", () => {
    const setRequestStatusFilters = vi.fn();
    const onOpenRequestEditor = vi.fn();

    render(
      <SettingsRequestsPanel
        loading={false}
        requests={[
          {
            pkey: "req-editor",
            title: "Open Me",
            status: "accepted",
          },
          {
            pkey: "req-plain",
            title: "Plain Title",
            status: "denied",
          },
        ]}
        settingsMessages={settingsMessages}
        isAdminRequestView
        requestStatusFilters={[]}
        setRequestStatusFilters={setRequestStatusFilters}
        formatRequestTitle={(record) => record.title ?? "Untitled"}
        buildRequestHref={() => null}
        canOpenRequestDraftEditor={(record) => record.pkey === "req-editor"}
        onOpenRequestEditor={onOpenRequestEditor}
        renderRequestOwner={() => "Submitter"}
        formatRequestStatus={(record) => record.status ?? "pending"}
        requestActionId="req-editor"
        requestCommentDrafts={{}}
        onRequestCommentDraftChange={() => {}}
        onReviewRequestAction={() => {}}
        onSaveReviewerComment={() => {}}
      />,
    );

    fireEvent.click(screen.getByTestId("table-filter-clear"));
    expect(setRequestStatusFilters).toHaveBeenCalledWith([]);

    fireEvent.click(screen.getByRole("button", { name: "Open Me" }));
    expect(onOpenRequestEditor).toHaveBeenCalledWith(expect.objectContaining({ pkey: "req-editor" }));
    expect(screen.getByText("Plain Title")).toBeInTheDocument();
    expect(screen.getAllByText(settingsMessages.requests.noDescription).length).toBeGreaterThan(0);

    // Non-admin with no href and no reviewer comment
    render(
      <SettingsRequestsPanel
        loading={false}
        requests={[{ pkey: "req-nonadmin", title: "NonAdmin Plain", status: "pending" }]}
        settingsMessages={settingsMessages}
        isAdminRequestView={false}
        requestStatusFilters={[]}
        setRequestStatusFilters={() => {}}
        formatRequestTitle={(record) => record.title ?? "Untitled"}
        buildRequestHref={() => null}
        canOpenRequestDraftEditor={() => false}
        onOpenRequestEditor={() => {}}
        renderRequestOwner={() => "No reviewer"}
        formatRequestStatus={() => "Pending"}
        requestActionId={null}
        requestCommentDrafts={{}}
        onRequestCommentDraftChange={() => {}}
        onReviewRequestAction={() => {}}
        onSaveReviewerComment={() => {}}
      />,
    );
    expect(screen.getByText(settingsMessages.requests.noReviewerComment)).toBeInTheDocument();

    // Unpublished entities with null totalCount and missing dates
    render(
      <SettingsUnpublishedEntitiesPanel
        loading={false}
        items={[{ key: "brand-1", kind: "brand", entity: { pkey: "brand-1", name: "Draft Brand" } }]}
        locale="en"
        formatDate={() => null}
        onSelectEntity={() => {}}
        renderEntityCreator={() => "Unknown"}
        totalCount={null}
      />,
    );
    expect(screen.getByText("Draft Brand")).toBeInTheDocument();
    expect(screen.getAllByText("N/A")).toHaveLength(2);

    // Users panel column filter, pagination, and missing name/email/date fallbacks
    const onPageChange = vi.fn();
    render(
      <SettingsUsersPanel
        loading={false}
        users={[
          { pkey: "user-empty", name: null, email: null },
        ]}
        locale="en"
        formatDate={() => null}
        searchDraft=""
        onSearchDraftChange={() => {}}
        onSearch={() => {}}
        currentPage={1}
        totalUsers={20}
        permissionFilters={[{ text: "User", value: "user" }]}
        resolvePermissionLabel={() => "User"}
        resolvePermissionFilterValue={() => "user"}
        resolveCurrentPermissionPkey={() => null}
        isPermissionChangeDisabled={() => false}
        permissionActionId={null}
        permissionOptions={[]}
        onPermissionChange={() => {}}
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByText("Unknown user")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("table-column-filter-trigger"));
    fireEvent.click(screen.getByTestId("table-page-next"));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
