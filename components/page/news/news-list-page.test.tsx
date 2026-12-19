import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NewsListPage } from "./news-list-page";

vi.mock("./news-list-controls", () => ({ NewsListControls: () => null }));

describe("NewsListPage", () => {
  it("keeps articles visible when their thumbnails are invalid or fail to load", () => {
    const remoteImage = "https://mouse-bucket.s3.us-east-2.amazonaws.com/news-images/article.png";

    render(
      <NewsListPage
        items={[
          {
            id: "remote",
            title: "Article with a remote thumbnail",
            media: [remoteImage],
            bulk_deal: true,
            bulk_quantity: 5,
          },
          { id: "invalid", title: "Article with an invalid thumbnail", media: ["not a URL"] },
        ]}
        page={1}
        sort="created_at"
        totalCount={2}
        includeCrawled={false}
        locale="en"
      />,
    );

    const thumbnail = screen.getByRole("img", { name: "Article with a remote thumbnail" });
    expect(thumbnail).toHaveAttribute("src", remoteImage);
    expect(screen.getByText("No image")).toBeVisible();

    fireEvent.error(thumbnail);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getAllByText("No image")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Open Article with a remote thumbnail" }))
      .toHaveAttribute("href", "/news-detail/remote");
    expect(screen.getByRole("heading", { name: "Article with an invalid thumbnail" })).toBeVisible();
  });
});
