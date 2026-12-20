"use client";

import React from "react";

const ALLOWED_HTML_ELEMENTS = [
  "p",
  "br",
  "b",
  "i",
  "strong",
  "em",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "a",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "blockquote",
  "code",
  "pre",
  "span",
  "div",
  "hr",
  "sup",
  "sub",
  "dl",
  "dt",
  "dd",
];

const ALLOWED_HTML_ATTRIBUTES = ["href", "title", "colspan", "rowspan"];
const ALLOWED_ELEMENT_SET = new Set(ALLOWED_HTML_ELEMENTS);
const ALLOWED_ATTRIBUTE_SET = new Set(ALLOWED_HTML_ATTRIBUTES);

type SetHtmlCapableElement = HTMLElement & {
  setHTML: (
    input: string,
    options?: {
      sanitizer?: {
        elements: string[];
        attributes: string[];
      };
    },
  ) => void;
};

function isSafeHttpHref(raw: string): boolean {
  try {
    const parsed = new URL(raw, "https://stingymouse.invalid");
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function hardenAnchorElements(root: HTMLElement) {
  const links = root.querySelectorAll("a");
  for (const link of links) {
    const href = link.getAttribute("href")?.trim();
    if (!href || !isSafeHttpHref(href)) {
      link.removeAttribute("href");
      continue;
    }

    link.setAttribute("rel", "noopener noreferrer");
    link.setAttribute("target", "_blank");
  }
}

function cloneSanitizedNode(source: Node, targetDoc: Document): Node | null {
  if (source.nodeType === Node.TEXT_NODE) {
    return targetDoc.createTextNode(source.textContent ?? "");
  }

  if (source.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const element = source as Element;
  const tagName = element.tagName.toLowerCase();
  if (!ALLOWED_ELEMENT_SET.has(tagName)) {
    return null;
  }

  const cleanElement = targetDoc.createElement(tagName);
  for (const attr of Array.from(element.attributes)) {
    const attrName = attr.name.toLowerCase();
    if (!ALLOWED_ATTRIBUTE_SET.has(attrName)) {
      continue;
    }

    if (attrName === "href") {
      const value = attr.value.trim();
      if (!isSafeHttpHref(value)) {
        continue;
      }
      cleanElement.setAttribute("href", value);
      cleanElement.setAttribute("rel", "noopener noreferrer");
      cleanElement.setAttribute("target", "_blank");
      continue;
    }

    cleanElement.setAttribute(attrName, attr.value);
  }

  for (const child of Array.from(element.childNodes)) {
    const sanitizedChild = cloneSanitizedNode(child, targetDoc);
    if (sanitizedChild) {
      cleanElement.appendChild(sanitizedChild);
    }
  }

  return cleanElement;
}

export function renderSanitizedHtmlIntoElement(container: HTMLElement, html: string) {
  if ("setHTML" in Element.prototype) {
    (container as SetHtmlCapableElement).setHTML(html, {
      sanitizer: {
        elements: ALLOWED_HTML_ELEMENTS,
        attributes: ALLOWED_HTML_ATTRIBUTES,
      },
    });
    hardenAnchorElements(container);
    return;
  }

  const parser = new DOMParser();
  const parsedDoc = parser.parseFromString(html, "text/html");
  const safeNodes: Node[] = [];
  for (const child of Array.from(parsedDoc.body.childNodes)) {
    const sanitized = cloneSanitizedNode(child, container.ownerDocument);
    if (sanitized) {
      safeNodes.push(sanitized);
    }
  }
  container.replaceChildren(...safeNodes);
}

type SanitizedHtmlContentProps = {
  html: string;
  className?: string;
};

export function SanitizedHtmlContent({ html, className }: SanitizedHtmlContentProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    renderSanitizedHtmlIntoElement(container, html);
  }, [html]);

  return <div ref={containerRef} className={className} />;
}
