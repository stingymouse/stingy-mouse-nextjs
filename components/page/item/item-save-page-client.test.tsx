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
      resetFields: () => void;
      validateFields: () => Promise<Record<string, unknown>>;
    },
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

vi.mock("@/components/page/item/item-save-sections", () => ({
  ItemBasicsSection: ({ onRatingChange }: { onRatingChange: (v: number) => void }) => (
    <div data-testid="item-basics">
      <button type="button" onClick={() => onRatingChange(4.5)}>
        set-item-rating
      </button>
    </div>
  ),
  ItemAssociationsSection: ({
    brandOptions,
    familyTree,
    onBrandSearch,
    onBrandSelect,
    onBrandClear,
  }: {
    brandOptions: unknown[];
    familyTree: unknown[];
    onBrandSearch: (kw: string) => void;
    onBrandSelect: (val: string) => void;
    onBrandClear: () => void;
  }) => (
    <div data-testid="item-associations">
      <div data-testid="brand-options">{JSON.stringify(brandOptions)}</div>
      <div data-testid="family-tree">{JSON.stringify(familyTree)}</div>
      <button type="button" onClick={() => onBrandSearch("ap")}>
        brand-search-short
      </button>
      <button type="button" onClick={() => onBrandSearch("apple")}>
        brand-search-apple
      </button>
      <button type="button" onClick={() => onBrandSelect("brand-1")}>
        select-brand-1
      </button>
      <button type="button" onClick={onBrandClear}>
        clear-brand
      </button>
    </div>
  ),
  ItemMediaSection: ({
    mediaFiles,
    onMediaChange,
  }: {
    mediaFiles: unknown[];
    onMediaChange: (files: unknown[]) => void;
  }) => (
    <div data-testid="item-media">
      files:{mediaFiles.length}
      <button
        type="button"
        onClick={() =>
          onMediaChange([
            {
              uid: "remote-1",
              name: "old.png",
              url: "https://cdn.example.com/old.png",
            },
            {
              uid: "local-1",
              name: "new.png",
              type: "image/png",
              originFileObj: new File(["png"], "new.png", { type: "image/png" }),
            },
          ])
        }
      >
        attach-item-media
      </button>
    </div>
  ),
  ItemResourcesSection: () => <div data-testid="item-resources" />,
}));

vi.mock("@/components/page/item/item-detail-page", () => ({
  ItemDetailPage: ({ entity }: { entity: Record<string, unknown> }) => {
    latestPreviewEntityRef.current = entity;
    return <div data-testid="item-preview">{String(entity.name ?? "")}</div>;
  },
}));

import { getAppMessages } from "@/i18n/get-app-messages";
import { ItemSavePageClient } from "./item-save-page-client";

const itemMessages = getAppMessages("en").itemSave;

describe("ItemSavePageClient", () => {
  const originalFetch = globalThis.fetch;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    latestFormRef.current = null;
    latestPreviewEntityRef.current = null;
    useAuthMock.mockReset();
    useLocaleMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    unwrapBackendDataMock.mockClear();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();

    useLocaleMock.mockReturnValue({ locale: "en", setLocale: vi.fn() });
    URL.createObjectURL = vi.fn(() => "blob:http://localhost/item-local-1");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it("shows sign-in notice when signed out", async () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });

    render(<ItemSavePageClient initialType="item" />);

    await waitFor(() => {
      expect(screen.getByTestId("signin-notice")).toBeInTheDocument();
      expect(screen.getByTestId("mock-form")).toHaveAttribute("data-disabled", "true");
    });
  });

  it("supports brand/family lookup, media upload, preview, direct moderator creation, failure recovery, and reset", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/search/brand") {
        return {
          data: [
            { pkey: "brand-1", name: "Apple" },
            { name: "MissingId" },
          ],
        };
      }
      if (path === "/brand/families/brand-1") {
        return {
          data: [
            { pkey: "fam-root", name: "Computers" },
            { pkey: "fam-child", name: "MacBook Pro", parent_pkey: "fam-root" },
            { pkey: "fam-other", name: "Accessories" },
            { name: "NoPkey" },
          ],
        };
      }
      if (path === "/item/image-upload-url") {
        return { data: ["https://cdn.example.com/item/new.png?sig=1"] };
      }
      if (path === "/item") {
        return { data: { pkey: "item-created-1" } };
      }
      return { data: [] };
    });

    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, statusText: "OK" });
    const onViewItem = vi.fn();

    render(<ItemSavePageClient initialType="item" onViewItem={onViewItem} />);

    await waitFor(() => {
      expect(screen.getByTestId("item-basics")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "set-item-rating" }));
    expect(latestFormRef.current?.getFieldValue("rating")).toBe(4.5);

    // Brand search short, debounced valid search, and error branch
    fireEvent.click(screen.getByRole("button", { name: "brand-search-short" }));
    fireEvent.click(screen.getByRole("button", { name: "brand-search-apple" }));
    fireEvent.click(screen.getByRole("button", { name: "brand-search-apple" }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    await waitFor(() => {
      expect(screen.getByTestId("brand-options")).toHaveTextContent("Apple");
    });

    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("brand search failed"));
    fireEvent.click(screen.getByRole("button", { name: "brand-search-apple" }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });

    // Brand select loads family tree; clear resets family; select error caught cleanly
    fireEvent.click(screen.getByRole("button", { name: "select-brand-1" }));
    await waitFor(() => {
      expect(screen.getByTestId("family-tree")).toHaveTextContent("MacBook Pro");
    });
    fireEvent.click(screen.getByRole("button", { name: "clear-brand" }));
    expect(screen.getByTestId("family-tree")).toHaveTextContent("[]");

    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("families failed"));
    fireEvent.click(screen.getByRole("button", { name: "select-brand-1" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/brand/families/brand-1");
    });

    // Re-select successfully
    fireEvent.click(screen.getByRole("button", { name: "select-brand-1" }));
    await waitFor(() => {
      expect(screen.getByTestId("family-tree")).toHaveTextContent("MacBook Pro");
    });

    // Attach images & fill form fields
    fireEvent.click(screen.getByRole("button", { name: "attach-item-media" }));
    act(() => {
      latestFormRef.current?.setFieldsValue({
        name: "MacBook Pro 14",
        year: 2026,
        model: "M4-14",
        brand: "brand-1",
        family: "fam-child",
        scraping: true,
        barcode_type: "UPC",
        barcode: "1234567890",
        description: "Flagship laptop",
        resources: [
          { title: "Spec Sheet", link: "https://apple.com/specs" },
          { title: "   ", link: "   " },
        ],
      });
    });

    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("item-preview")).toHaveTextContent("MacBook Pro 14");
    });
    expect(latestPreviewEntityRef.current).toMatchObject({
      name: "MacBook Pro 14",
      Brand: { pkey: "brand-1", name: "Apple" },
      Item_family: { pkey: "fam-child", name: "MacBook Pro" },
    });

    // Previous -> Next -> submit failure -> submit success
    fireEvent.click(screen.getByRole("button", { name: "action-previous" }));
    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("item-preview")).toBeInTheDocument();
    });

    fetchBackendWithAuthMock.mockImplementationOnce(async () => {
      throw new Error("submit failed");
    });
    fireEvent.click(screen.getByRole("button", { name: itemMessages.actions.submit }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(itemMessages.submitError);
    });

    fireEvent.click(screen.getByRole("button", { name: itemMessages.actions.submit }));
    await waitFor(() => {
      expect(screen.getByTestId("save-result")).toBeInTheDocument();
      expect(messageSuccessMock).toHaveBeenCalledWith(itemMessages.submitSuccess);
    });
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
      "/item",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"published":true'),
      }),
    );

    const viewItemLink = screen.getByRole("link", { name: itemMessages.actions.viewItem });
    expect(viewItemLink).toHaveAttribute("href", "/item-detail/item-created-1");
    fireEvent.click(viewItemLink);
    expect(onViewItem).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: itemMessages.actions.addAnother }));
    await waitFor(() => {
      expect(screen.getByTestId("save-steps")).toHaveTextContent("step:0");
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:http://localhost/item-local-1");
    });
  });

  it("edits HTML item description preserving original HTML when unchanged and replacing when edited", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/item/detail/item-42") {
        return {
          data: {
            pkey: "item-42",
            name: "Camera X",
            rating: "8",
            year: "2025",
            model: "CX-100",
            disable_scraping: 1,
            barcode_type: "ASIN",
            barcode: "B000123",
            description: "<p>Rich <strong>HTML</strong> body</p>",
            Brand: { pkey: "b-sony", name: "Sony" },
            Item_family: { pkey: "f-cam", name: "Cameras" },
            resources: '[{"title":"Manual","link":"https://sony.com/manual"}]',
            media: ["https://cdn.example.com/cam.png"],
          },
        };
      }
      if (path === "/brand/families/b-sony") {
        return { data: [{ pkey: "f-cam", name: "Cameras" }] };
      }
      if (path === "/item") {
        return { data: { pkey: "item-42" } };
      }
      return { data: [] };
    });

    render(
      <ItemSavePageClient
        initialType="item"
        initialId="item-42"
        showIntro={false}
        autoPublishOnUpdate
        submitActionLabel="Publish"
      />,
    );

    await waitFor(() => {
      expect(latestFormRef.current?.getFieldValue("name")).toBe("Camera X");
    });
    expect(latestFormRef.current?.getFieldValue("scraping")).toBe(false);
    expect(latestFormRef.current?.getFieldValue("description")).toBe("Rich HTML body");
    expect(screen.queryByTestId("page-intro")).not.toBeInTheDocument();

    // Submit without changing description -> original HTML is preserved
    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("item-preview")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/item",
        expect.objectContaining({
          method: "PUT",
          body: expect.stringContaining('"<p>Rich <strong>HTML</strong> body</p>"'),
        }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith(itemMessages.updateSuccess);
    });
  });

  it("submits create and change item requests in request mode for standard users", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "user-1", Permission: { type: "user" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/search/type-pkey") {
        return { data: { pkey: "b-1", name: "Bose" } };
      }
      if (path === "/brand/families/b-1") {
        return { data: [{ pkey: "f-1", name: "Audio" }] };
      }
      if (path === "/request/create") {
        return { data: { pkey: "req-1" } };
      }
      if (path === "/item/detail/item-77") {
        return {
          data: {
            pkey: "item-77",
            name: "QC Ultra",
            year: 2025,
            model: "QCU",
            description: "Plain text description",
            resources: "{bad json",
            Brand: { pkey: "b-1", name: "Bose" },
            Item_family: { pkey: "f-1", name: "Audio" },
          },
        };
      }
      return { data: [] };
    });

    // Create item request with initialDraft
    const { unmount } = render(
      <ItemSavePageClient
        initialType="item"
        submissionMode="request"
        initialDraft={{
          name: "Draft Speaker",
          brand: "b-1",
          family: "f-1",
          year: 2026,
          model: "SP-1",
          description: "Nice sound",
          images: ["https://cdn.example.com/sp.png"],
          resources: [{ title: "Site", link: "https://bose.com" }],
        }}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("request-notice")).toBeInTheDocument();
      expect(latestFormRef.current?.getFieldValue("name")).toBe("Draft Speaker");
    });

    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("item-preview")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit item request" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/create",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining("Request to create: Draft Speaker"),
        }),
      );
      expect(screen.getByText("Item request submitted")).toBeInTheDocument();
    });
    unmount();

    // Change item request in edit mode
    render(
      <ItemSavePageClient
        initialType="item"
        initialId="item-77"
        submissionMode="request"
      />,
    );
    await waitFor(() => {
      expect(latestFormRef.current?.getFieldValue("name")).toBe("QC Ultra");
    });
    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("item-preview")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit item request" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/create",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining("Request to change: QC Ultra"),
        }),
      );
    });
  });

  it("seeds brand when initialType is brand and handles edit load errors", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/search/type-pkey") {
        return { data: { pkey: "b-9", name: "Nikon" } };
      }
      if (path === "/brand/families/b-9") {
        return { data: [{ pkey: "f-9", name: "Lenses" }] };
      }
      return { data: null };
    });

    const { unmount } = render(<ItemSavePageClient initialType="brand" initialId="b-9" />);
    await waitFor(() => {
      expect(latestFormRef.current?.getFieldValue("brand")).toBe("b-9");
      expect(screen.getByTestId("family-tree")).toHaveTextContent("Lenses");
    });
    unmount();

    // Missing detail returns loadError
    render(<ItemSavePageClient initialType="item" initialId="missing" />);
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(itemMessages.loadError);
    });
  });

  it("guards double submits and surfaces 4xx backend messages on item submit", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
      loading: false,
    });

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/brand/families/brand-1") {
        return { data: [{ pkey: "fam-child", name: "MacBook Pro" }] };
      }
      if (path === "/item") {
        return { data: { pkey: "item-created-1" } };
      }
      return { data: [] };
    });

    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, statusText: "OK" });

    render(<ItemSavePageClient initialType="item" />);
    await waitFor(() => {
      expect(screen.getByTestId("item-basics")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "set-item-rating" }));
    fireEvent.click(screen.getByRole("button", { name: "select-brand-1" }));
    await waitFor(() => {
      expect(screen.getByTestId("family-tree")).toHaveTextContent("MacBook Pro");
    });
    act(() => {
      latestFormRef.current?.setFieldsValue({
        name: "MacBook Pro 14",
        year: 2026,
        model: "M4",
        brand: "brand-1",
        family: "fam-child",
      });
    });
    fireEvent.click(screen.getByRole("button", { name: "action-next" }));
    await waitFor(() => {
      expect(screen.getByTestId("item-preview")).toBeInTheDocument();
    });

    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    // 4xx backend error: backend message shown, no console noise
    fetchBackendWithAuthMock.mockRejectedValueOnce(
      new BackendHttpError({
        status: 400,
        statusText: "Bad Request",
        path: "/item",
        payload: { message: "Name is taken" },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: itemMessages.actions.submit }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Name is taken");
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();

    // Double submit while a create is in flight: only one request goes out
    const createCallsBefore = fetchBackendWithAuthMock.mock.calls.filter(
      ([path]) => path === "/item",
    ).length;
    let releaseCreate: ((value: unknown) => void) | undefined;
    fetchBackendWithAuthMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          releaseCreate = resolve;
        }),
    );
    const submitButton = screen.getByRole("button", { name: itemMessages.actions.submit });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(releaseCreate).toBeDefined();
    });
    act(() => {
      releaseCreate?.({ data: { pkey: "item-created-2" } });
    });
    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith(itemMessages.submitSuccess);
    });
    const createCallsAfter = fetchBackendWithAuthMock.mock.calls.filter(
      ([path]) => path === "/item",
    ).length;
    expect(createCallsAfter).toBe(createCallsBefore + 1);

    consoleErrorSpy.mockRestore();
  });
});
