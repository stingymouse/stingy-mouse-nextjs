import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useAuthMock,
  useLocaleMock,
  routerPushMock,
  searchParamsGetMock,
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
  getFirebaseAuthMock,
  applyActionCodeMock,
  getSearchBrandResultsMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  routerPushMock: vi.fn(),
  searchParamsGetMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn((payload: unknown) =>
    payload && typeof payload === "object" && "data" in payload
      ? ((payload as { data?: unknown }).data ?? null)
      : payload,
  ),
  getFirebaseAuthMock: vi.fn(),
  applyActionCodeMock: vi.fn(),
  getSearchBrandResultsMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: routerPushMock,
  }),
  useSearchParams: () => ({
    get: searchParamsGetMock,
  }),
}));

vi.mock("@firebase/auth", () => ({
  applyActionCode: (...args: unknown[]) => applyActionCodeMock(...args),
}));

vi.mock("@/lib/firebase-client", () => ({
  getFirebaseAuth: () => getFirebaseAuthMock(),
}));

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

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/stingy-mouse-api")>();
  return {
    ...actual,
    getSearchBrandResults: (...args: unknown[]) => getSearchBrandResultsMock(...args),
  };
});

vi.mock("@/components/page/shared/page-intro", () => ({
  PageIntro: ({ title }: { title?: React.ReactNode }) => <div data-testid="page-intro">{title}</div>,
}));

vi.mock("@/components/page/user/user-direct-message-panel", () => ({
  UserDirectMessagePanel: ({ userId, userName }: { userId: string; userName: string }) => (
    <div data-testid="direct-message-panel">
      {userId}:{userName}
    </div>
  ),
}));

vi.mock("antd", () => {
  const Timer = ({
    onFinish,
  }: {
    value?: number;
    format?: string;
    onFinish?: () => void;
  }) => (
    <button type="button" data-testid="countdown-finish" onClick={onFinish}>
      finish-countdown
    </button>
  );

  const Statistic = Object.assign(
    ({ title, value }: { title?: React.ReactNode; value?: React.ReactNode }) => (
      <div data-testid={`stat-${String(title)}`}>
        <span>{title}</span>:<span>{String(value)}</span>
      </div>
    ),
    { Timer },
  );

  const AutoComplete = ({
    value,
    onChange,
    onSelect,
    options = [],
    notFoundContent,
    className,
    children,
  }: {
    value?: string;
    onChange?: (val: string) => void;
    onSelect?: (val: string, option: { value: string; label: string; brandId: string }) => void;
    options?: Array<{ value: string; label: string; brandId: string }>;
    notFoundContent?: React.ReactNode;
    className?: string;
    children?: React.ReactNode;
  }) => (
    <div data-testid="autocomplete" className={className}>
      <input
        data-testid="autocomplete-input"
        value={value ?? ""}
        onChange={(event) => onChange?.(event.target.value)}
      />
      {options.length > 0 ? (
        <ul>
          {options.map((opt) => (
            <li key={opt.brandId || opt.value}>
              <button type="button" onClick={() => onSelect?.(opt.value, opt)}>
                {opt.label}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div data-testid="autocomplete-not-found">{notFoundContent}</div>
      )}
      {children}
    </div>
  );

  return {
    Alert: ({ title, type }: { title?: React.ReactNode; type?: string }) => (
      <div role="alert" data-alert-type={type}>
        {title}
      </div>
    ),
    AutoComplete,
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
    Input: ({
      placeholder,
      "aria-label": ariaLabel,
    }: {
      placeholder?: string;
      "aria-label"?: string;
    }) => <input aria-label={ariaLabel} placeholder={placeholder} readOnly />,
    Spin: () => <div data-testid="verify-spin">spinner</div>,
    Statistic,
    Tooltip: ({
      title,
      children,
    }: {
      title?: React.ReactNode;
      children?: React.ReactNode;
    }) => (
      <div data-tooltip={title ? String(title) : ""}>
        {children}
      </div>
    ),
  };
});

import { getAppMessages } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { VerifyEmailPageClient } from "@/components/page/auth/verify-email-page-client";
import { ItemListBrandFilter } from "@/components/page/item/item-list-brand-filter";
import { UserProfilePage } from "@/components/page/user/user-profile-page";

const verifyMessages = getCommonMessages("en").auth.verify;
const userProfileMessages = getAppMessages("en").userProfile;

describe("UserProfilePage", () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    useLocaleMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    unwrapBackendDataMock.mockClear();

    useLocaleMock.mockReturnValue({ locale: "en", setLocale: vi.fn() });
  });

  it("shows login-required tooltips and placeholders when signed out or loading", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: true });
    const { container, rerender } = render(<UserProfilePage userId="u-1" user={null} />);

    expect(screen.getByText("User")).toBeInTheDocument();
    expect(screen.getByText("U")).toBeInTheDocument();
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
    expect(
      container.querySelector(`[data-tooltip="${userProfileMessages.checkingSignin}"]`),
    ).toBeInTheDocument();

    useAuthMock.mockReturnValue({ profile: null, loading: false });
    rerender(
      <UserProfilePage
        userId="u-1"
        user={{
          name: "Jordan",
          icon: "https://cdn.example.com/j.png",
          last_signed_in_time: "2026-12-28T15:30:00.000Z",
        }}
      />,
    );

    expect(screen.getByAltText("Jordan")).toHaveAttribute("src", "https://cdn.example.com/j.png");
    expect(screen.getByText(/Last signed in/i)).toBeInTheDocument();
    expect(screen.getByTestId("direct-message-panel")).toHaveTextContent("u-1:Jordan");
    expect(
      container.querySelector(`[data-tooltip="${userProfileMessages.loginRequiredStats}"]`),
    ).toBeInTheDocument();
  });

  it("loads and renders user statistics for signed-in viewers and handles fetch failures", async () => {
    useAuthMock.mockReturnValue({ profile: { pkey: "viewer-1" }, loading: false });
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: {
        watch: 12,
        message: "7",
        pricewatch: "not-a-num",
        rating: null,
        review: 3,
        news: "4",
      },
    });

    const { rerender } = render(
      <UserProfilePage userId="u-2" user={{ name: "Casey" }} />,
    );

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/user/stats/u-2");
      expect(screen.getByText("12")).toBeInTheDocument();
    });
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();

    // Error branch when userId changes and fetch rejects
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("stats failed"));
    rerender(<UserProfilePage userId="u-3" user={{ name: "ErrorUser" }} />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/user/stats/u-3");
      expect(screen.getAllByText("-").length).toBe(6);
    });
  });
});

describe("VerifyEmailPageClient", () => {
  beforeEach(() => {
    routerPushMock.mockReset();
    searchParamsGetMock.mockReset();
    getFirebaseAuthMock.mockReset();
    applyActionCodeMock.mockReset();
    useLocaleMock.mockReturnValue({ locale: "en", setLocale: vi.fn() });
  });

  it("shows configuration error when Firebase auth is unavailable", async () => {
    getFirebaseAuthMock.mockReturnValue(null);
    searchParamsGetMock.mockReturnValue("code-1");

    render(<VerifyEmailPageClient />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(verifyMessages.firebaseNotConfigured);
    });
    fireEvent.click(screen.getByRole("button", { name: verifyMessages.loginScreen }));
    expect(routerPushMock).toHaveBeenCalledWith("/login");
  });

  it("shows missing code error when oobCode query parameter is absent", async () => {
    getFirebaseAuthMock.mockReturnValue({ app: "mock" });
    searchParamsGetMock.mockReturnValue(null);

    render(<VerifyEmailPageClient />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(verifyMessages.missingCode);
    });
    expect(applyActionCodeMock).not.toHaveBeenCalled();
  });

  it("applies oobCode and shows verified state with countdown redirect and login CTA", async () => {
    getFirebaseAuthMock.mockReturnValue({ app: "mock" });
    searchParamsGetMock.mockReturnValue("valid-code");

    let resolveAction!: () => void;
    applyActionCodeMock.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveAction = resolve;
      }),
    );

    render(<VerifyEmailPageClient />);

    expect(screen.getByTestId("verify-spin")).toBeInTheDocument();
    expect(screen.getByText(verifyMessages.validatingTitle)).toBeInTheDocument();

    await act(async () => {
      resolveAction();
    });

    await waitFor(() => {
      expect(screen.getByText(verifyMessages.verifiedTitle)).toBeInTheDocument();
    });
    expect(applyActionCodeMock).toHaveBeenCalledWith({ app: "mock" }, "valid-code");

    fireEvent.click(screen.getByTestId("countdown-finish"));
    expect(routerPushMock).toHaveBeenCalledWith("/login");

    fireEvent.click(screen.getByRole("button", { name: verifyMessages.loginScreen }));
    expect(routerPushMock).toHaveBeenCalledTimes(2);
  });

  it("displays Firebase verification errors when applyActionCode rejects", async () => {
    getFirebaseAuthMock.mockReturnValue({ app: "mock" });
    searchParamsGetMock.mockReturnValue("expired-code");
    applyActionCodeMock.mockRejectedValue(new Error("The action code is expired."));

    render(<VerifyEmailPageClient />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("The action code is expired.");
    });
  });
});

describe("ItemListBrandFilter", () => {
  beforeEach(() => {
    routerPushMock.mockReset();
    getSearchBrandResultsMock.mockReset();
  });

  it("shows hint for short queries, searches brands for 3+ characters, navigates on select, and clears filter", async () => {
    let resolveSonySearch!: (val: { items: Record<string, unknown>[] }) => void;
    getSearchBrandResultsMock.mockImplementation((keyword: string) => {
      if (keyword === "sony") {
        return new Promise((resolve) => {
          resolveSonySearch = resolve;
        });
      }
      if (keyword === "fail") {
        return Promise.reject(new Error("search error"));
      }
      return Promise.resolve({ items: [] });
    });

    const { rerender } = render(
      <ItemListBrandFilter
        baseHref="/item-list"
        currentBrandId="b-old"
        currentBrandName="OldBrand"
        label="Brand filter"
        placeholder="Search brands"
        hint="Type 3 characters"
        loadingText="Searching..."
        emptyText="No brands found"
        clearLabel="Clear brand"
        compact
      />,
    );

    expect(screen.getByTestId("autocomplete")).toHaveClass("min-w-[14rem]");

    // Clear current brand
    fireEvent.click(screen.getByRole("button", { name: "Clear brand" }));
    expect(routerPushMock).toHaveBeenCalledWith("/item-list", { scroll: false });

    // Short query shows hint
    fireEvent.change(screen.getByTestId("autocomplete-input"), { target: { value: "so" } });
    await waitFor(() => {
      expect(screen.getByTestId("autocomplete-not-found")).toHaveTextContent("Type 3 characters");
    });

    // Type >= 3 chars triggers loading state and search
    fireEvent.change(screen.getByTestId("autocomplete-input"), { target: { value: "sony" } });
    await waitFor(() => {
      expect(getSearchBrandResultsMock).toHaveBeenCalledWith("sony", 1);
      expect(screen.getByTestId("autocomplete-not-found")).toHaveTextContent("Searching...");
    });

    await act(async () => {
      resolveSonySearch({ items: [{ pkey: "brand-sony", name: "Sony" }] });
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sony" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Sony" }));
    expect(routerPushMock).toHaveBeenCalledWith(
      "/item-list?brandId=brand-sony&brandName=Sony",
      { scroll: false },
    );

    // Empty result shows emptyText, and rejected search recovers cleanly
    fireEvent.change(screen.getByTestId("autocomplete-input"), { target: { value: "zzzz" } });
    await waitFor(() => {
      expect(screen.getByTestId("autocomplete-not-found")).toHaveTextContent("No brands found");
    });

    fireEvent.change(screen.getByTestId("autocomplete-input"), { target: { value: "fail" } });
    await waitFor(() => {
      expect(getSearchBrandResultsMock).toHaveBeenCalledWith("fail", 1);
      expect(screen.getByTestId("autocomplete-not-found")).toHaveTextContent("No brands found");
    });

    // Updating currentBrandName syncs input and non-compact uses w-full
    rerender(
      <ItemListBrandFilter
        baseHref="/item-list"
        currentBrandId={null}
        currentBrandName="Apple"
        label="Brand filter"
        placeholder="Search brands"
        hint="Type 3 characters"
        loadingText="Searching..."
        emptyText="No brands found"
        clearLabel="Clear brand"
      />,
    );
    await waitFor(() => {
      expect(screen.getByTestId("autocomplete-input")).toHaveValue("Apple");
    });
    expect(screen.queryByRole("button", { name: "Clear brand" })).not.toBeInTheDocument();
  });
});
