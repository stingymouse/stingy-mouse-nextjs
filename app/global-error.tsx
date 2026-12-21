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
          background:
            "radial-gradient(circle at 12% 0%, rgba(108, 214, 182, 0.24), transparent 40%), linear-gradient(135deg, #f2fcf8 0%, #dcf7ec 100%)",
          color: "#0b231e",
        }}
      >
        <main
          style={{
            maxWidth: "36rem",
            width: "100%",
            borderRadius: "8px",
            border: "1px solid #c8e4da",
            background: "linear-gradient(180deg, #ffffff 0%, #f5fcf9 100%)",
            padding: "32px",
            boxShadow: "0 12px 32px rgba(8, 62, 53, 0.1)",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "#be2424",
            }}
          >
            Unexpected Error
          </p>
          <h1 style={{ margin: "12px 0 0", fontSize: "28px", lineHeight: 1.25 }}>
            Something went wrong
          </h1>
          <p style={{ margin: "12px 0 24px", fontSize: "15px", lineHeight: 1.6, color: "#42635b" }}>
            We hit an unexpected problem loading this page. Try reloading, or head back to the
            home page.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
            <button
              type="button"
              onClick={handleRetry}
              style={{
                cursor: "pointer",
                borderRadius: "6px",
                border: "none",
                background:
                  "linear-gradient(135deg, #7ee4ca 0%, #56d1bc 54%, #45bfba 100%)",
                color: "#062923",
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
                borderRadius: "6px",
                border: "1px solid #88dac0",
                backgroundColor: "#ffffff",
                color: "#0b5b4d",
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
