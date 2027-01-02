import * as React from "react";

import { effectivePrice } from "@/components/page/shared/watchlist-format";
import { useAuth } from "@/components/providers/auth-provider";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

type WatchlistRow = { pkey: string };

export type WatchDealRow = {
  pkey: string;
  title: string;
  price: number | null;
  shipping: number | null;
  incentive_amount: number | null;
  created_at: string | null;
  bulk_deal?: boolean | null;
  bulk_quantity?: number | null;
  site_id?: string | null;
  Site?: { pkey?: string | null; name?: string | null } | null;
};

export function readWatchRecordString(
  record: EntityRecord,
  key: string,
): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function readWatchRecordNumber(
  record: EntityRecord,
  key: string,
): number | null {
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function toWatchDealRow(record: EntityRecord): WatchDealRow | null {
  const pkey = readWatchRecordString(record, "pkey");
  const title = readWatchRecordString(record, "title");
  if (!pkey || !title) {
    return null;
  }
  const siteRecord =
    record.Site && typeof record.Site === "object"
      ? (record.Site as EntityRecord)
      : null;

  return {
    pkey,
    title,
    price: readWatchRecordNumber(record, "price"),
    shipping: readWatchRecordNumber(record, "shipping"),
    incentive_amount: readWatchRecordNumber(record, "incentive_amount"),
    created_at: readWatchRecordString(record, "created_at"),
    bulk_deal:
      typeof record.bulk_deal === "boolean" ? record.bulk_deal : null,
    bulk_quantity: readWatchRecordNumber(record, "bulk_quantity"),
    site_id: readWatchRecordString(record, "site_id"),
    Site: siteRecord
      ? {
          pkey: readWatchRecordString(siteRecord, "pkey"),
          name: readWatchRecordString(siteRecord, "name"),
        }
      : null,
  };
}

export function paginateSlice<T>(
  rows: readonly T[] | null,
  page: number,
  pageSize: number,
): { safePage: number; paginated: T[] | null } {
  const totalPages = Math.max(1, Math.ceil((rows?.length ?? 0) / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const paginated =
    rows === null
      ? null
      : rows.slice((safePage - 1) * pageSize, safePage * pageSize);
  return { safePage, paginated };
}

export function mergeAlertAndWatchedRows<
  TAlertRow extends { pkey: string },
  TRow extends { pkey: string },
>({
  alertRows,
  watchedEntities,
  alertEntityIdKey,
  getAlertEntityId,
  normalizeAlertRow,
  attachImage,
  buildSyntheticRow,
}: {
  alertRows: TAlertRow[];
  watchedEntities: EntityRecord[];
  alertEntityIdKey: string;
  getAlertEntityId: (row: TAlertRow) => string | null;
  normalizeAlertRow: (row: TAlertRow) => TRow;
  attachImage: (row: TRow, image: string) => void;
  buildSyntheticRow: (
    entityId: string,
    entityName: string,
    image: string | null,
  ) => TRow;
}): TRow[] {
  const merged: TRow[] = [];
  const byEntityId = new Map<string, TRow>();

  for (const row of alertRows) {
    const normalized = normalizeAlertRow(row);
    merged.push(normalized);
    const entityId = getAlertEntityId(row);
    if (entityId) {
      byEntityId.set(entityId, normalized);
    }
  }

  for (const entity of watchedEntities) {
    if (alertEntityIdKey in entity) {
      continue;
    }
    const entityId = readWatchRecordString(entity, "pkey");
    const entityName = readWatchRecordString(entity, "name");
    if (!entityId || !entityName) {
      continue;
    }
    const rawImage = entity.image;
    const image =
      typeof rawImage === "string" && rawImage.trim()
        ? rawImage.trim()
        : Array.isArray(rawImage) &&
            typeof rawImage[0] === "string" &&
            rawImage[0].trim()
          ? rawImage[0].trim()
          : null;
    const existing = byEntityId.get(entityId);
    if (existing) {
      if (image) {
        attachImage(existing, image);
      }
      continue;
    }
    const synthetic = buildSyntheticRow(entityId, entityName, image);
    merged.push(synthetic);
    byEntityId.set(entityId, synthetic);
  }

  return merged;
}

export function computeDealPriceRange(
  news: readonly WatchDealRow[] | null,
): { min: number; max: number } | null {
  if (!news || news.length === 0) {
    return null;
  }
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const entry of news) {
    const val = Number(effectivePrice(entry).toFixed(2));
    if (val < minVal) minVal = val;
    if (val > maxVal) maxVal = val;
  }
  return Number.isFinite(minVal) && Number.isFinite(maxVal)
    ? { min: minVal, max: maxVal }
    : null;
}

/**
 * Shared rows/selection state for the watchlist pages (items, sites, brands):
 * loads the user's rows, tracks load errors, and keeps the current selection
 * when it still exists (otherwise the first valid row wins).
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
    const timeoutId = window.setTimeout(() => {
      if (!auth.profile) {
        setRows(null);
        setLoadError(false);
        return;
      }

      void fetchBackendWithAuth<{ data?: TRow[] | TRow | null }>(endpoint, {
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

const WATCH_ENTITIES_BODY = JSON.stringify({
  offset: 0,
  num: 100,
  orderField: "updated_at",
  orderBy: "desc",
});

/**
 * Loads notification rules alongside raw bookmarked entities so both
 * alert-configured and bookmark-only items/sites appear together.
 */
export function useMergedWatchlistRows<
  TAlertRow extends WatchlistRow,
  TRow extends WatchlistRow,
>(
  alertsEndpoint: string,
  watchedEndpoint: string,
  mergeRows: (alertRows: TAlertRow[], watchedEntities: EntityRecord[]) => TRow[],
  selectInitialPkey: (rows: TRow[]) => string | null,
) {
  const auth = useAuth();
  const [rows, setRows] = React.useState<TRow[] | null>(null);
  const [loadError, setLoadError] = React.useState(false);
  const [selectedPkey, setSelectedPkey] = React.useState<string | null>(null);
  const [reloadVersion, setReloadVersion] = React.useState(0);

  const reload = React.useCallback(() => {
    setReloadVersion((version) => version + 1);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      if (!auth.profile) {
        setRows(null);
        setLoadError(false);
        return;
      }

      void Promise.allSettled([
        fetchBackendWithAuth<{ data?: TAlertRow[] | TAlertRow | null }>(
          alertsEndpoint,
          {
            method: "POST",
            body: JSON.stringify({}),
          },
        ),
        fetchBackendWithAuth<{ data?: EntityRecord[] | null }>(
          watchedEndpoint,
          {
            method: "POST",
            body: WATCH_ENTITIES_BODY,
          },
        ),
      ]).then(([alertsRes, watchedRes]) => {
        if (cancelled) {
          return;
        }
        if (
          alertsRes.status === "rejected" &&
          watchedRes.status === "rejected"
        ) {
          console.error(alertsRes.reason);
          setRows([]);
          setLoadError(true);
          return;
        }

        const rawAlerts =
          alertsRes.status === "fulfilled"
            ? unwrapBackendData<TAlertRow[] | TAlertRow | null>(alertsRes.value)
            : [];
        const alertList = Array.isArray(rawAlerts)
          ? rawAlerts
          : rawAlerts
            ? [rawAlerts]
            : [];

        const rawWatched =
          watchedRes.status === "fulfilled"
            ? unwrapBackendData<EntityRecord[] | null>(watchedRes.value)
            : [];
        const watchedList = Array.isArray(rawWatched) ? rawWatched : [];

        const merged = mergeRows(alertList, watchedList);
        setRows(merged);
        setLoadError(false);
        setSelectedPkey((current) =>
          current && merged.some((row) => row.pkey === current)
            ? current
            : (selectInitialPkey(merged) ?? null),
        );
      });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [
    auth.profile,
    alertsEndpoint,
    watchedEndpoint,
    mergeRows,
    selectInitialPkey,
    reloadVersion,
  ]);

  return { rows, loadError, selectedPkey, setSelectedPkey, reload };
}

type NewsRowBase = { pkey: string };

/**
 * Loads the news rows for the selected entity (item, site, or brand) with the
 * same deferred/cancelled effect shape as useWatchlistRows. `load` must be a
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
      void load(id)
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