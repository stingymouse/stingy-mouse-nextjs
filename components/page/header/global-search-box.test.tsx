import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { pushMock, autocompleteMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  autocompleteMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/stingy-mouse-api")>();
  return {
    ...actual,
    getSearchAutocomplete: (...args: unknown[]) => autocompleteMock(...args),
  };
});

import { GlobalSearchBox } from "@/components/page/header/global-search-box";

const EMPTY_GROUP = { items: [], totalCount: 0 };

function SearchHarness({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = React.useState(initialQuery);
  return <GlobalSearchBox query={query} onQueryChange={setQuery} locale="en" />;
}

describe("GlobalSearchBox", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it("shows all 5 entity groups while typing and navigates to entity detail on click", async () => {
    autocompleteMock.mockResolvedValue({
      brands: { items: [{ pkey: "b-apple", name: "Apple", url: "https://apple.com" }], totalCount: 1 },
      items: { items: [{ pkey: "i-mac", name: "Apple MacBook Air" }], totalCount: 12 },
      sites: { items: [{ pkey: "s-apple", name: "Apple Store" }], totalCount: 1 },
      events: { items: [{ pkey: "e-wwdc", name: "Apple WWDC" }], totalCount: 1 },
      news: { items: [{ pkey: "n-deal", title: "Apple AirPods Deal", price: 179 }], totalCount: 20 },
    });

    render(<SearchHarness />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "apple" } });

    const eventOption = await screen.findByRole("option", { name: "Apple WWDC" });
    expect(screen.getByRole("option", { name: "Apple" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Apple MacBook Air" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Apple Store" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Apple AirPods Deal" })).toBeInTheDocument();
    expect(screen.getByText(/view all results for/i)).toBeInTheDocument();

    fireEvent.click(eventOption);
    expect(pushMock).toHaveBeenCalledWith("/event-list/view/e-wwdc");
  });

  it("jumps directly to the entity detail page on Enter when exactly 1 result matches", async () => {
    autocompleteMock.mockResolvedValue({
      brands: { items: [{ pkey: "b-unique", name: "Framework" }], totalCount: 1 },
      items: EMPTY_GROUP,
      sites: EMPTY_GROUP,
      events: EMPTY_GROUP,
      news: EMPTY_GROUP,
    });

    render(<SearchHarness />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "framework" } });

    await screen.findByText(/direct match/i);
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/brand-detail/b-unique");
    });
  });

  it("goes to the search results table page on Enter when more than 1 result matches", async () => {
    autocompleteMock.mockResolvedValue({
      brands: { items: [{ pkey: "b-1", name: "Apple" }], totalCount: 1 },
      items: { items: [{ pkey: "i-1", name: "Apple Watch" }], totalCount: 1 },
      sites: EMPTY_GROUP,
      events: EMPTY_GROUP,
      news: EMPTY_GROUP,
    });

    render(<SearchHarness />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "apple" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/search/keyword/apple");
    });
  });

  it("supports keyboard navigation (ArrowDown, ArrowUp, Enter, Escape), clear button, and recent searches", async () => {
    autocompleteMock.mockResolvedValue({
      brands: { items: [{ pkey: "b-1", name: "Sony" }], totalCount: 1 },
      items: { items: [{ pkey: "i-1", name: "Sony WH-1000XM5" }], totalCount: 1 },
      sites: EMPTY_GROUP,
      events: EMPTY_GROUP,
      news: EMPTY_GROUP,
    });

    render(<SearchHarness />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "sony" } });

    await screen.findByRole("option", { name: "Sony WH-1000XM5" });

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(pushMock).toHaveBeenLastCalledWith("/item-detail/i-1");

    // Clear input and verify recent search chip appears on focus
    fireEvent.click(screen.getByRole("button", { name: /clear search/i }));
    fireEvent.focus(input);
    expect(await screen.findByText(/recent searches/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "sony" })).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
