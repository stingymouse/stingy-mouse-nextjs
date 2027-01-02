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
        <style>{`
          :root {
            color-scheme: light dark;
            --ge-bg: #f7faf9;
            --ge-surface: #ffffff;
            --ge-border: #d8e4e3;
            --ge-text: #111e20;
            --ge-muted: #516466;
            --ge-primary: #1f7374;
            --ge-primary-contrast: #ffffff;
            --ge-danger: #b91c1c;
          }
          @media (prefers-color-scheme: dark) {
            :root {
              --ge-bg: #091114;
              --ge-surface: #101b1f;
              --ge-border: #23373d;
              --ge-text: #edf5f5;
              --ge-muted: #b9cfd1;
              --ge-primary: #4daeaf;
              --ge-primary-contrast: #0c2f31;
              --ge-danger: #f87171;
            }
          }
        `}</style>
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
          backgroundColor: "var(--ge-bg)",
          color: "var(--ge-text)",
        }}
      >
        <main
          style={{
            maxWidth: "36rem",
            width: "100%",
            borderRadius: "10px",
            border: "1px solid var(--ge-border)",
            backgroundColor: "var(--ge-surface)",
            padding: "32px",
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.14)",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "var(--ge-danger)",
            }}
          >
            Unexpected Error
          </p>
          <h1 style={{ margin: "12px 0 0", fontSize: "28px", lineHeight: 1.25 }}>
            Something went wrong
          </h1>
          <p style={{ margin: "12px 0 24px", fontSize: "15px", lineHeight: 1.6, color: "var(--ge-muted)" }}>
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
                backgroundColor: "var(--ge-primary)",
                color: "var(--ge-primary-contrast)",
                fontWeight: 600,
                fontSize: "14px",
                padding: "11px 18px",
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
                border: "1px solid var(--ge-border)",
                color: "var(--ge-text)",
                textDecoration: "none",
                fontWeight: 600,
                fontSize: "14px",
                padding: "11px 18px",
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
