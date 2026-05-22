import { describe, expect, it } from "vitest";

import {
  asRecord,
  canCreateEntity,
  canDeleteEntity,
  canEditEntity,
  canModerateEntities,
  entityManagementListPath,
  getCreateEntityLabel,
  getPermissionType,
  getProfileEntityId,
  getRequestTypeForEntityChange,
  isEntityOwner,
  readString,
  resolveEntityOwnerId,
} from "./entity-management";

describe("entity-management", () => {
  it("reads permission types from legacy permission shapes", () => {
    expect(
      getPermissionType({
        Permission: {
          name: "Admin",
        },
      }),
    ).toBe("admin");
    expect(
      getPermissionType({
        Permission: {
          type: "moderator",
        },
      }),
    ).toBe("moderator");
    expect(
      getPermissionType({
        Permission: {
          pkey: "prime user",
        },
      }),
    ).toBe("prime_user");
    expect(getPermissionType({ Permission: { name: "basic" } })).toBe("user");
  });

  it("resolves ownership from direct and nested user ids", () => {
    expect(
      resolveEntityOwnerId({
        userId: "user-1",
      }),
    ).toBe("user-1");
    expect(
      resolveEntityOwnerId({
        User: {
          uuid: "user-2",
        },
      }),
    ).toBe("user-2");
    expect(resolveEntityOwnerId(null)).toBeNull();
  });

  it("allows news creation for signed-in users but restricts other entities to moderators", () => {
    const userProfile = { pkey: "user-1", Permission: { name: "User" } };
    const moderatorProfile = { pkey: "mod-1", Permission: { type: "moderator" } };

    expect(canCreateEntity("news", userProfile)).toBe(true);
    expect(canCreateEntity("brand", userProfile)).toBe(false);
    expect(canCreateEntity("brand", moderatorProfile)).toBe(true);
    expect(canModerateEntities(moderatorProfile)).toBe(true);
  });

  it("gates edit and delete access by moderation or news ownership", () => {
    const ownerProfile = { pkey: "user-1", Permission: { name: "User" } };
    const otherProfile = { pkey: "user-2", Permission: { name: "User" } };
    const moderatorProfile = { pkey: "mod-1", Permission: { type: "moderator" } };
    const newsEntity = { author_id: "user-1" };
    const itemEntity = { user_id: "user-1" };

    expect(isEntityOwner(newsEntity, ownerProfile)).toBe(true);
    expect(canEditEntity("news", ownerProfile, newsEntity)).toBe(true);
    expect(canDeleteEntity("news", ownerProfile, newsEntity)).toBe(true);
    expect(canEditEntity("news", otherProfile, newsEntity)).toBe(false);
    expect(canEditEntity("item", ownerProfile, itemEntity)).toBe(false);
    expect(canDeleteEntity("item", moderatorProfile, itemEntity)).toBe(true);
  });

  it("exposes stable labels, ids, and list paths", () => {
    expect(asRecord({ ok: true })).toEqual({ ok: true });
    expect(asRecord("nope")).toBeNull();
    expect(readString({ id: " item-1 " }, ["pkey", "id"])).toBe("item-1");
    expect(getProfileEntityId({ uuid: "user-1" })).toBe("user-1");
    expect(getCreateEntityLabel("event")).toBe("event");
    expect(getRequestTypeForEntityChange("site")).toBe("site");
    expect(entityManagementListPath.brand).toBe("/brand-list");
  });
});
