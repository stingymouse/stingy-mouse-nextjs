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

  it("renders the profile page for a known user", async () => {
    vi.mocked(getUserDetailOrThrow).mockResolvedValue({ pkey: "user-1", name: "Alice" });

    const element = await UserPage({
      params: Promise.resolve({ userUuid: "user-1" }),
    });

    expect(getUserDetailOrThrow).toHaveBeenCalledWith("user-1");
    expect(notFoundMock).not.toHaveBeenCalled();
    expect(React.isValidElement(element)).toBe(true);
  });

  it("triggers notFound for an unknown user instead of a ghost profile", async () => {
    vi.mocked(getUserDetailOrThrow).mockResolvedValue(null);

    await expect(
      UserPage({ params: Promise.resolve({ userUuid: "missing-user" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalled();
  });
});