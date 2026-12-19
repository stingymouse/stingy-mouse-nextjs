import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OccupationTags, useUserTypeNames } from "./occupation-tags";

const fetchBackendWithAuthMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) =>
    fetchBackendWithAuthMock(...args),
  unwrapBackendData: (response: unknown) =>
    (response as { data?: unknown } | null)?.data ?? null,
}));

const NAMES: Record<string, string> = {
  "mil-uuid": "Military",
  "edu-uuid": "Educational",
};

describe("OccupationTags", () => {
  it("renders neutral chips naming each resolvable condition", () => {
    render(
      <OccupationTags
        conditions={["mil-uuid", "edu-uuid", "unknown-uuid", "", 42]}
        viewerType={null}
        names={NAMES}
        locale="en"
      />,
    );

    expect(screen.getByText("Military")).toBeVisible();
    expect(screen.getByText("Educational")).toBeVisible();
    expect(screen.queryByText("unknown-uuid")).not.toBeInTheDocument();
  });

  it("highlights the eligible variant for matching viewers", () => {
    render(
      <OccupationTags
        conditions={["mil-uuid"]}
        viewerType="mil-uuid"
        names={NAMES}
        locale="en"
      />,
    );

    expect(screen.getByText("Eligible — Military")).toBeVisible();
  });

  it("renders nothing without conditions or resolvable names", () => {
    const empty = render(
      <OccupationTags
        conditions={[]}
        viewerType={null}
        names={NAMES}
        locale="en"
      />,
    );
    expect(empty.container).toBeEmptyDOMElement();

    render(
      <OccupationTags
        conditions={["unknown-uuid"]}
        viewerType={null}
        names={NAMES}
        locale="en"
      />,
    );
    expect(screen.queryByText("Military")).not.toBeInTheDocument();
  });
});

describe("useUserTypeNames", () => {
  beforeEach(() => {
    fetchBackendWithAuthMock.mockReset();
  });

  it("fetches and resolves user-type names when enabled", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        { pkey: "mil-uuid", name: "Military" },
        { pkey: 123, name: "Bad" },
      ],
    });

    function Probe() {
      const names = useUserTypeNames(true);
      const value: string | undefined = names["mil-uuid"];
      return <div>{value ?? "loading"}</div>;
    }

    render(<Probe />);

    expect(await screen.findByText("Military")).toBeVisible();
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/user-type/");
  });

  it("skips the fetch when disabled", () => {
    function Probe() {
      const names = useUserTypeNames(false);
      return <div>{Object.keys(names).length}</div>;
    }

    render(<Probe />);

    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
  });

  it("stays empty when the lookup fails", async () => {
    fetchBackendWithAuthMock.mockRejectedValue(new Error("offline"));

    function Probe() {
      const names = useUserTypeNames(true);
      const value: string | undefined = names["mil-uuid"];
      return <div>{value ?? "none"}</div>;
    }

    render(<Probe />);

    expect(await screen.findByText("none")).toBeVisible();
  });
});