"use client";

import { buildEntityDiscussionPanel } from "@/components/page/shared/entity-discussion-panel-factory";

export const ItemDiscussionPanel = buildEntityDiscussionPanel({
  label: "item",
  countEventName: "item-discussion-count",
});