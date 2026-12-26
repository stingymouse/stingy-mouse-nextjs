import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { Form } from "antd";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/page/shared/mouse-rating-input", () => ({
  MouseRatingInput: () => <div>rating-input</div>,
}));

import { NewsBasicsSection } from "./news-save-sections";

function renderSection(isEditing = false, initialLink = "") {
  function Wrapper() {
    const [form] = Form.useForm();
    return (
      <Form form={form} initialValues={{ link: initialLink, enable_scraping: false }}>
        <NewsBasicsSection
          isEditing={isEditing}
          sectionTitle="Deal Basics"
          titleLabel="Title"
          titlePlaceholder="Title"
          titleRequired="Required"
          ratingLabel="Rating"
          ratingRequired="Required"
          linkLabel="Deal Link"
          linkPlaceholder="https://..."
          linkRequired="Required"
          linkInvalid="Invalid URL"
          priceLabel="Price"
          priceRequired="Required"
          shippingLabel="Shipping"
          shippingRequired="Required"
          formalPriceLabel="Formal Price"
          formalShippingLabel="Formal Shipping"
          bulkDealLabel="Bulk Deal"
          bulkQuantityLabel="Quantity"
          bulkQuantityRequired="Required"
          currentRating={3}
          onRatingChange={() => {}}
        />
      </Form>
    );
  }

  return render(<Wrapper />);
}

describe("NewsBasicsSection scraping checkbox", () => {
  it("defaults unchecked, disables for unsupported URLs, and enables for Amazon URLs", () => {
    renderSection(false, "");

    const checkbox = screen.getByRole("checkbox", {
      name: /add this url to the item's price scraping list/i,
    });
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBeDisabled();

    const linkInput = screen.getByPlaceholderText("https://...");

    fireEvent.change(linkInput, {
      target: { value: "https://www.bestbuy.com/site/sample" },
    });
    expect(checkbox).toBeDisabled();

    fireEvent.change(linkInput, {
      target: { value: "https://www.amazon.com/dp/B0C1234567" },
    });
    expect(checkbox).not.toBeDisabled();

    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
  });

  it("hides the scraping checkbox in edit mode", () => {
    renderSection(true, "https://www.amazon.com/dp/B0C1234567");

    expect(
      screen.queryByRole("checkbox", {
        name: /add this url to the item's price scraping list/i,
      }),
    ).not.toBeInTheDocument();
  });
});
