import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    placeholder,
    rows,
  }: {
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLTextAreaElement>;
    placeholder?: string;
    rows?: number;
  }) => (
    <textarea
      data-testid="discussion-textarea"
      value={value ?? ""}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
    />
  );

  const Select = ({
    value = [],
    onChange,
    options = [],
    disabled,
    placeholder,
  }: {
    value?: string[];
    onChange?: (values: string[]) => void;
    options?: Array<{ value: string; label: string }>;
    disabled?: boolean;
    placeholder?: string;
  }) => (
    <div data-testid="experience-select" data-disabled={disabled ? "true" : "false"}>
      <span data-testid="experience-select-placeholder">{placeholder}</span>
      <span data-testid="experience-select-value">{value.join(",")}</span>
      <span data-testid="experience-options-count">{options.length}</span>
      <button
        type="button"
        data-testid="select-tags-existing-and-new"
        disabled={disabled}
        onClick={() => onChange?.(["Great Value", "Fast Shipping", "  Fresh Tag  "])}
      >
        Select existing and new tags
      </button>
      <button
        type="button"
        data-testid="select-tags-same"
        disabled={disabled}
        onClick={() => onChange?.(["great value"])}
      >
        Select unchanged tags
      </button>
      <button
        type="button"
        data-testid="select-tags-sorted-only"
        disabled={disabled}
        onClick={() => onChange?.(["Zeta Tag", "Alpha Tag"])}
      >
        Select sorted tags
      </button>
    </div>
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
    }: {
      children?: React.ReactNode;
      onClick?: () => void;
      loading?: boolean;
    }) => (
      <button type="button" onClick={onClick} data-loading={loading ? "true" : "false"}>
        {children}
      </button>
    ),
    Empty: ({ description }: { description?: React.ReactNode }) => (
      <div data-testid="discussion-empty">{description}</div>
    ),
    Dropdown: ({
      menu,
      children,
    }: {
      menu?: {
        items?: Array<{ key?: string; label?: React.ReactNode }>;
        onClick?: (info: { key: string }) => void;
      };
      children?: React.ReactNode;
    }) => (
      <span>
        {children}
        <span data-testid="reaction-picker-menu">
          {(menu?.items ?? []).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => menu?.onClick?.({ key: item.key ?? "" })}
            >
              {item.label}
            </button>
          ))}
        </span>
      </span>
    ),
    Input: { TextArea },
    Pagination,
    Select,
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => usePathnameMock(),
  useRouter: () => ({ refresh: routerRefreshMock }),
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

describe("EntityManagedDiscussionPanel & EntityDiscussionThread", () => {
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

  it("renders signed-out state, empty tags/feed, custom login href, count events, and sign-in-to-react prompt", async () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
    const countEvents: Array<{ entityId: string; discussionCount: number }> = [];
    const listener = (event: Event) => {
      countEvents.push((event as CustomEvent).detail);
    };
    window.addEventListener("discussion-count-update", listener);

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path.startsWith("/comment/get/")) {
        return {
          data: [
            {
              pkey: "c-1",
              content: "Signed-out visible comment",
              created_at: "invalid-date",
              likes: 2,
              dislikes: 0,
              User: { email: "anon@example.com" },
            },
          ],
          totalCount: 3,
        };
      }
      if (path.startsWith("/rating/list-review/")) {
        return { data: [], totalCount: 1 };
      }
      if (path === "/experience/all") {
        throw new Error("options unavailable");
      }
      return { data: null };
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

      expect(screen.getByText("No tags yet")).toBeInTheDocument();
      expect(screen.getByText("anon@example.com")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Go to login" })).toHaveAttribute(
        "href",
        "/login?redirect=%2Fitem-detail%2Fitem-1",
      );

      // Click like while signed out -> info toast, no API call
      fireEvent.click(screen.getByRole("button", { name: /2/ }));
      expect(messageInfoMock).toHaveBeenCalledWith(copy.messages.signInToReact);

      await waitFor(() => {
        expect(
          countEvents.some(
            (detail) => detail.entityId === "item-1" && detail.discussionCount === 2,
          ),
        ).toBe(true);
      });

      // Test countMode="comments" and custom loginHref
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

  it("rejects over-long comments client-side with the contentTooLong message", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1", name: "Alice" },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path.startsWith("/comment/get/")) {
        return { data: [], totalCount: 0 };
      }
      if (path.startsWith("/rating/list-review/")) {
        return { data: [], totalCount: 0 };
      }
      return { data: null };
    });

    render(
      <EntityManagedDiscussionPanel
        entityId="item-9"
        initialExperiences={null}
        copy={copy}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("discussion-textarea"),
      ).toBeInTheDocument();
    });

    // One char over the backend comment cap (5000)
    fireEvent.change(screen.getByTestId("discussion-textarea"), {
      target: { value: "a".repeat(5001) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(messageErrorMock).toHaveBeenCalledWith(copy.messages.contentTooLong);
    expect(
      fetchBackendWithAuthMock.mock.calls.some((call) =>
        String(call[0]).startsWith("/comment/create/"),
      ),
    ).toBe(false);
  });

  it("loads paginated feed (multi-page fetch), merges comments & reviews, paginates UI, and handles reactions with rollback", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1", name: "Alice" },
      loading: false,
    });

    const manyComments = Array.from({ length: 11 }, (_, idx) => ({
      pkey: `c-${idx + 1}`,
      content: `Comment #${idx + 1}`,
      created_at: idx === 10 ? null : `2026-05-${String(20 - idx).padStart(2, "0")}T12:00:00.000Z`,
      likes: idx === 0 ? 5 : 0,
      dislikes: idx === 0 ? 1 : 0,
      liking: false,
      disliking: false,
      User: idx === 0 ? { name: "Bob", icon: "https://cdn.example.com/bob.png" } : idx === 1 ? {} : null,
    }));

    let commentFetchCalls = 0;
    fetchBackendWithAuthMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (path === "/comment/get/item-2") {
        commentFetchCalls += 1;
        if (commentFetchCalls === 1) {
          // Triggers loadFullList second fetch since totalCount > initialItems.length
          return { data: manyComments.slice(0, 5), totalCount: 11 };
        }
        return { data: manyComments, totalCount: 11 };
      }
      if (path === "/rating/list-review/item-2") {
        return {
          data: [
            {
              pkey: "r-1",
              rating: 8,
              review: "Solid **hardware** review!",
              updated_at: "2026-05-25T09:00:00.000Z",
              likes: 1,
              dislikes: 0,
              liking: true,
              disliking: false,
              User: { name: "Reviewer" },
            },
            {
              pkey: "r-blank",
              rating: 6,
              review: "   ",
              created_at: "2026-05-24T09:00:00.000Z",
            },
          ],
          totalCount: 2,
        };
      }
      if (path === "/rating/my/item-2") {
        return { data: { pkey: "r-self", rating: 7 } };
      }
      if (path === "/experience/all") {
        return {
          data: [
            { pkey: "exp-1", name: "Great Value" },
            { pkey: "exp-2", name: "Fast Shipping" },
            { pkey: "exp-empty", name: "   " },
          ],
        };
      }
      if (path === "/experience/eid/item-2") {
        return {
          data: {
            all: [
              { name: "Great Value", _count: 4 },
              { name: "Durable", _count: { experience_id: "7" } },
              { _count: { experience_id: 0 } },
            ],
            self: [{ Experience: { name: "Great Value" } }, { Experience: null }],
          },
        };
      }
      if (path === "/user-mood-activity/emoji") {
        const body = JSON.parse(String(init?.body ?? "{}"));
        if (body.emoji === "👎") {
          throw new Error("Reaction failed");
        }
        return { data: { ok: true } };
      }
      return { data: null };
    });

    render(
      <EntityManagedDiscussionPanel
        entityId="item-2"
        initialExperiences={null}
        copy={copy}
        countEventName="discussion-total"
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("hardware")).toBeInTheDocument();
    });

    // Multi-page loadFullList called twice
    expect(commentFetchCalls).toBe(2);

    // Community tags rendered with numeric count, object count, and fallback label
    expect(screen.getByText("Great Value (4)")).toBeInTheDocument();
    expect(screen.getByText("Durable (7)")).toBeInTheDocument();
    expect(screen.getByText("Tag #3")).toBeInTheDocument();

    // Blank review filtered out; pagination rendered for 12 total entries (>10)
    expect(screen.getByTestId("discussion-pagination")).toBeInTheDocument();
    expect(screen.getByText("Comment #1")).toBeInTheDocument();
    expect(screen.queryByText("Comment #11")).not.toBeInTheDocument();

    // Navigate to page 2
    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
    expect(screen.getByText("Comment #11")).toBeInTheDocument();

    // Return to page 1 and test reactions
    fireEvent.click(screen.getByRole("button", { name: "Page 1" }));

    // Review r-1 renders a legacy 👍 chip (liking=true, likes=1) plus the
    // always-visible picker (one picker per thread entry).
    expect(
      screen.getAllByRole("button", { name: "Add reaction" }).length,
    ).toBeGreaterThan(0);
    const reviewChip = screen.getByRole("button", { name: "React with 👍 (1)" });

    // Toggle off our own 👍 -> PUT /emoji, chip disappears at count 0.
    fireEvent.click(reviewChip);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user-mood-activity/emoji",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ id: "r-1", emoji: "👍" }),
        }),
      );
    });
    expect(
      screen.queryByRole("button", { name: "React with 👍 (1)" }),
    ).toBeNull();

    // Comment c-1 renders legacy chips 👍(5) and 👎(1).
    const commentLikeChip = screen.getByRole("button", { name: "React with 👍 (5)" });
    const commentDislikeChip = screen.getByRole("button", { name: "React with 👎 (1)" });

    // "Me too" on the 👍 chip -> count 6.
    fireEvent.click(commentLikeChip);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "React with 👍 (6)" }),
      ).toBeInTheDocument();
    });

    // 👎 pick fails -> error message and optimistic rollback.
    fireEvent.click(screen.getByRole("button", { name: "React with 👎 (1)" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(copy.messages.reactionFailed);
    });
    expect(
      screen.getByRole("button", { name: "React with 👎 (1)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "React with 👍 (6)" }),
    ).toBeInTheDocument();
  });

  it("submits comments, ratings, and experience tags (including existing+fresh tags) and handles errors", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1", name: "Alice" },
      loading: false,
    });

    let failExperienceSave = false;
    let failRatingSave = false;
    let failCommentCreate = false;

    const autoInterestEvents: Array<{ entityId?: string }> = [];
    const autoInterestListener = (event: Event) => {
      autoInterestEvents.push((event as CustomEvent).detail);
    };
    window.addEventListener("entity-auto-interest", autoInterestListener);

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/comment/get/item-3") {
        return { data: [], totalCount: 0 };
      }
      if (path === "/rating/list-review/item-3") {
        return { data: [], totalCount: 0 };
      }
      if (path === "/rating/my/item-3") {
        return { data: null };
      }
      if (path === "/experience/all") {
        return {
          data: [
            { pkey: "exp-1", name: "Great Value" },
            { pkey: "exp-2", name: "Fast Shipping" },
          ],
        };
      }
      if (path === "/experience/eid/item-3") {
        return {
          data: {
            all: [{ name: "Great Value", _count: 1 }],
            self: [{ Experience: { name: "Great Value" } }],
          },
        };
      }
      if (path === "/experience/set/item-3") {
        if (failExperienceSave) {
          throw new Error("Experience error");
        }
        return {
          data: {
            all: [{ name: "Great Value", _count: 2 }],
            self: [
              { Experience: { name: "Great Value" } },
              { Experience: { name: "Fast Shipping" } },
              { Experience: { name: "Fresh Tag" } },
            ],
            app: [
              { pkey: "exp-1", name: "Great Value" },
              { pkey: "exp-2", name: "Fast Shipping" },
              { pkey: "exp-3", name: "Fresh Tag" },
            ],
          },
        };
      }
      if (path === "/rating/rate") {
        if (failRatingSave) {
          throw new Error("Rate error");
        }
        return { data: { ok: true } };
      }
      if (path === "/comment/create/item-3") {
        if (failCommentCreate) {
          throw new Error("Comment error");
        }
        return { data: { pkey: "c-new" } };
      }
      return { data: null };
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
    await waitFor(() => {
      expect(screen.getByTestId("experience-select-value")).toHaveTextContent("Great Value");
    });

    // 1. Submitting with no text, no rating, no tag changes -> needInput error
    const submitBtn = screen.getByRole("button", { name: "Submit" });
    fireEvent.click(submitBtn);
    expect(messageErrorMock).toHaveBeenCalledWith(copy.messages.needInput);

    // 2. Selecting unchanged tags (case-insensitive match) -> does NOT call /experience/set
    fireEvent.click(screen.getByTestId("select-tags-same"));
    await waitFor(() => {
      expect(
        fetchBackendWithAuthMock.mock.calls.some((call) => call[0] === "/experience/set/item-3"),
      ).toBe(false);
    });

    // 3. Selecting existing + fresh tags -> calls /experience/set with existed & fresh arrays
    fireEvent.click(screen.getByTestId("select-tags-existing-and-new"));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/experience/set/item-3",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            experience: {
              existed: ["exp-1", "exp-2"],
              fresh: ["Fresh Tag"],
            },
          }),
        }),
      );
    });
    expect(screen.getByTestId("experience-options-count")).toHaveTextContent("3");

    // 4. Commit experience error path
    failExperienceSave = true;
    fireEvent.click(screen.getByTestId("select-tags-sorted-only"));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(copy.messages.submitFailed);
    });
    failExperienceSave = false;

    // 5. Post comment only
    fireEvent.change(screen.getByTestId("discussion-textarea"), {
      target: { value: "  Great deal!  " },
    });
    // Also exercise commitRating(0) early return
    fireEvent.click(screen.getByTestId("rate-0"));

    // Reset tags back to synced self tags so only comment posts
    fireEvent.click(screen.getByTestId("select-tags-existing-and-new"));
    await waitFor(() => {
      expect(screen.getByTestId("experience-select-value")).toHaveTextContent("Fresh Tag");
    });

    fireEvent.click(submitBtn);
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
    await waitFor(() => {
      expect(autoInterestEvents).toContainEqual({ entityId: "item-3" });
    });
    window.removeEventListener("entity-auto-interest", autoInterestListener);

    // 6. Rate immediately (commitRating) -> calls /rating/rate with rating = 9 (4.5 * 2) without wiping review
    fireEvent.click(screen.getByTestId("rate-4-5"));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/rating/rate",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ eid: "item-3", rating: 9 }),
        }),
      );
    });

    // 7. commitRating failure leaves ratingTouched=true, then submitting saves full review + tags
    failRatingSave = true;
    fireEvent.click(screen.getByTestId("rate-4-5"));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(copy.messages.submitFailed);
    });

    failRatingSave = false;
    fireEvent.change(screen.getByTestId("discussion-textarea"), {
      target: { value: "Updated full review" },
    });
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/rating/rate",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ eid: "item-3", rating: 9, review: "Updated full review" }),
        }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith(copy.messages.reviewSaved);

    // 8. submitContribution comment failure
    failCommentCreate = true;
    fireEvent.change(screen.getByTestId("discussion-textarea"), {
      target: { value: "Will fail" },
    });
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(copy.messages.submitFailed);
    });
  });
});
