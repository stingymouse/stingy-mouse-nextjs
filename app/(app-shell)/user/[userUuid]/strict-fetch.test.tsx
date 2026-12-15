import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { getUserDetailOrThrowMock } = vi.hoisted(() => ({
  getUserDetailOrThrowMock: vi.fn(),
}));

vi.mock("@/lib/stingy-mouse-api", () => ({
  getUserDetailOrThrow: (...args: unknown[]) => getUserDetailOrThrowMock(...args),
}));

vi.mock("@/components/page/user/user-profile-page", () => ({
  UserProfilePage: ({ userId }: { userId: string }) => (
    <div data-testid="profile-stub">profile:{userId}</div>
  ),
}));

import UserPage from "./page";

describe("user page strict fetch", () => {
  it("renders the profile when the strict fetcher resolves a known user", async () => {
    getUserDetailOrThrowMock.mockResolvedValue({ pkey: "u-1" });

    render(await UserPage({ params: Promise.resolve({ userUuid: "u-1" }) }));

    expect(getUserDetailOrThrowMock).toHaveBeenCalledWith("u-1");
    expect(screen.getByTestId("profile-stub")).toHaveTextContent("profile:u-1");
  });

  it("propagates backend failures so the error boundary can retry", async () => {
    getUserDetailOrThrowMock.mockRejectedValue(new Error("backend down"));

    await expect(
      UserPage({ params: Promise.resolve({ userUuid: "u-1" }) }),
    ).rejects.toThrow("backend down");
  });
});