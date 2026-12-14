import { afterEach, describe, expect, it } from "vitest";

import { htmlToPlainText } from "./item-save-page-client.helpers";

describe("htmlToPlainText", () => {
  const originalDomParser = globalThis.DOMParser;

  afterEach(() => {
    globalThis.DOMParser = originalDomParser;
  });

  it("returns empty string for empty input", () => {
    expect(htmlToPlainText("")).toBe("");
  });

  it("preserves paragraph, div, and break formatting while stripping tags and scripts", () => {
    const html =
      "<p>First<br/>Second</p><p>Third &amp; Fourth&nbsp;<span>ok</span></p><div>Row 1</div><div>Row 2</div><script>alert(1)</script><style>body{}</style>";
    expect(htmlToPlainText(html)).toBe("First\nSecond\n\nThird & Fourth okRow 1\nRow 2");
  });

  it("does not double-unescape HTML entities or leave nested script tags", () => {
    expect(htmlToPlainText("&amp;lt;script&amp;gt;alert(1)&amp;lt;/script&amp;gt;")).toBe(
      "&lt;script&gt;alert(1)&lt;/script&gt;",
    );
    const nested = htmlToPlainText("<scr<script>ipt>alert(1)</script>safe");
    expect(nested).not.toContain("<script");
    expect(nested).toContain("safe");
  });

  it("handles non-DOM environments safely without double-unescaping or tag injection", () => {
    globalThis.DOMParser = undefined as unknown as typeof DOMParser;

    expect(htmlToPlainText("<p>Hello&nbsp;&amp;lt;b&amp;gt; &quot;world&quot; &#39;ok&#39;</p>")).toBe(
      "Hello &lt;b&gt; \"world\" 'ok'",
    );
    expect(htmlToPlainText("<scr<script>ipt>alert(1)</script>clean > text")).toBe(
      "alert(1)clean  text",
    );
    expect(htmlToPlainText("safe <unclosed")).toBe("safe");
  });
});
