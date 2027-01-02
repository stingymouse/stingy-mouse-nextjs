import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getUserDetailOrThrow } from "@/lib/stingy-mouse-api";

const { notFoundMock } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

vi.mock("@/lib/stingy-mouse-api", () => ({
  getUserDetailOrThrow: vi.fn(),
}));

vi.mock("@/components/page/user/user-profile-page", () => ({
  UserProfilePage: ({ userId }: { userId: string }) => (
    <div data-testid="user-profile-page">{userId}</div>
  ),
}));

import UserPage from "./page";

describe("UserPage route", () => {
  beforeEach(() => {
    vi.mocked(getUserDetailOrThrow).mockReset();
    notFoundMock.mockClear();
  });

  it("renders the profile page for a known user with only public fields projected", async () => {
    vi.mocked(getUserDetailOrThrow).mockResolvedValue({
      pkey: "user-1",
      name: "Alice",
      icon: "https://cdn.example.com/alice.png",
      last_signed_in_time: "2026-12-28T10:00:00.000Z",
      email: "private@example.com",
      Permission: { type: "admin" },
    });

    const element = await UserPage({
      params: Promise.resolve({ userUuid: "user-1" }),
    });

    expect(getUserDetailOrThrow).toHaveBeenCalledWith("user-1");
    expect(notFoundMock).not.toHaveBeenCalled();
    expect(React.isValidElement(element)).toBe(true);
    expect((element as React.ReactElement<{ user: Record<string, unknown> }>).props.user).toEqual({
      pkey: "user-1",
      name: "Alice",
      icon: "https://cdn.example.com/alice.png",
      last_signed_in_time: "2026-12-28T10:00:00.000Z",
    });
  });

  it("triggers notFound for an unknown user instead of a ghost profile", async () => {
    vi.mocked(getUserDetailOrThrow).mockResolvedValue(null);

    await expect(
      UserPage({ params: Promise.resolve({ userUuid: "missing-user" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalled();
  });

  it("rejects path-traversal user params before calling the backend", async () => {
    await expect(
      UserPage({ params: Promise.resolve({ userUuid: "../admin" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalled();
    expect(getUserDetailOrThrow).not.toHaveBeenCalled();
  });
});