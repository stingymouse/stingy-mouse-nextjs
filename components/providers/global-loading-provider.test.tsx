import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  startGlobalLoading,
  stopGlobalLoading,
} from "@/lib/global-loading-events";
import {
  GlobalLoadingBar,
  GlobalLoadingProvider,
  useGlobalLoading,
} from "./global-loading-provider";

const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn<() => string>(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => usePathnameMock(),
}));

function LoadingProbe() {
  const { visible, start, stop } = useGlobalLoading();
  return (
    <div>
      <span data-testid="visible">{String(visible)}</span>
      <button type="button" onClick={start}>
        Start
      </button>
      <button type="button" onClick={stop}>
        Stop
      </button>
    </div>
  );
}

describe("GlobalLoadingProvider and GlobalLoadingBar", () => {
  const originalPushState = window.history.pushState;
  const originalReplaceState = window.history.replaceState;
  const originalResizeObserver = globalThis.ResizeObserver;

  beforeEach(() => {
    vi.useFakeTimers();
    usePathnameMock.mockReturnValue("/home");
    window.history.replaceState({}, "", "/home?tab=1#top");
  });

  afterEach(() => {
    vi.useRealTimers();
    window.history.pushState = originalPushState;
    window.history.replaceState = originalReplaceState;
    vi.stubGlobal("ResizeObserver", originalResizeObserver);
    vi.restoreAllMocks();
  });

  it("throws when useGlobalLoading or GlobalLoadingBar are used outside GlobalLoadingProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<LoadingProbe />)).toThrow(
      "useGlobalLoading must be used within GlobalLoadingProvider.",
    );
    expect(() => render(<GlobalLoadingBar />)).toThrow(
      "GlobalLoadingBar must be used within GlobalLoadingProvider.",
    );
  });

  it("tracks reference-counted start/stop calls, timer cancellation, custom events, and unmount cleanup", () => {
    const clearTimeoutSpy = vi.spyOn(window, "clearTimeout");

    const { unmount } = render(
      <GlobalLoadingProvider>
        <GlobalLoadingBar />
        <LoadingProbe />
      </GlobalLoadingProvider>,
    );

    const bar = document.querySelector(".app-global-loading-bar") as HTMLDivElement;
    expect(screen.getByTestId("visible")).toHaveTextContent("false");
    expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(bar.style.display).toBe("none");
    expect(bar.style.top).toBe("");

    // Overlapping start calls keep loading visible until all stop
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => {
      startGlobalLoading();
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("true");
    expect(bar).toHaveAttribute("aria-hidden", "false");
    expect(bar.style.display).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("true");

    // Second stop starts the 180ms hide timer
    act(() => {
      stopGlobalLoading();
    });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("true");

    // Restarting before 180ms cancels the pending hide timer
    act(() => {
      startGlobalLoading();
    });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("true");

    // Stop and let timer complete -> hides loading bar
    act(() => {
      stopGlobalLoading();
    });
    act(() => {
      vi.advanceTimersByTime(180);
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("false");
    expect(bar).toHaveAttribute("aria-hidden", "true");

    // Schedule another hide timer and unmount before it fires
    act(() => {
      startGlobalLoading();
      stopGlobalLoading();
    });
    clearTimeoutSpy.mockClear();
    unmount();
    expect(clearTimeoutSpy).toHaveBeenCalled();

    // Events after unmount do not throw
    expect(() => startGlobalLoading()).not.toThrow();
    expect(() => stopGlobalLoading()).not.toThrow();
  });

  it("stops loading on pathname transitions, history pushState/replaceState, and popstate", () => {
    const { rerender, unmount } = render(
      <GlobalLoadingProvider>
        <LoadingProbe />
      </GlobalLoadingProvider>,
    );

    // Pathname change triggers stop
    act(() => {
      startGlobalLoading();
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("true");

    usePathnameMock.mockReturnValue("/item-list");
    rerender(
      <GlobalLoadingProvider>
        <LoadingProbe />
      </GlobalLoadingProvider>,
    );
    act(() => {
      vi.advanceTimersByTime(180);
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("false");

    // history.pushState triggers locationchange -> stop
    act(() => {
      startGlobalLoading();
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("true");
    act(() => {
      window.history.pushState({}, "", "/news-list");
      vi.advanceTimersByTime(180);
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("false");

    // history.replaceState triggers locationchange -> stop
    act(() => {
      startGlobalLoading();
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("true");
    act(() => {
      window.history.replaceState({}, "", "/site-list");
      vi.advanceTimersByTime(180);
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("false");

    // popstate triggers locationchange -> stop
    act(() => {
      startGlobalLoading();
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("true");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
      vi.advanceTimersByTime(180);
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("false");

    const patchedPushState = window.history.pushState;
    unmount();
    expect(window.history.pushState).not.toBe(patchedPushState);
  });

  it("starts loading only on eligible same-origin anchor clicks and ignores excluded clicks", () => {
    const preventNavigation = (event: React.MouseEvent) => {
      event.preventDefault();
    };

    render(
      <GlobalLoadingProvider>
        <LoadingProbe />
        <button type="button">Plain Button</button>
        <a href="/target-destination" onClick={preventNavigation}>
          <span>Internal Link</span>
        </a>
        <a href="/home?tab=1#top" onClick={preventNavigation}>
          Same Document Link
        </a>
        <a href="https://external.example.com/deals" onClick={preventNavigation}>
          External Origin Link
        </a>
        <a href="/blank-target" target="_blank" rel="noreferrer" onClick={preventNavigation}>
          Blank Target Link
        </a>
        <a href="/file.csv" download onClick={preventNavigation}>
          Download Link
        </a>
        <a href="/rel-external" rel="external" onClick={preventNavigation}>
          Rel External Link
        </a>
        <a href="/bad-url" data-testid="bad-url-link" onClick={preventNavigation}>
          Bad Url Link
        </a>
      </GlobalLoadingProvider>,
    );

    const badLink = screen.getByTestId("bad-url-link");
    Object.defineProperty(badLink, "href", {
      configurable: true,
      value: "http://[::1",
    });

    // Non-Element target (document click directly)
    act(() => {
      document.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(screen.getByTestId("visible")).toHaveTextContent("false");

    // Non-anchor element click
    fireEvent.click(screen.getByRole("button", { name: "Plain Button" }));
    expect(screen.getByTestId("visible")).toHaveTextContent("false");

    // Modified / non-primary button clicks on internal link
    const internalText = screen.getByText("Internal Link");
    fireEvent.click(internalText, { button: 1 });
    fireEvent.click(internalText, { metaKey: true });
    fireEvent.click(internalText, { ctrlKey: true });
    fireEvent.click(internalText, { shiftKey: true });
    fireEvent.click(internalText, { altKey: true });
    expect(screen.getByTestId("visible")).toHaveTextContent("false");

    // Pre-cancelled event (defaultPrevented before document capture listener)
    const prePrevent = (event: Event) => event.preventDefault();
    window.addEventListener("click", prePrevent, true);
    fireEvent.click(internalText);
    window.removeEventListener("click", prePrevent, true);
    expect(screen.getByTestId("visible")).toHaveTextContent("false");

    // Excluded anchors: same document, cross-origin, _blank, download, rel=external, invalid URL
    fireEvent.click(screen.getByText("Same Document Link"));
    fireEvent.click(screen.getByText("External Origin Link"));
    fireEvent.click(screen.getByText("Blank Target Link"));
    fireEvent.click(screen.getByText("Download Link"));
    fireEvent.click(screen.getByText("Rel External Link"));
    fireEvent.click(badLink);
    expect(screen.getByTestId("visible")).toHaveTextContent("false");

    // Eligible internal link click (from nested child span) starts loading
    fireEvent.click(internalText);
    expect(screen.getByTestId("visible")).toHaveTextContent("true");
  });

  it("positions GlobalLoadingBar below #app-global-header and updates on resize", () => {
    let resizeCallback: ResizeObserverCallback | null = null;
    const observeMock = vi.fn();
    const disconnectMock = vi.fn();

    class SpyResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback;
      }
      observe = observeMock;
      unobserve = vi.fn();
      disconnect = disconnectMock;
    }

    vi.stubGlobal("ResizeObserver", SpyResizeObserver);

    let headerHeight = 64;
    const { unmount } = render(
      <div>
        <header id="app-global-header" />
        <GlobalLoadingProvider>
          <GlobalLoadingBar />
        </GlobalLoadingProvider>
      </div>,
    );

    const header = document.getElementById("app-global-header") as HTMLElement;
    vi.spyOn(header, "getBoundingClientRect").mockImplementation(
      () =>
        ({
          height: headerHeight,
          width: 1200,
          top: 0,
          left: 0,
          right: 1200,
          bottom: headerHeight,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect,
    );

    // Trigger ResizeObserver update
    headerHeight = 72;
    act(() => {
      resizeCallback?.([], {} as ResizeObserver);
    });

    const bar = document.querySelector(".app-global-loading-bar") as HTMLDivElement;
    expect(observeMock).toHaveBeenCalledWith(header);
    expect(bar.style.top).toBe("72px");

    // Trigger window resize event
    headerHeight = 88;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(bar.style.top).toBe("88px");

    unmount();
    expect(disconnectMock).toHaveBeenCalledTimes(1);
  });
});
