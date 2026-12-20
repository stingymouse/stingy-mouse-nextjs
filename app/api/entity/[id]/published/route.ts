import { NextRequest, NextResponse } from "next/server";

import { isSafeEntityParam } from "@/lib/entity-param";

const backendOrigin = (
  process.env.NEXT_PUBLIC_BACKEND_ORIGIN ??
  process.env.BACKEND_ORIGIN ??
  ""
).replace(/\/$/, "");

const updatePathByKind = {
  news: "/news/published",
  item: "/item/published",
  site: "/site/published",
  brand: "/brand/published",
  event: "/event/published",
} as const;

type EntityKind = keyof typeof updatePathByKind;

type RouteContext = {
  params: Promise<{ id: string }>;
};

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
} as const;

function isEntityKind(value: unknown): value is EntityKind {
  return typeof value === "string" && value in updatePathByKind;
}

function parseJsonBody(text: string, fallbackOk: boolean): unknown {
  if (!text.trim()) {
    return { success: fallbackOk };
  }

  try {
    return JSON.parse(text);
  } catch {
    return fallbackOk
      ? { success: true }
      : { error: "Upstream returned a non-JSON error response." };
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!backendOrigin) {
    return NextResponse.json(
      { error: "Backend origin is not configured." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    kind?: unknown;
    published?: unknown;
  } | null;

  if (!id.trim()) {
    return NextResponse.json(
      { error: "Entity id is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!isSafeEntityParam(id)) {
    return NextResponse.json(
      { error: "Invalid entity id." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!isEntityKind(body?.kind)) {
    return NextResponse.json(
      { error: "A valid entity kind is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (typeof body?.published !== "boolean") {
    return NextResponse.json(
      { error: "A boolean published value is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const headers = new Headers();
  headers.set("Content-Type", "application/json");

  const authorization = request.headers.get("authorization");
  if (authorization) {
    headers.set("Authorization", authorization);
  }

  let response: Response;
  try {
    response = await fetch(
      `${backendOrigin}${updatePathByKind[body.kind]}/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({
          published: body.published,
        }),
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to reach backend service." },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  if (response.status === 204) {
    return new NextResponse(null, { status: 204, headers: NO_STORE_HEADERS });
  }

  const text = await response.text();
  const payload = parseJsonBody(text, response.ok);

  return NextResponse.json(payload, {
    status: response.status,
    headers: NO_STORE_HEADERS,
  });
}
