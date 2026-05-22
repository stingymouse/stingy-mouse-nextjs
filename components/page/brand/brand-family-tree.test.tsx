import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { pushMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}));

vi.mock("antd", () => ({
  Input: {
    Search: ({
      value,
      onChange,
      placeholder,
    }: {
      value?: string;
      onChange?: (event: { target: { value: string } }) => void;
      placeholder?: string;
    }) => (
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange?.({ target: { value: event.target.value } })}
      />
    ),
  },
  Tree: ({
    treeData = [],
    onSelect,
  }: {
    treeData?: Array<{
      key: string;
      title: React.ReactNode;
      familyId?: string;
      children?: unknown[];
    }>;
    onSelect?: (
      selectedKeys: React.Key[],
      info: { node: { key: string; familyId?: string; children?: unknown[] } },
    ) => void;
  }) => {
    const renderNodes = (
      nodes: Array<{
        key: string;
        title: React.ReactNode;
        familyId?: string;
        children?: unknown[];
      }>,
    ): React.ReactNode =>
      nodes.map((node) => (
        <div key={node.key}>
          <div>{node.title}</div>
          <button
            type="button"
            onClick={() => onSelect?.([node.key], { node })}
          >
            select-{node.familyId}
          </button>
          {Array.isArray(node.children) ? renderNodes(node.children as typeof nodes) : null}
        </div>
      ));

    return <div>{renderNodes(treeData)}</div>;
  },
}));

import { BrandFamilyTree } from "./brand-family-tree";

describe("BrandFamilyTree", () => {
  it("navigates to the root when the selected family is clicked again", () => {
    pushMock.mockReset();

    render(
      <BrandFamilyTree
        entityId="brand-1"
        selectedFamilyId="family-1"
        families={[
          {
            id: "family-1",
            title: "MacBook",
            children: [{ id: "family-2", title: "MacBook Air" }],
          },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole("link", { name: "MacBook" }));

    expect(pushMock).toHaveBeenCalledWith("/brand-detail/brand-1", { scroll: false });
  });

  it("navigates to nested families from click, keyboard, and tree selection", () => {
    pushMock.mockReset();

    render(
      <BrandFamilyTree
        entityId="brand-1"
        selectedFamilyId="family-1"
        families={[
          {
            id: "family-1",
            title: "MacBook",
            children: [{ id: "family-2", title: "MacBook Air" }],
          },
        ]}
      />,
    );

    fireEvent.keyDown(screen.getByRole("link", { name: "MacBook Air" }), { key: "Enter" });
    fireEvent.click(screen.getByText("select-family-2"));

    expect(pushMock).toHaveBeenNthCalledWith(
      1,
      "/brand-detail/brand-1/family/family-2",
      { scroll: false },
    );
    expect(pushMock).toHaveBeenNthCalledWith(
      2,
      "/brand-detail/brand-1/family/family-2",
      { scroll: false },
    );
  });
});
