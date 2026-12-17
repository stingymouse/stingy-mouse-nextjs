import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { describe, expect, it, vi } from "vitest";

import { NotFoundPathname } from "./not-found-pathname";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
}));

const usePathnameMock = vi.mocked(usePathname);

describe("NotFoundPathname", () => {
  it("renders the requested path that could not be matched", () => {
    usePathnameMock.mockReturnValue("/new-list");

    render(<NotFoundPathname />);

    expect(screen.getByText("/new-list")).toBeInTheDocument();
  });

  it("renders nothing when no pathname is available", () => {
    usePathnameMock.mockReturnValue(null as unknown as string);

    const { container } = render(<NotFoundPathname />);

    expect(container).toBeEmptyDOMElement();
  });
});