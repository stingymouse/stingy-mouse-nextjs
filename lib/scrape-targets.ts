export type SupportedScrapeSite = {
  key: string;
  siteName: string;
  domains: string[];
};

export const DEFAULT_SUPPORTED_SCRAPE_SITES: SupportedScrapeSite[] = [
  {
    key: "amazon",
    siteName: "Amazon",
    domains: ["amazon.com", "amzn.to", "a.co"],
  },
];

export type ItemScrapeTargetRecord = {
  pkey: string;
  item_id: string;
  site_id: string;
  url: string;
  enabled: boolean;
  source: string;
  created_by: string | null;
  first_scraped_at: string | null;
  last_scraped_at: string | null;
  last_status: string | null;
  last_error_message: string | null;
  last_price: number | string | null;
  last_shipping: number | string | null;
  last_news_id: string | null;
  created_at: string;
  updated_at: string;
  Site?: {
    pkey: string;
    name: string;
    image?: string | null;
  } | null;
  News?: {
    pkey: string;
    title: string;
    price?: number | string | null;
    shipping?: number | string | null;
    created_at?: string | null;
  } | null;
  User?: {
    pkey: string;
    name?: string | null;
  } | null;
};

export type ItemScrapeTargetsPayload = {
  item_id: string;
  supported_sites: SupportedScrapeSite[];
  summary: {
    total: number;
    enabled: number;
    disabled: number;
    first_scraped_at: string | null;
    last_scraped_at: string | null;
  };
  targets: ItemScrapeTargetRecord[];
};

export type ScrapeOverviewSort =
  | "recent_added"
  | "most_targets"
  | "recent_scraped"
  | "most_errors"
  | "name_asc";

export type ScrapeOverviewStatusFilter =
  | "all"
  | "enabled"
  | "disabled"
  | "failing"
  | "never_scraped"
  | "success";

export type ScrapeTargetOverviewItem = {
  item_id: string;
  item: {
    pkey: string;
    name: string;
    image: string | null;
    disable_scraping: boolean;
    brand_name: string | null;
  };
  target_count: number;
  enabled_count: number;
  disabled_count: number;
  error_count: number;
  latest_added_at: string | null;
  last_scraped_at: string | null;
  targets: ItemScrapeTargetRecord[];
};

export type ScrapeTargetOverviewPayload = {
  supported_sites: SupportedScrapeSite[];
  summary: {
    total_items: number;
    total_targets: number;
    enabled_targets: number;
    disabled_targets: number;
    failing_targets: number;
  };
  items: ScrapeTargetOverviewItem[];
};

export function matchSupportedScrapeSite(
  rawUrl: string | null | undefined,
  supportedSites: readonly SupportedScrapeSite[] = DEFAULT_SUPPORTED_SCRAPE_SITES,
): SupportedScrapeSite | null {
  const trimmed = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!trimmed) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  for (const site of supportedSites) {
    if (
      site.domains.some(
        (domain) => host === domain || host.endsWith(`.${domain}`),
      )
    ) {
      return site;
    }
  }

  return null;
}

export function formatAvailableScrapeSites(
  supportedSites: readonly SupportedScrapeSite[] = DEFAULT_SUPPORTED_SCRAPE_SITES,
): string {
  return supportedSites
    .map((site) => `${site.siteName} (${site.domains[0]})`)
    .join(", ");
}
