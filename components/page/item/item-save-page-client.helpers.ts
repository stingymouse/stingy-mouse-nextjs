const HTML_ENTITY_MAP: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};

function decodeBasicHtmlEntities(text: string): string {
  return text.replaceAll(
    /&(?:nbsp|amp|lt|gt|quot|#39);/g,
    (entity) => HTML_ENTITY_MAP[entity] ?? entity,
  );
}

function stripTagsCharacterScan(input: string): string {
  let out = "";
  let depth = 0;

  for (const ch of input) {
    if (ch === "<") {
      depth += 1;
      continue;
    }
    if (ch === ">") {
      if (depth > 0) {
        depth -= 1;
      }
      continue;
    }
    if (depth === 0) {
      out += ch;
    }
  }

  return out;
}

export function htmlToPlainText(value: string): string {
  if (!value) {
    return "";
  }

  if (typeof DOMParser !== "undefined") {
    const doc = new DOMParser().parseFromString(value, "text/html");

    for (const ignored of Array.from(doc.querySelectorAll("script, style"))) {
      ignored.remove();
    }

    for (const br of Array.from(doc.querySelectorAll("br"))) {
      br.replaceWith(doc.createTextNode("\n"));
    }

    for (const paragraph of Array.from(doc.querySelectorAll("p"))) {
      if (paragraph.nextElementSibling?.tagName === "P") {
        paragraph.after(doc.createTextNode("\n\n"));
      }
    }

    for (const div of Array.from(doc.querySelectorAll("div"))) {
      if (div.nextElementSibling?.tagName === "DIV") {
        div.after(doc.createTextNode("\n"));
      }
    }

    return (doc.body.textContent ?? "").replaceAll("\u00A0", " ").trim();
  }

  return decodeBasicHtmlEntities(stripTagsCharacterScan(value)).trim();
}
