"use client";

import { useEffect } from "react";

type GlobalErrorProps = {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
};

export default function GlobalError({ error, retry, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("Global error boundary caught:", error);
  }, [error]);

  const handleRetry = () => {
    if (typeof retry === "function") {
      retry();
      return;
    }

    if (typeof reset === "function") {
      reset();
    }
  };

  return (
    <html lang="en">
      <head>
        <title>Something went wrong | StingyMouse</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "24px",
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          backgroundColor: "#f8fafc",
          color: "#0f172a",
        }}
      >
        <main
          style={{
            maxWidth: "36rem",
            width: "100%",
            borderRadius: "16px",
            border: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
            padding: "32px",
            boxShadow: "0 10px 30px rgba(15, 23, 42, 0.08)",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "#dc2626",
            }}
          >
            Unexpected Error
          </p>
          <h1 style={{ margin: "12px 0 0", fontSize: "28px", lineHeight: 1.25 }}>
            Something went wrong
          </h1>
          <p style={{ margin: "12px 0 24px", fontSize: "15px", lineHeight: 1.6, color: "#475569" }}>
            We hit an unexpected problem loading this page. Try reloading, or head back to the
            home page.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
            <button
              type="button"
              onClick={handleRetry}
              style={{
                cursor: "pointer",
                borderRadius: "10px",
                border: "none",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: "14px",
                padding: "10px 18px",
              }}
            >
              Try again
            </button>
            <a
              href="/home"
              style={{
                display: "inline-flex",
                alignItems: "center",
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
                color: "#0f172a",
                textDecoration: "none",
                fontWeight: 600,
                fontSize: "14px",
                padding: "10px 18px",
              }}
            >
              Back to Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
