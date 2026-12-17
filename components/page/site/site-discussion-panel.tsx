"use client";

import { buildEntityDiscussionPanel } from "@/components/page/shared/entity-discussion-panel-factory";

export const SiteDiscussionPanel = buildEntityDiscussionPanel({
  label: "site",
  countEventName: "site-discussion-count",
});