"use client";

import React from "react";
import { Tag } from "antd";

import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";

type EntityProgramsSectionProps = {
  entityId: string;
  entityType: "brand" | "site";
};

/**
 * Informational Programs panel for brand/site detail pages. Lists the
 * entity's active programs (credit-card perks, memberships, ...) and
 * renders nothing at all when there are none or while loading.
 */
export function EntityProgramsSection({
  entityId,
  entityType,
}: EntityProgramsSectionProps) {
  const [programs, setPrograms] = React.useState<Record<string, unknown>[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetchBackendWithAuth<{
          data?: Record<string, unknown>[];
        }>("/program/list", {
          method: "POST",
          body: JSON.stringify({
            entity_id: entityId,
            entity_type: entityType,
            active_only: true,
            offset: 0,
            num: 20,
          }),
        });
        const data = unwrapBackendData(response);
        if (!cancelled && Array.isArray(data)) {
          setPrograms(data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) {
          setLoaded(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [entityId, entityType]);

  if (!loaded || programs.length === 0) {
    return null;
  }

  return (
    <section className="mt-6" data-testid="entity-programs-section">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">
        Programs
      </h2>
      <div className="grid gap-3 md:grid-cols-2">
        {programs.map((program, index) => {
          const name =
            typeof program.name === "string" && program.name
              ? program.name
              : `Program ${index + 1}`;
          const type = typeof program.type === "string" ? program.type : "";
          const description =
            typeof program.description === "string" ? program.description : "";
          const pkey =
            typeof program.pkey === "string" ? program.pkey : String(index);

          return (
            <div
              key={pkey}
              className="rounded-[1rem] border border-[#d9eeee] bg-[#fbffff] p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-900">{name}</span>
                {type ? (
                  <Tag color={type === "membership" ? "gold" : "blue"}>
                    {type.replace("_", " ")}
                  </Tag>
                ) : null}
              </div>
              {description ? (
                <p className="m-0 mt-1 text-sm text-slate-600">{description}</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}