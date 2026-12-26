import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  type EntityManagedDiscussionCopy,
  EntityManagedDiscussionPanel,
} from "./entity-managed-discussion-panel";

const {
  useAuthMock,
  useLocaleMock,
  usePathnameMock,
  routerRefreshMock,
  fetchBackendWithAuthMock,
  messageSuccessMock,
  messageErrorMock,
  messageInfoMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  usePathnameMock: vi.fn(),
  routerRefreshMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
  messageInfoMock: vi.fn(),
}));

vi.mock("antd", () => {
  const antdMessage = {
    success: messageSuccessMock,
    error: messageErrorMock,
    info: messageInfoMock,
  };

  const TextArea = ({
    value,
    onChange,
    onKeyDown,
    placeholder,
    rows,
    disabled,
  }: {
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLTextAreaElement>;
    onKeyDown?: React.KeyboardEventHandler<HTMLTextAreaElement>;
    placeholder?: string;
    rows?: number;
    disabled?: boolean;
  }) => (
    <textarea
      data-testid="discussion-textarea"
      value={value ?? ""}
      onChange={onChange}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      rows={rows}
      disabled={disabled}
    />
  );

  const Pagination = ({
    current,
    total,
    pageSize,
    onChange,
  }: {
    current: number;
    total: number;
    pageSize: number;
    onChange: (page: number) => void;
  }) => {
    const pages = Math.ceil(total / pageSize);
    return (
      <div data-testid="discussion-pagination" data-current={String(current)}>
        {Array.from({ length: pages }, (_, idx) => idx + 1).map((page) => (
          <button key={page} type="button" onClick={() => onChange(page)}>
            Page {page}
          </button>
        ))}
      </div>
    );
  };

  return {
    App: {
      useApp: () => ({ message: antdMessage }),
    },
    Avatar: ({ src, children }: { src?: string; children?: React.ReactNode }) => (
      <span data-testid="discussion-avatar" data-src={src ?? ""}>
        {children}
      </span>
    ),
    Button: ({
      children,
      onClick,
      loading,
      disabled,
    }: {
      children?: React.ReactNode;
      onClick?: () => void;
      loading?: boolean;
      disabled?: boolean;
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
    Empty: ({ description }: { description?: React.ReactNode }) => (
      <div data-testid="discussion-empty">{description}</div>
    ),
    Input: { TextArea },
    Pagination,
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => usePathnameMock(),
  useRouter: () => ({ refresh: routerRefreshMock }),
}));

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

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => useLocaleMock(),
}));

vi.mock("@/components/page/shared/app-button-link", () => ({
  AppButtonLink: ({ href, children }: { href: string; children?: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/components/page/shared/mouse-rating-input", () => ({
  MouseRatingInput: ({
    value,
    disabled,
    onChange,
  }: {
    value: number;
    disabled?: boolean;
    onChange: (next: number) => void;
  }) => (
    <div data-testid="mouse-rating-input" data-value={String(value)}>
      <button
        type="button"
        data-testid="rate-4-5"
        disabled={disabled}
        onClick={() => onChange(4.5)}
      >
        Rate 4.5
      </button>
      <button
        type="button"
        data-testid="rate-0"
        disabled={disabled}
        onClick={() => onChange(0)}
      >
        Clear rating
      </button>
    </div>
  ),
}));

vi.mock("@/lib/auth-backend-client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth-backend-client")>(
    "@/lib/auth-backend-client",
  );
  return {
    ...actual,
    fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  };
});

const EXP_1 = "11111111-1111-4111-8111-111111111111";
const EXP_2 = "22222222-2222-4222-8222-222222222222";
const USER_1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const USER_2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const copy: EntityManagedDiscussionCopy = {
  fallbackUser: "Community member",
  communityTags: "Community tags",
  noTags: "No tags yet",
  experienceFallback: (index) => `Tag #${index + 1}`,
  loading: "Loading discussion...",
  noFeed: "No comments or reviews yet.",
  signInCard: "Sign in to join the conversation.",
  goToLogin: "Go to login",
  composer: {
    title: "Add your take",
    description: "Share a rating, tag, or comment.",
    placeholder: "Write in Markdown...",
    helperUpdate: "Submitting updates your rating and review.",
    helperComment: "Submitting posts a comment.",
  },
  messages: {
    needInput: "Add a rating, tag, or comment first.",
    contentTooLong: "Note is too long.",
    reviewSaved: "Review saved.",
    commentPosted: "Comment posted.",
    submitFailed: "Could not save your contribution.",
    signInToReact: "Sign in to react.",
    reactionFailed: "Could not update reaction.",
  },
};

function makeEmptyBundle() {
  return {
    data: {
      summary: {
        averageRating: null,
        ratingCount: 0,
        commentCount: 0,
        rootCommentCount: 0,
        reviewCount: 0,
      },
      my: { rating: null, experiences: [] },
      experiences: { tags: [], suggestions: [] },
      entries: [],
      pagination: { page: 1, limit: 10, total: 0, hasMore: false },
    },
  };
}

describe("EntityManagedDiscussionPanel & EntityDiscussionSection (redesigned)", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    useAuthMock.mockReset();
    useLocaleMock.mockReset();
    usePathnameMock.mockReset();
    routerRefreshMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
    messageInfoMock.mockReset();
    useLocaleMock.mockReturnValue({ locale: "en" });
    usePathnameMock.mockReturnValue("/item-detail/item-1");
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("renders signed-out state, custom login href, count events, and sign-in-to-react prompt", async () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
    const countEvents: Array<{ entityId: string; discussionCount: number }> = [];
    const listener = (event: Event) => {
      countEvents.push((event as CustomEvent).detail);
    };
    window.addEventListener("discussion-count-update", listener);

    fetchBackendWithAuthMock.mockResolvedValue({
      data: {
        summary: {
          averageRating: 8.4,
          ratingCount: 5,
          commentCount: 3,
          rootCommentCount: 2,
          reviewCount: 1,
        },
        my: { rating: null, experiences: [] },
        experiences: {
          tags: [{ pkey: EXP_1, name: "Great Value", count: 4, mine: false }],
          suggestions: [],
        },
        entries: [
          {
            id: "comment-c-1",
            pkey: "c-1",
            kind: "comment",
            content: "Signed-out visible comment",
            timestamp: "2026-06-10T10:00:00.000Z",
            reactions: [{ emoji: "👍", count: 2, mine: false }],
            user: { pkey: USER_2, name: "Bob" },
            replies: [],
            replyCount: 0,
          },
        ],
        pagination: { page: 1, limit: 10, total: 1, hasMore: false },
      },
    });

    try {
      const { rerender } = render(
        <EntityManagedDiscussionPanel
          entityId="item-1"
          initialExperiences={null}
          copy={copy}
          countEventName="discussion-count-update"
          countMode="comments_excluding_reviews"
        />,
      );

      await waitFor(() => {
        expect(screen.getByText("Signed-out visible comment")).toBeInTheDocument();
      });

      expect(screen.getByText("4.2")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Go to login" })).toHaveAttribute(
        "href",
        "/login?redirect=%2Fitem-detail%2Fitem-1",
      );

      // Click reaction while signed out -> info toast
      fireEvent.click(screen.getByRole("button", { name: "React with 👍 (2)" }));
      expect(messageInfoMock).toHaveBeenCalledWith(copy.messages.signInToReact);

      // Click tag while signed out -> sign in info toast
      fireEvent.click(screen.getByRole("button", { name: /Great Value/ }));
      expect(messageInfoMock).toHaveBeenCalledWith("Sign in to vote on feeling tags.");

      await waitFor(() => {
        expect(
          countEvents.some(
            (detail) => detail.entityId === "item-1" && detail.discussionCount === 2,
          ),
        ).toBe(true);
      });

      rerender(
        <EntityManagedDiscussionPanel
          entityId="item-1"
          initialExperiences={{ all: [], self: null }}
          copy={copy}
          countEventName="discussion-count-update"
          countMode="comments"
          loginHref="/auth/signin"
        />,
      );

      expect(screen.getByRole("link", { name: "Go to login" })).toHaveAttribute(
        "href",
        "/auth/signin",
      );
      await waitFor(() => {
        expect(
          countEvents.some(
            (detail) => detail.entityId === "item-1" && detail.discussionCount === 3,
          ),
        ).toBe(true);
      });
    } finally {
      window.removeEventListener("discussion-count-update", listener);
    }
  });

  it("supports threaded replies, multi-emoji reaction popover, filter/sort, and inline edit/delete", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: USER_1, name: "Alice" },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (path.startsWith("/social/discussion/item-2")) {
        return {
          data: {
            summary: {
              averageRating: 9,
              ratingCount: 2,
              commentCount: 2,
              rootCommentCount: 1,
              reviewCount: 1,
            },
            my: { rating: { pkey: "r-1", rating: 9, review: "Love it" }, experiences: ["Great Value"] },
            experiences: {
              tags: [
                { pkey: EXP_1, name: "Great Value", count: 3, mine: true },
                { pkey: EXP_2, name: "Fast Shipping", count: 1, mine: false },
              ],
              suggestions: [
                { pkey: EXP_1, name: "Great Value" },
                { pkey: EXP_2, name: "Fast Shipping" },
              ],
            },
            entries: [
              {
                id: "review-r-1",
                pkey: "r-1",
                kind: "review",
                rating: 9,
                content: "Solid **hardware** review!",
                timestamp: "2026-06-14T09:00:00.000Z",
                reactions: [{ emoji: "👍", count: 1, mine: true }],
                user: { pkey: USER_1, name: "Alice" },
                replies: [],
                replyCount: 0,
              },
              {
                id: "comment-c-1",
                pkey: "c-1",
                kind: "comment",
                content: "Does it include a cable?",
                timestamp: "2026-06-13T09:00:00.000Z",
                reactions: [{ emoji: "👍", count: 2, mine: false }],
                user: { pkey: USER_1, name: "Alice" },
                replies: [
                  {
                    pkey: "c-reply-1",
                    kind: "comment",
                    content: "Yes, USB-C included!",
                    created_at: "2026-06-13T10:00:00.000Z",
                    reply_to: "c-1",
                    replyToAuthor: null,
                    edited: false,
                    user: { pkey: USER_2, name: "Bob" },
                    reactions: [],
                  },
                ],
                replyCount: 1,
              },
            ],
            pagination: { page: 1, limit: 10, total: 2, hasMore: false },
          },
        };
      }
      if (path === "/user-mood-activity/emoji") {
        const body = JSON.parse(String(init?.body ?? "{}"));
        if (body.emoji === "🚨") {
          throw new Error("Reaction failed");
        }
        return { data: { ok: true } };
      }
      if (path === "/comment/create/item-2") {
        return { data: { pkey: "c-reply-new" } };
      }
      if (path === "/comment/c-1" && init?.method === "PATCH") {
        return { data: { pkey: "c-1", content: "Updated question" } };
      }
      if (path === "/comment/c-1" && init?.method === "DELETE") {
        return { data: { deleted: true, pkey: "c-1" } };
      }
      return { data: null };
    });

    render(
      <EntityManagedDiscussionPanel
        entityId="item-2"
        initialExperiences={null}
        copy={copy}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("hardware")).toBeInTheDocument();
    });

    // Review score badge & community pulse both display 4.5
    expect(screen.getAllByText("4.5").length).toBeGreaterThanOrEqual(2);
    // Threaded reply is visible under root comment
    expect(screen.getByText("Yes, USB-C included!")).toBeInTheDocument();

    // Open reaction popover on first card and add 🔥 while keeping 👍 (multi-emoji)
    const addReactionButtons = screen.getAllByRole("button", { name: "Add reaction" });
    fireEvent.click(addReactionButtons[0]);
    const popover = screen.getByTestId("reaction-picker-popover");
    fireEvent.click(within(popover).getByRole("button", { name: "React with 🔥" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user-mood-activity/emoji",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ id: "r-1", emoji: "🔥" }),
        }),
      );
    });
    expect(screen.getByRole("button", { name: "React with 👍 (1)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "React with 🔥 (1)" })).toBeInTheDocument();

    // Error rollback on failed emoji
    fireEvent.click(addReactionButtons[0]);
    fireEvent.click(
      within(screen.getByTestId("reaction-picker-popover")).getByRole("button", {
        name: "React with 🚨",
      }),
    );
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(copy.messages.reactionFailed);
    });
    expect(screen.queryByRole("button", { name: "React with 🚨 (1)" })).toBeNull();

    // Post a threaded reply to c-1
    const replyButtons = screen.getAllByRole("button", { name: /Reply/ });
    fireEvent.click(replyButtons[0]);
    const replyBox = screen.getByTestId("reply-composer-c-1");
    fireEvent.change(within(replyBox).getByTestId("discussion-textarea"), {
      target: { value: "Thanks Bob!" },
    });
    fireEvent.click(within(replyBox).getByRole("button", { name: "Post reply" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/comment/create/item-2",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ content: "Thanks Bob!", replyto: "c-1" }),
        }),
      );
    });

    // Edit own comment c-1
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const editTextareas = screen.getAllByTestId("discussion-textarea");
    fireEvent.change(editTextareas[editTextareas.length - 1], {
      target: { value: "Updated question" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/comment/c-1",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ content: "Updated question" }),
        }),
      );
    });

    // Delete own comment c-1 with inline confirmation
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete?" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/comment/c-1",
        expect.objectContaining({ method: "DELETE" }),
      );
    });

    // Switch filter and sort triggers unified query with params
    fireEvent.click(screen.getByRole("button", { name: /Reviews/ }));
    fireEvent.click(screen.getByRole("button", { name: "Top" }));
    await waitFor(() => {
      expect(
        fetchBackendWithAuthMock.mock.calls.some((call) =>
          String(call[0]).includes("sort=top&filter=reviews"),
        ),
      ).toBe(true);
    });
  });

  it("handles interactive feeling tags, custom tag creation, rating, and composer comment/review modes", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: USER_1, name: "Alice" },
      loading: false,
    });

    let savedRating: number | null = null;
    fetchBackendWithAuthMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (path.startsWith("/social/discussion/item-3")) {
        return {
          data: {
            summary: {
              averageRating: savedRating,
              ratingCount: savedRating ? 1 : 0,
              commentCount: 0,
              rootCommentCount: 0,
              reviewCount: 0,
            },
            my: {
              rating: savedRating ? { pkey: "r-self", rating: savedRating } : null,
              experiences: ["Great Value"],
            },
            experiences: {
              tags: [
                { pkey: EXP_1, name: "Great Value", count: 1, mine: true },
                { pkey: EXP_2, name: "Fast Shipping", count: 2, mine: false },
              ],
              suggestions: [
                { pkey: EXP_1, name: "Great Value" },
                { pkey: EXP_2, name: "Fast Shipping" },
              ],
            },
            entries: [],
            pagination: { page: 1, limit: 10, total: 0, hasMore: false },
          },
        };
      }
      if (path === "/experience/set/item-3") {
        return {
          data: {
            all: [
              { experience_id: EXP_1, name: "Great Value", _count: 1 },
              { experience_id: EXP_2, name: "Fast Shipping", _count: 3 },
            ],
            self: [
              { Experience: { name: "Great Value" } },
              { Experience: { name: "Fast Shipping" } },
            ],
            app: [
              { pkey: EXP_1, name: "Great Value" },
              { pkey: EXP_2, name: "Fast Shipping" },
            ],
          },
        };
      }
      if (path === "/rating/rate") {
        const body = JSON.parse(String(init?.body ?? "{}"));
        if (typeof body.rating === "number") {
          savedRating = body.rating;
        }
        return { data: { ok: true } };
      }
      if (path === "/comment/create/item-3") {
        return { data: { pkey: "c-new" } };
      }
      return makeEmptyBundle();
    });

    render(
      <EntityManagedDiscussionPanel
        entityId="item-3"
        initialExperiences={null}
        copy={copy}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("discussion-empty")).toHaveTextContent(copy.noFeed);
    });

    // 1. Click an existing community tag pill to +1 it immediately
    fireEvent.click(screen.getByRole("button", { name: /Fast Shipping/ }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/experience/set/item-3",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            experience: {
              existed: [EXP_1, EXP_2],
              fresh: [],
            },
          }),
        }),
      );
    });

    // 2. Add a custom tag via the inline popover
    fireEvent.click(screen.getByRole("button", { name: "Add tag" }));
    const tagPopover = screen.getByTestId("feeling-tag-popover");
    fireEvent.change(within(tagPopover).getByPlaceholderText("Type a feeling tag…"), {
      target: { value: "Quiet Fan" },
    });
    fireEvent.click(within(tagPopover).getByRole("button", { name: "Add" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/experience/set/item-3",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            experience: {
              existed: [EXP_1, EXP_2],
              fresh: ["Quiet Fan"],
            },
          }),
        }),
      );
    });

    // 3. Expand comment composer & reject over-long comment client-side
    fireEvent.click(screen.getByRole("button", { name: "Add a comment or ask a question…" }));
    fireEvent.change(screen.getByTestId("discussion-textarea"), {
      target: { value: "a".repeat(5001) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post comment" }));
    expect(messageErrorMock).toHaveBeenCalledWith(copy.messages.contentTooLong);

    // 4. Post valid comment
    fireEvent.change(screen.getByTestId("discussion-textarea"), {
      target: { value: "  Great deal!  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post comment" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/comment/create/item-3",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ content: "Great deal!" }),
        }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith(copy.messages.commentPosted);

    // 5. Instant 1-click rating via feeling bar
    fireEvent.click(screen.getAllByTestId("rate-4-5")[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/rating/rate",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ eid: "item-3", rating: 9 }),
        }),
      );
    });

    // 6. Switch composer to Review mode and save full review
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    fireEvent.change(screen.getByTestId("discussion-textarea"), {
      target: { value: "Worth every penny" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save review" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/rating/rate",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            eid: "item-3",
            rating: 9,
            review: "Worth every penny",
          }),
        }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith(copy.messages.reviewSaved);
  });
});
