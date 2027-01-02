import * as React from "react";

import { useAuth } from "@/components/providers/auth-provider";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";

type WatchlistRow = { pkey: string };

/**
 * Shared rows/selection state for the watchlist pages (items and sites):
 * loads the user's notification rows, tracks load errors, and keeps the
 * current selection when it still exists (otherwise the first row with a
 * watched entity wins).
 */
export function useWatchlistRows<TRow extends WatchlistRow>(
  endpoint: string,
  selectInitialPkey: (rows: TRow[]) => string | null,
  requestBody?: Record<string, unknown>,
) {
  const auth = useAuth();
  const [rows, setRows] = React.useState<TRow[] | null>(null);
  const [loadError, setLoadError] = React.useState(false);
  const [selectedPkey, setSelectedPkey] = React.useState<string | null>(null);
  const [reloadVersion, setReloadVersion] = React.useState(0);
  const serializedBody = React.useMemo(
    () => JSON.stringify(requestBody ?? {}),
    [requestBody],
  );

  const reload = React.useCallback(() => {
    setReloadVersion((version) => version + 1);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    // Defer through a timeout so no state update runs synchronously in the
    // effect body (repo-wide pattern; also clears stale rows promptly on
    // sign-out instead of leaking the previous session's list).
    const timeoutId = window.setTimeout(() => {
      if (!auth.profile) {
        setRows(null);
        setLoadError(false);
        return;
      }

      fetchBackendWithAuth<{ data?: TRow[] | TRow | null }>(endpoint, {
        method: "POST",
        body: serializedBody,
      })
        .then((response) => {
          if (cancelled) {
            return;
          }
          const data = unwrapBackendData<TRow[] | TRow | null>(response);
          const list = Array.isArray(data) ? data : data ? [data] : [];
          setRows(list);
          setLoadError(false);
          setSelectedPkey((current) =>
            current && list.some((row) => row.pkey === current)
              ? current
              : (selectInitialPkey(list) ?? null),
          );
        })
        .catch((error) => {
          if (cancelled) {
            return;
          }
          console.error(error);
          setRows([]);
          setLoadError(true);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [auth.profile, endpoint, selectInitialPkey, serializedBody, reloadVersion]);

  return { rows, loadError, selectedPkey, setSelectedPkey, reload };
}

type NewsRowBase = { pkey: string };

/**
 * Loads the news rows for the selected entity (item or site) with the same
 * deferred/cancelled effect shape as useWatchlistRows. `load` must be a
 * stable (module-level) function so the effect does not refire.
 */
export function useRecentNewsRows<TRow extends NewsRowBase>(
  id: string | null,
  load: (id: string) => Promise<TRow[]>,
) {
  const [news, setNews] = React.useState<TRow[] | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      if (!id) {
        setNews(null);
        return;
      }
      setNews(null);
      load(id)
        .then((rows) => {
          if (cancelled) {
            return;
          }
          setNews(rows);
        })
        .catch((error) => {
          if (cancelled) {
            return;
          }
          console.error(error);
          setNews([]);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [id, load]);

  return news;
}