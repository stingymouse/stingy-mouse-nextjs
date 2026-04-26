import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  getCommodityConditionEmoji,
  getCommodityConditionPalette,
} from "@/components/page/shared/commodity-condition";

type EntityPricingTooltipCardProps = {
  title: string;
  subtitle: string;
  ratingIconPath: string;
  ratingValue: string;
  ratingCount: number;
  conditionLabel: string;
  priceLabel: string;
  shippingLabel: string;
  incentiveLabel: string;
  totalLabel: string;
  dateLabel: string;
};

export function EntityPricingTooltipCard({
  title,
  subtitle,
  ratingIconPath,
  ratingValue,
  ratingCount,
  conditionLabel,
  priceLabel,
  shippingLabel,
  incentiveLabel,
  totalLabel,
  dateLabel,
}: EntityPricingTooltipCardProps) {
  const conditionEmoji = getCommodityConditionEmoji(conditionLabel);
  const conditionPalette = getCommodityConditionPalette(conditionLabel);

  return (
    <div
      data-component="EntityPricingTooltipCard"
      style={{
        width: 420,
        overflow: "hidden",
        border: "1px solid #cfe3ef",
        borderRadius: 0,
        background: "linear-gradient(180deg,#ffffff 0%,#fbfefe 100%)",
        boxShadow: "0 18px 42px rgba(15,23,42,0.16)",
      }}
    >
      <div
        style={{
          background: "linear-gradient(135deg,#18b6bb 0%,#149ca7 100%)",
          padding: "16px 18px 14px",
          color: "#fff",
        }}
      >
        <div
          style={{
            fontSize: 17,
            fontWeight: 600,
            lineHeight: 1.3,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {title}
        </div>
        <div
          style={{
            marginTop: 9,
            fontSize: 12,
            fontStyle: "italic",
            opacity: 0.92,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {subtitle}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 16,
          padding: 16,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              minHeight: 58,
              padding: "12px 14px",
              border: "1px solid #dcecf0",
              borderRadius: 12,
              background: "#ffffff",
              color: "#61737a",
              fontSize: 14,
              boxShadow: "0 6px 16px rgba(15,23,42,0.04)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered into static tooltip HTML, not a Next.js page */}
            <img src={ratingIconPath} alt="" width={30} height={30} style={{ width: 30, height: 30 }} />
            <span style={{ fontWeight: 600, color: "#29464e" }}>
              {ratingValue} ({ratingCount})
            </span>
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              marginTop: 14,
              border: `1px solid ${conditionPalette.border}`,
              background: conditionPalette.background,
              color: conditionPalette.text,
              padding: "8px 14px",
              fontSize: 15,
              fontWeight: 500,
              borderRadius: 999,
            }}
          >
            <span>{conditionEmoji}</span>
            <span>{conditionLabel}</span>
          </div>
        </div>
        <div
          style={{
            width: 158,
            color: "#7b818d",
            fontSize: 13,
            padding: "12px 14px",
            border: "1px solid #dcecf0",
            borderRadius: 12,
            background: "#ffffff",
            boxShadow: "0 6px 16px rgba(15,23,42,0.04)",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr auto",
              gap: "6px 14px",
            }}
          >
            <span>Price</span>
            <strong style={{ color: "#636873", fontWeight: 500 }}>{priceLabel}</strong>
            <span>Shipping</span>
            <strong style={{ color: "#636873", fontWeight: 500 }}>{shippingLabel}</strong>
            <span>Incentive*</span>
            <strong style={{ color: "#636873", fontWeight: 500 }}>{incentiveLabel}</strong>
          </div>
          <div
            style={{
              marginTop: 10,
              borderTop: "1px solid #cfd8de",
              paddingTop: 8,
              display: "grid",
              gridTemplateColumns: "1fr auto",
              gap: "8px 14px",
            }}
          >
            <span>Total</span>
            <strong style={{ color: "#334155", fontSize: 17 }}>{totalLabel}</strong>
          </div>
          <div
            style={{
              marginTop: 12,
              textAlign: "right",
              fontSize: 12,
              fontStyle: "italic",
              color: "#64748b",
            }}
          >
            {dateLabel}
          </div>
        </div>
      </div>
    </div>
  );
}

export function renderEntityPricingTooltipCard(
  props: EntityPricingTooltipCardProps,
) {
  return renderToStaticMarkup(<EntityPricingTooltipCard {...props} />);
}
