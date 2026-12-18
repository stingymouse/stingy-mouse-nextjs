"use client";

import { buildEntityDiscussionPanel } from "@/components/page/shared/entity-discussion-panel-factory";

export const BrandDiscussionPanel = buildEntityDiscussionPanel({
  label: "brand",
  countEventName: "brand-discussion-count",
});