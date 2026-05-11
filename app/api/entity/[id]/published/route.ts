import { NextRequest, NextResponse } from "next/server";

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

function isEntityKind(value: unknown): value is EntityKind {
  return typeof value === "string" && value in updatePathByKind;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!backendOrigin) {
    return NextResponse.json(
      { error: "Backend origin is not configured." },
      { status: 500 },
    );
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    kind?: unknown;
    published?: unknown;
  } | null;

  if (!id.trim()) {
    return NextResponse.json({ error: "Entity id is required." }, { status: 400 });
  }

  if (!isEntityKind(body?.kind)) {
    return NextResponse.json(
      { error: "A valid entity kind is required." },
      { status: 400 },
    );
  }

  if (typeof body?.published !== "boolean") {
    return NextResponse.json(
      { error: "A boolean published value is required." },
      { status: 400 },
    );
  }

  const headers = new Headers();
  headers.set("Content-Type", "application/json");

  const authorization = request.headers.get("authorization");
  if (authorization) {
    headers.set("Authorization", authorization);
  }

  const response = await fetch(
    `${backendOrigin}${updatePathByKind[body.kind]}/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      headers,
      body: JSON.stringify({
        published: body.published,
      }),
    },
  );

  const text = await response.text();

  return new NextResponse(text || JSON.stringify({ success: response.ok }), {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/json",
    },
  });
}
