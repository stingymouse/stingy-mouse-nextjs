import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  renderSanitizedHtmlIntoElement,
  SanitizedHtmlContent,
} from "./sanitized-html-content";

describe("SanitizedHtmlContent", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    if ("setHTML" in Element.prototype) {
      delete (Element.prototype as unknown as { setHTML?: unknown }).setHTML;
    }
  });

  it("renders safe formatting HTML and strips scripts, forms, event handlers, styles, and javascript URLs via DOM fallback", () => {
    const html = [
      "<table><tbody><tr><td colspan=\"2\" style=\"color:red\">Spec</td></tr></tbody></table>",
      "<p onclick=\"alert(1)\">Hello <strong>world</strong></p>",
      "<a href=\"https://example.com/deal\" title=\"Deal\">Safe link</a>",
      "<a href=\"javascript:alert(1)\">Bad link</a>",
      "<script>alert('xss')</script>",
      "<form action=\"https://evil.test\"><input name=\"pw\" /></form>",
      "<iframe src=\"https://evil.test\"></iframe>",
    ].join("");

    const { container } = render(
      <SanitizedHtmlContent html={html} className="prose" />,
    );

    expect(container.querySelector("table")).toBeTruthy();
    expect(container.querySelector("td")?.getAttribute("colspan")).toBe("2");
    expect(container.querySelector("td")?.getAttribute("style")).toBeNull();
    expect(container.querySelector("p")?.getAttribute("onclick")).toBeNull();
    expect(container.querySelector("strong")?.textContent).toBe("world");
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelector("input")).toBeNull();
    expect(container.querySelector("iframe")).toBeNull();

    const links = Array.from(container.querySelectorAll("a"));
    expect(links).toHaveLength(2);
    expect(links[0]?.getAttribute("href")).toBe("https://example.com/deal");
    expect(links[0]?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(links[0]?.getAttribute("target")).toBe("_blank");
    expect(links[1]?.getAttribute("href")).toBeNull();
  });

  it("uses native Element.prototype.setHTML when available and hardens anchor hrefs", () => {
    const setHtmlMock = vi.fn(function (this: HTMLElement) {
      const safeLink = document.createElement("a");
      safeLink.setAttribute("href", "https://example.com");
      safeLink.textContent = "OK";
      const badLink = document.createElement("a");
      badLink.setAttribute("href", "javascript:evil()");
      badLink.textContent = "Bad";
      this.replaceChildren(safeLink, badLink);
    });
    (Element.prototype as unknown as { setHTML: typeof setHtmlMock }).setHTML =
      setHtmlMock;

    const host = document.createElement("div");
    renderSanitizedHtmlIntoElement(host, "<a href='https://example.com'>OK</a>");

    expect(setHtmlMock).toHaveBeenCalledTimes(1);
    const links = Array.from(host.querySelectorAll("a"));
    expect(links[0]?.getAttribute("href")).toBe("https://example.com");
    expect(links[0]?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(links[1]?.getAttribute("href")).toBeNull();
  });
});
