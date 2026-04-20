"use client";
import { usePathname } from "next/navigation";
import React from "react";

import {
  getGlobalLoadingStartEventName,
  getGlobalLoadingStopEventName,
  startGlobalLoading,
} from "@/lib/global-loading-events";

type GlobalLoadingContextValue = {
  visible: boolean;
  start: () => void;
  stop: () => void;
};

const GlobalLoadingContext = React.createContext<GlobalLoadingContextValue | null>(null);

function sameDocumentNavigation(nextUrl: URL) {
  if (typeof window === "undefined") {
    return false;
  }

  const current = new URL(window.location.href);
  return (
    current.pathname === nextUrl.pathname &&
    current.search === nextUrl.search &&
    current.hash === nextUrl.hash
  );
}

export function GlobalLoadingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [visible, setVisible] = React.useState(false);
  const pendingCountRef = React.useRef(0);
  const hideTimerRef = React.useRef<number | null>(null);

  const clearHideTimer = React.useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const start = React.useCallback(() => {
    pendingCountRef.current += 1;
    clearHideTimer();
    setVisible(true);
  }, [clearHideTimer]);

  const stop = React.useCallback(() => {
    pendingCountRef.current = Math.max(0, pendingCountRef.current - 1);

    if (pendingCountRef.current === 0) {
      clearHideTimer();
      hideTimerRef.current = window.setTimeout(() => {
        setVisible(false);
      }, 180);
    }
  }, [clearHideTimer]);

  React.useEffect(() => {
    const onStart = () => start();
    const onStop = () => stop();

    window.addEventListener(getGlobalLoadingStartEventName(), onStart);
    window.addEventListener(getGlobalLoadingStopEventName(), onStop);

    return () => {
      window.removeEventListener(getGlobalLoadingStartEventName(), onStart);
      window.removeEventListener(getGlobalLoadingStopEventName(), onStop);
    };
  }, [start, stop]);

  React.useEffect(() => {
    stop();
  }, [pathname, stop]);

  React.useEffect(() => {
    const originalPushState = window.history.pushState.bind(window.history);
    const originalReplaceState = window.history.replaceState.bind(window.history);
    const dispatchLocationChange = () => {
      window.dispatchEvent(new Event("stingymouse:locationchange"));
    };

    window.history.pushState = function pushState(...args) {
      const result = originalPushState(...args);
      dispatchLocationChange();
      return result;
    };

    window.history.replaceState = function replaceState(...args) {
      const result = originalReplaceState(...args);
      dispatchLocationChange();
      return result;
    };

    window.addEventListener("popstate", dispatchLocationChange);

    return () => {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
      window.removeEventListener("popstate", dispatchLocationChange);
    };
  }, []);

  React.useEffect(() => {
    const onLocationChange = () => stop();

    window.addEventListener("stingymouse:locationchange", onLocationChange);
    return () => {
      window.removeEventListener("stingymouse:locationchange", onLocationChange);
    };
  }, [stop]);

  React.useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }

      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("rel") === "external"
      ) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);

        if (nextUrl.origin !== window.location.origin || sameDocumentNavigation(nextUrl)) {
          return;
        }

        startGlobalLoading();
      } catch {
        return;
      }
    };

    document.addEventListener("click", onDocumentClick, true);
    return () => {
      document.removeEventListener("click", onDocumentClick, true);
    };
  }, []);

  React.useEffect(
    () => () => {
      clearHideTimer();
    },
    [clearHideTimer],
  );

  return (
    <GlobalLoadingContext.Provider value={{ visible, start, stop }}>
      {children}
    </GlobalLoadingContext.Provider>
  );
}

export function GlobalLoadingBar() {
  const context = React.useContext(GlobalLoadingContext);
  const [topOffset, setTopOffset] = React.useState(0);

  if (!context) {
    throw new Error("GlobalLoadingBar must be used within GlobalLoadingProvider.");
  }

  React.useEffect(() => {
    const header = document.getElementById("app-global-header");
    if (!header) {
      return;
    }

    const updateOffset = () => {
      setTopOffset(header.getBoundingClientRect().height);
    };

    updateOffset();

    const observer = new ResizeObserver(() => {
      updateOffset();
    });

    observer.observe(header);
    window.addEventListener("resize", updateOffset);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateOffset);
    };
  }, []);

  return (
    <div
      className="app-global-loading-bar"
      aria-hidden={!context.visible}
      style={{
        display: context.visible ? "" : "none",
        top: topOffset > 0 ? `${topOffset}px` : undefined,
      }}
    >
      <div className="app-global-loading-bar-track">
        <div className="app-global-loading-bar-fill" />
      </div>
    </div>
  );
}

export function useGlobalLoading() {
  const context = React.useContext(GlobalLoadingContext);

  if (!context) {
    throw new Error("useGlobalLoading must be used within GlobalLoadingProvider.");
  }

  return context;
}
