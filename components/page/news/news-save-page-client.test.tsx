import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendHttpError } from "@/lib/auth-backend-client";

const {
  useAuthMock,
  useLocaleMock,
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
  messageSuccessMock,
  messageErrorMock,
  latestFormRef,
  latestSectionPropsRef,
  latestPreviewEntityRef,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn((payload: unknown) =>
    payload && typeof payload === "object" && "data" in payload
      ? ((payload as { data?: unknown }).data ?? null)
      : payload,
  ),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
  latestFormRef: {
    current: null as null | {
      getFieldValue: (key: string) => unknown;
      getFieldsValue: (all?: boolean) => Record<string, unknown>;
      setFieldValue: (key: string, value: unknown) => void;
      setFieldsValue: (patch: Record<string, unknown>) => void;
      setFields: (fields: Array<{ name: string; errors?: string[] }>) => void;
      resetFields: () => void;
      validateFields: () => Promise<Record<string, unknown>>;
    },
  },
  latestSectionPropsRef: {
    current: {} as Record<string, Record<string, unknown>>,
  },
  latestPreviewEntityRef: {
    current: null as Record<string, unknown> | null,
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

vi.mock("antd", () => {
  type Listener = () => void;
  type MockFormInstance = {
    _values: Record<string, unknown>;
    _listeners: Set<Listener>;
    _notify: () => void;
    getFieldValue: (key: string) => unknown;
    getFieldsValue: (all?: boolean) => Record<string, unknown>;
    setFieldValue: (key: string, value: unknown) => void;
    setFieldsValue: (patch: Record<string, unknown>) => void;
    setFields: (fields: Array<{ name: string; errors?: string[] }>) => void;
    resetFields: () => void;
    validateFields: () => Promise<Record<string, unknown>>;
  };

  function createMockForm(): MockFormInstance {
    const form: MockFormInstance = {
      _values: {},
      _listeners: new Set(),
      _notify() {
        for (const listener of form._listeners) {
          listener();
        }
      },
      getFieldValue(key) {
        return form._values[key];
      },
      getFieldsValue() {
        return { ...form._values };
      },
      setFieldValue(key, value) {
        form._values = { ...form._values, [key]: value };
        form._notify();
      },
      setFieldsValue(patch) {
        form._values = { ...form._values, ...patch };
        form._notify();
      },
      setFields() {
        form._notify();
      },
      resetFields() {
        form._values = {};
        form._notify();
      },
      async validateFields() {
        return { ...form._values };
      },
    };
    return form;
  }

  function useForm() {
    const ref = React.useRef<MockFormInstance | null>(null);
    if (!ref.current) {
      ref.current = createMockForm();
    }
    latestFormRef.current = ref.current;
    return [ref.current];
  }

  function useWatch(name: string, form?: MockFormInstance) {
    const [, setTick] = React.useState(0);
    React.useEffect(() => {
      if (!form) {
        return;
      }
      const listener = () => setTick((t) => t + 1);
      form._listeners.add(listener);
      return () => {
        form._listeners.delete(listener);
      };
    }, [form]);
    return form ? form.getFieldValue(name) : undefined;
  }

  const Form = Object.assign(
    ({
      children,
      disabled,
    }: {
      children?: React.ReactNode;
      disabled?: boolean;
      form?: unknown;
      component?: unknown;
    }) => (
      <form data-testid="mock-form" data-disabled={String(Boolean(disabled))}>
        {children}
      </form>
    ),
    { useForm, useWatch },
  );

  const stableAppMessage = {
    success: messageSuccessMock,
    error: messageErrorMock,
  };

  return {
    App: {
      useApp: () => ({
        message: stableAppMessage,
      }),
    },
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
    Form,
    Result: ({
      title,
      subTitle,
      extra,
    }: {
      title?: React.ReactNode;
      subTitle?: React.ReactNode;
      extra?: React.ReactNode;
    }) => (
      <div data-testid="save-result">
        <h2>{title}</h2>
        <p>{subTitle}</p>
        <div>{extra}</div>
      </div>
    ),
    Spin: () => <div data-testid="save-spin">loading</div>,
  };
});

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => useLocaleMock(),
}));

vi.mock("@/lib/auth-backend-client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth-backend-client")>(
    "@/lib/auth-backend-client",
  );
  return {
    ...actual,
    fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
    unwrapBackendData: (payload: unknown) => unwrapBackendDataMock(payload),
  };
});

vi.mock("@/components/page/shared/page-intro", () => ({
  PageIntro: ({ title, description }: { title?: React.ReactNode; description?: React.ReactNode }) => (
    <div data-testid="page-intro">
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  ),
}));

vi.mock("@/components/page/shared/save-editor-chrome", () => ({
  SaveEditorNotices: ({
    showSignInNotice,
    signInPrompt,
    showRequestNotice,
    requestPrompt,
  }: {
    showSignInNotice: boolean;
    signInPrompt: string;
    showRequestNotice: boolean;
    requestPrompt: string;
  }) => (
    <div data-testid="save-notices">
      {showSignInNotice ? <div data-testid="signin-notice">{signInPrompt}</div> : null}
      {showRequestNotice ? <div data-testid="request-notice">{requestPrompt}</div> : null}
    </div>
  ),
  SaveEditorSteps: ({ currentStep }: { currentStep: number }) => (
    <div data-testid="save-steps">step:{currentStep}</div>
  ),
  SaveEditorActionsRow: ({
    showPrevious,
    showNext,
    nextDisabled,
    submitDisabled,
    submitLabel,
    onPrevious,
    onNext,
    onSubmit,
  }: {
    showPrevious?: boolean;
    showNext?: boolean;
    nextDisabled?: boolean;
    submitDisabled?: boolean;
    submitLabel?: string;
    onPrevious?: () => void;
    onNext?: () => void;
    onSubmit?: () => void;
  }) => (
    <div data-testid="save-actions">
      {showPrevious ? (
        <button type="button" onClick={onPrevious}>
          action-previous
        </button>
      ) : null}
      {showNext ? (
        <button type="button" disabled={nextDisabled} onClick={onNext}>
          action-next
        </button>
      ) : null}
      {onSubmit ? (
        <button type="button" disabled={submitDisabled} onClick={onSubmit}>
          {submitLabel ?? "action-submit"}
        </button>
      ) : null}
    </div>
  ),
  SaveEditorSurface: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  SaveEditorErrorAlert: ({ error }: { error?: string | null }) =>
    error ? <div role="alert">{error}</div> : null,
  SaveEditorPreviewBanner: () => <div data-testid="save-preview-banner" />,
  SaveEditorSection: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  SaveEditorTitleWithType: ({
    title,
    entityType,
  }: {
    title: React.ReactNode;
    entityType: string;
  }) => (
    <span>
      {title}
      <span data-testid={`editor-type-badge-${entityType}`}>{entityType}</span>
    </span>
  ),
}));

vi.mock("@/components/page/news/news-save-sections", () => ({
  NewsBasicsSection: (props: Record<string, unknown>) => {
    latestSectionPropsRef.current.basics = props;
    const onRatingChange = props.onRatingChange as (value: number) => void;
    return (
      <div data-testid="news-basics">
        <button type="button" onClick={() => onRatingChange(5)}>
          set-rating-5
        </button>
      </div>
    );
  },
  NewsAssociationsSection: (props: Record<string, unknown>) => {
    latestSectionPropsRef.current.associations = props;
    const onSiteSearch = props.onSiteSearch as (v: string) => void;
    const onItemSearch = props.onItemSearch as (v: string) => void;
    const onEventSearch = props.onEventSearch as (v: string) => void;
    return (
      <div data-testid="news-associations">
        <div data-testid="site-options">
          {JSON.stringify(props.siteOptions)}
        </div>
        <div data-testid="item-options">
          {JSON.stringify(props.itemOptions)}
        </div>
        <div data-testid="event-options">
          {JSON.stringify(props.eventOptions)}
        </div>
        <button type="button" onClick={() => onSiteSearch("a")}>
          site-search-short
        </button>
        <button type="button" onClick={() => onSiteSearch("ama")}>
          site-search-ama
        </button>
        <button type="button" onClick={() => onSiteSearch("nomatch")}>
          site-search-nomatch
        </button>
        <button type="button" onClick={() => onItemSearch("ab")}>
          item-search-short
        </button>
        <button type="button" onClick={() => onItemSearch("mac")}>
          item-search-mac
        </button>
        <button type="button" onClick={() => onEventSearch("ev")}>
          event-search-short
        </button>
        <button type="button" onClick={() => onEventSearch("prime")}>
          event-search-prime
        </button>
      </div>
    );
  },
  NewsTimingSection: (props: Record<string, unknown>) => {
    latestSectionPropsRef.current.timing = props;
    const getStartValue = props.getStartValue as () => string | undefined;
    return <div data-testid="news-timing">start:{getStartValue() ?? "none"}</div>;
  },
  NewsExtrasSection: (props: Record<string, unknown>) => {
    latestSectionPropsRef.current.extras = props;
    const onMediaChange = props.onMediaChange as (files: unknown[]) => void;
    return (
      <div data-testid="news-extras">
        files:{(props.mediaFiles as unknown[]).length}
        <button
          type="button"
          onClick={() =>
            onMediaChange([
              {
                uid: "remote-1",
                name: "existing.png",
                url: "https://cdn.example.com/existing.png",
              },
              {
                uid: "local-1",
                name: "photo.jpg",
                type: "image/jpeg",
                originFileObj: new File(["img"], "photo.jpg", { type: "image/jpeg" }),
              },
            ])
          }
        >
          attach-media
        </button>
      </div>
    );
  },
}));

vi.mock("@/components/page/news/news-detail-page", () => ({
  NewsDetailPage: ({ entity }: { entity: Record<string, unknown> }) => {
    latestPreviewEntityRef.current = entity;
    return <div data-testid="news-preview">{String(entity.title ?? "")}</div>;
  },
}));

import { getAppMessages } from "@/i18n/get-app-messages";
import { NewsSavePageClient } from "./news-save-page-client";

const newsMessages = getAppMessages("en").newsSave;

describe("NewsSavePageClient", () => {
  const originalFetch = globalThis.fetch;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    latestFormRef.current = null;
    latestSectionPropsRef.current = {};
    latestPreviewEntityRef.current = null;
    useAuthMock.mockReset();
    useLocaleMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    unwrapBackendDataMock.mockClear();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();

    useLocaleMock.mockReturnValue({ locale: "en", setLocale: vi.fn() });
    URL.createObjectURL = vi.fn(() => "blob:http://localhost/local-1");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.useRealTimers();
  });

  it("shows sign-in notice when signed out and handles initial load failure", async () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });
    fetchBackendWithAuthMock.mockRejectedValue(new Error("init failed"));

    render(<NewsSavePageClient initialType="news" />);

    await waitFor(() => {
      expect(screen.getByTestId("signin-notice")).toBeInTheDocument();
      expect(messageErrorMock).toHaveBeenCalledWith(newsMessages.loadError);
    });
    expect(screen.getByTestId("mock-form")).toHaveAttribute("data-disabled", "true");
  });

  it("supports searching sites/items/events, validation checks, media upload, preview, submission, and add-another reset", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "user-1", name: "Alex", Permission: { type: "user" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (path === "/condition") {
        return {
          data: [
            { pkey: "cond-new", name: "New" },
            { pkey: "cond-used", name: null },
          ],
        };
      }
      if (path === "/user-type/") {
        return { data: [{ pkey: "ut-student", name: "Student" }] };
      }
      if (path === "/search/site") {
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, string>;
        if (body.name === "ama") {
          return {
            data: [
              { pkey: "site-1", name: "Amazon", url: "https://amazon.com", published: true },
              { pkey: "site-2", name: "AmazDraft", published: false },
            ],
          };
        }
        if (body.url === "ama") {
          throw new Error("partial site query failed");
        }
        return { data: [] };
      }
      if (path === "/search/item") {
        return { data: [{ pkey: "item-1", name: "MacBook Pro" }] };
      }
      if (path === "/search/event") {
        return { data: [{ pkey: "event-1", name: "Prime Day" }] };
      }
      if (path === "/news/image-upload-url") {
        return { data: ["https://cdn.example.com/uploaded/photo.jpg?token=abc"] };
      }
      if (path === "/news") {
        return { data: { pkey: "created-news-1" } };
      }
      return { data: [] };
    });

    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, statusText: "OK" });
    const onViewNews = vi.fn();

    render(<NewsSavePageClient initialType="news" onViewNews={onViewNews} />);

    await waitFor(() => {
      expect(screen.getByTestId("news-basics")).toBeInTheDocument();
    });
    expect(latestFormRef.current?.getFieldValue("condition")).toBe("cond-new");

    // Rating button
    fireEvent.click(screen.getByRole("button", { name: "set-rating-5" }));
    expect(latestFormRef.current?.getFieldValue("rating")).toBe(5);

    // Trigger debounced site search (twice quickly to hit clearTimeout), then wait
    fireEvent.click(screen.getByRole("button", { name: "site-search-ama" }));
    fireEvent.click(screen.getByRole("button", { name: "site-search-ama" }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    await waitFor(() => {
      expect(screen.getByTestId("site-options")).toHaveTextContent(
        "Amazon (https://amazon.com)",
      );
      expect(screen.getByTestId("site-options")).toHaveTextContent("AmazDraft (Unpublished)");
    });

    // Select site-1 and test fallback filtering + short search preserving selected option
    act(() => {
      latestFormRef.current?.setFieldValue("site", "site-1");
    });
    fireEvent.click(screen.getByRole("button", { name: "site-search-nomatch" }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    fireEvent.click(screen.getByRole("button", { name: "site-search-ama" }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    fireEvent.click(screen.getByRole("button", { name: "site-search-short" }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    expect(screen.getByTestId("site-options")).toHaveTextContent("site-1");

    // Item search (valid & short) and Event search (valid, short, error)
    fireEvent.click(screen.getByRole("button", { name: "item-search-mac" }));
    fireEvent.click(screen.getByRole("button", { name: "event-search-prime" }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    await waitFor(() => {
      expect(screen.getByTestId("item-options")).toHaveTextContent("MacBook Pro");
      expect(screen.getByTestId("event-options")).toHaveTextContent("Prime Day");
    });
    act(() => {
      latestFormRef.current?.setFieldValue("item", "item-1");
      latestFormRef.current?.setFieldValue("event", "event-1");
    });
    fireEvent.click(screen.getByRole("button", { name: "item-search-short" }));
    fireEvent.click(screen.getByRole("button", { name: "event-search-short" }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });

    // Item search error branch
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("item search fail"));
    fireEvent.click(screen.getByRole("button", { name: "item-search-mac" }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });

    // Attach remote + local media files
    fireEvent.click(screen.getByRole("button", { name: "attach-media" }));
    expect(screen.getByTestId("news-extras")).toHaveTextContent("files:2");

    // Validation failures on submit: empty title, empty link, invalid link, empty description
    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("news-preview")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: newsMessages.actions.submit }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(newsMessages.validation.titleRequired);
    });

    fireEvent.click(screen.getByRole("button", { name: "action-previous" }));
    act(() => {
      latestFormRef.current?.setFieldsValue({ title: "MacBook Deal" });
    });
    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("news-preview")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: newsMessages.actions.submit }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(newsMessages.validation.linkRequired);
    });

    fireEvent.click(screen.getByRole("button", { name: "action-previous" }));
    act(() => {
      latestFormRef.current?.setFieldsValue({ link: "ftp://invalid" });
    });
    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("news-preview")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: newsMessages.actions.submit }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(newsMessages.validation.linkInvalid);
    });

    fireEvent.click(screen.getByRole("button", { name: "action-previous" }));
    act(() => {
      latestFormRef.current?.setFieldsValue({ link: "https://amazon.com/deal" });
    });
    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("news-preview")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: newsMessages.actions.submit }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(newsMessages.validation.descriptionRequired);
    });

    // Populate full valid deal including timed dates & incentives
    fireEvent.click(screen.getByRole("button", { name: "action-previous" }));
    act(() => {
      latestFormRef.current?.setFieldsValue({
        price: "999",
        shipping: "0",
        formal_price: "1299",
        formal_shipping: "15",
        buying_condition: ["ut-student"],
        YMMV: true,
        timed: true,
        start_time: "2026-06-01T10:00",
        end_time: "2026-06-02T10:00",
        incentive_amount: "20",
        incentive_info: "Cash back",
        description: "Awesome price drop!",
      });
    });

    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("news-preview")).toHaveTextContent("MacBook Deal");
    });
    expect(latestPreviewEntityRef.current).toMatchObject({
      title: "MacBook Deal",
      price: 999,
      formal_price: 1299,
      YMMV: true,
      buying_condition: ["Student"],
    });

    // Submit failure first
    fetchBackendWithAuthMock.mockImplementationOnce(async () => {
      throw new Error("upload fail");
    });
    fireEvent.click(screen.getByRole("button", { name: newsMessages.actions.submit }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(newsMessages.submitError);
    });

    // Submit success
    fireEvent.click(screen.getByRole("button", { name: newsMessages.actions.submit }));
    await waitFor(() => {
      expect(screen.getByTestId("save-result")).toBeInTheDocument();
      expect(messageSuccessMock).toHaveBeenCalledWith(newsMessages.submitSuccess);
    });

    const viewNewsLink = screen.getByRole("link", { name: newsMessages.actions.viewNews });
    expect(viewNewsLink).toHaveAttribute("href", "/news-detail/created-news-1");
    fireEvent.click(viewNewsLink);
    expect(onViewNews).toHaveBeenCalledTimes(1);

    // Add another resets state and revokes blob URLs
    fireEvent.click(screen.getByRole("button", { name: newsMessages.actions.addAnother }));
    await waitFor(() => {
      expect(screen.getByTestId("save-steps")).toHaveTextContent("step:0");
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:http://localhost/local-1");
    });
  });

  it("loads existing news in edit mode, enforces ownership notice, and submits PUT updates", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "other-user", Permission: { type: "user" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/condition") {
        return { data: [{ pkey: "cond-new", name: "New" }] };
      }
      if (path === "/user-type/") {
        return { data: [] };
      }
      if (path.startsWith("/news/detail/")) {
        return {
          data: {
            pkey: "news-99",
            title: "Existing Deal",
            link: "https://example.com/deal",
            price: 50,
            shipping: 5,
            formal_price: "80",
            formal_shipping: "10",
            rating: 10,
            Condition: { pkey: "cond-new", name: "New" },
            buying_condition: ["student"],
            YMMV: 1,
            bulk_deal: 1,
            bulk_quantity: 5,
            start_time: "2026-05-20T10:00:00.000Z",
            end_time: "invalid-date",
            Site: { pkey: "site-1", name: "Amazon" },
            Item: { pkey: "item-1", name: "Mouse" },
            Event: { pkey: "event-1", name: "Sale" },
            incentive_amount: 5,
            incentive_info: "Coupon",
            description: "Original description",
            media: ["https://cdn.example.com/1.png"],
            User: { pkey: "owner-1" },
          },
        };
      }
      if (path === "/news") {
        return { data: { pkey: "news-99" } };
      }
      return { data: null };
    });

    const { rerender } = render(
      <NewsSavePageClient initialType="news" initialId="news-99" showIntro={false} submitActionLabel="Publish" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("request-notice")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("page-intro")).not.toBeInTheDocument();
    expect(latestFormRef.current?.getFieldValue("title")).toBe("Existing Deal");
    expect(latestFormRef.current?.getFieldValue("timed")).toBe(true);
    expect(latestFormRef.current?.getFieldValue("bulk_deal")).toBe(true);
    expect(latestFormRef.current?.getFieldValue("bulk_quantity")).toBe("5");

    // Switch to admin user so form is editable and submit PUT
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });
    rerender(
      <NewsSavePageClient initialType="news" initialId="news-99" showIntro={false} submitActionLabel="Publish" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("news-preview")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/news",
        expect.objectContaining({ method: "PUT" }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith(newsMessages.updateSuccess);
    });
  });

  it("seeds initial entity by type and hydrates initialDraft", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "user-1", Permission: { type: "user" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (path === "/condition" || path === "/user-type/") {
        return { data: [] };
      }
      if (path === "/search/type-pkey") {
        const body = JSON.parse(String(init?.body ?? "{}")) as { type?: string; pkey?: string };
        return { data: { pkey: body.pkey, name: `Resolved ${body.type}` } };
      }
      return { data: null };
    });

    // Seed site via initialType="site"
    const { unmount } = render(<NewsSavePageClient initialType="site" initialId="s-1" />);
    await waitFor(() => {
      expect(latestFormRef.current?.getFieldValue("site")).toBe("s-1");
    });
    unmount();

    // Hydrate initialDraft with site, item, event, and images
    render(
      <NewsSavePageClient
        initialType="news"
        initialDraft={{
          title: "Draft Title",
          link: "https://example.com",
          price: "10",
          shipping: "0",
          site: "s-draft",
          item: "i-draft",
          event: "e-draft",
          images: ["https://cdn.example.com/draft.png"],
          description: "Draft desc",
        }}
      />,
    );

    await waitFor(() => {
      expect(latestFormRef.current?.getFieldValue("title")).toBe("Draft Title");
      expect(latestFormRef.current?.getFieldValue("site")).toBe("s-draft");
      expect(latestFormRef.current?.getFieldValue("item")).toBe("i-draft");
      expect(latestFormRef.current?.getFieldValue("event")).toBe("e-draft");
      expect(screen.getByTestId("news-extras")).toHaveTextContent("files:1");
    });
  });

  it("handles missing detail payload on edit mode load", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/condition" || path === "/user-type/") {
        return { data: [] };
      }
      return { data: null };
    });

    render(<NewsSavePageClient initialType="news" initialId="missing-id" />);

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(newsMessages.loadError);
    });
  });

  it("guards double submits and surfaces 4xx backend messages on news submit", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/news") {
        return { data: { pkey: "created-news-1" } };
      }
      return { data: [] };
    });

    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, statusText: "OK" });

    render(<NewsSavePageClient initialType="news" />);
    await waitFor(() => {
      expect(screen.getByTestId("news-basics")).toBeInTheDocument();
    });

    act(() => {
      latestFormRef.current?.setFieldsValue({
        title: "MacBook Deal",
        link: "https://example.com/deal",
        description: "Awesome price drop!",
        price: "999",
        shipping: "0",
      });
    });
    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("news-preview")).toBeInTheDocument();
    });

    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    // 4xx backend error: backend message shown, no console noise
    fetchBackendWithAuthMock.mockRejectedValueOnce(
      new BackendHttpError({
        status: 409,
        statusText: "Conflict",
        path: "/news",
        payload: { message: "Link already used" },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: newsMessages.actions.submit }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Link already used");
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();

    // Double submit while a create is in flight: only one request goes out
    const createCallsBefore = fetchBackendWithAuthMock.mock.calls.filter(
      ([path]) => path === "/news",
    ).length;
    let releaseCreate: ((value: unknown) => void) | undefined;
    fetchBackendWithAuthMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          releaseCreate = resolve;
        }),
    );
    const submitButton = screen.getByRole("button", { name: newsMessages.actions.submit });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(releaseCreate).toBeDefined();
    });
    act(() => {
      releaseCreate?.({ data: { pkey: "created-news-2" } });
    });
    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith(newsMessages.submitSuccess);
    });
    const createCallsAfter = fetchBackendWithAuthMock.mock.calls.filter(
      ([path]) => path === "/news",
    ).length;
    expect(createCallsAfter).toBe(createCallsBefore + 1);

    consoleErrorSpy.mockRestore();
  });

  it("supports creating a discussion post without site, item, price, shipping, link, condition, or rating", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "user-1", name: "Alex", Permission: { type: "user" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/condition") {
        return { data: [{ pkey: "cond-new", name: "New" }] };
      }
      if (path === "/user-type/") {
        return { data: [] };
      }
      if (path === "/news") {
        return { data: { pkey: "discussion-1" } };
      }
      return { data: [] };
    });

    render(<NewsSavePageClient initialType="news" />);
    await waitFor(() => {
      expect(screen.getByTestId("news-basics")).toBeInTheDocument();
    });

    const onDiscussionChange = latestSectionPropsRef.current.basics
      ?.onDiscussionChange as ((checked: boolean) => void) | undefined;
    expect(onDiscussionChange).toBeDefined();

    // Toggle discussion on -> clears default "New" condition; toggle off -> restores it; toggle back on
    act(() => {
      latestFormRef.current?.setFieldValue("is_discussion", true);
      onDiscussionChange?.(true);
    });
    expect(latestFormRef.current?.getFieldValue("condition")).toBeUndefined();

    act(() => {
      latestFormRef.current?.setFieldValue("is_discussion", false);
      onDiscussionChange?.(false);
    });
    expect(latestFormRef.current?.getFieldValue("condition")).toBe("cond-new");

    act(() => {
      latestFormRef.current?.setFieldValue("is_discussion", true);
      onDiscussionChange?.(true);
      latestFormRef.current?.setFieldsValue({
        title: "Best card for warehouse clubs?",
        description: "Comparing Visa options for Costco.",
        link: "",
        price: "",
        shipping: "",
      });
    });

    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("news-preview")).toBeInTheDocument();
    });
    expect(latestPreviewEntityRef.current?.is_discussion).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: newsMessages.actions.submit }));
    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith(newsMessages.submitSuccess);
    });

    const postCall = fetchBackendWithAuthMock.mock.calls.find(
      ([path, init]) => path === "/news" && (init as RequestInit | undefined)?.method === "POST",
    );
    expect(postCall).toBeDefined();
    const sentPayload = JSON.parse(String((postCall?.[1] as RequestInit).body)) as Record<
      string,
      unknown
    >;
    expect(sentPayload).toMatchObject({
      title: "Best card for warehouse clubs?",
      description: "Comparing Visa options for Costco.",
      is_discussion: true,
      site: null,
      item: null,
      condition: null,
      link: null,
      price: null,
      shipping: null,
    });
    expect(sentPayload).not.toHaveProperty("rating");
    expect(sentPayload).not.toHaveProperty("enable_scraping");
  });

  it("initializes in discussion mode without default condition when initialType is discussion", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "user-1", name: "Alex", Permission: { type: "user" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/condition") {
        return { data: [{ pkey: "cond-new", name: "New" }] };
      }
      if (path === "/user-type/") {
        return { data: [] };
      }
      return { data: [] };
    });

    render(<NewsSavePageClient initialType="discussion" />);
    await waitFor(() => {
      expect(screen.getByTestId("news-basics")).toBeInTheDocument();
    });

    expect(latestFormRef.current?.getFieldValue("is_discussion")).toBe(true);
    expect(latestFormRef.current?.getFieldValue("condition")).toBeUndefined();
    expect(latestSectionPropsRef.current.basics?.isDiscussion).toBe(true);
    expect(latestSectionPropsRef.current.associations?.isDiscussion).toBe(true);
  });
});
