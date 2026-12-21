"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { App, Button, Empty, Tag } from "antd";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { useAuth } from "@/components/providers/auth-provider";
import { buildLoginHref } from "@/lib/auth-redirect";
import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import { resolveEntityId } from "@/lib/stingy-mouse-api";

type ProgramRecord = Record<string, unknown>;

export function ProgramsPageClient() {
  const auth = useAuth();
  const { message } = App.useApp();
  const pathname = usePathname();
  const [programs, setPrograms] = React.useState<ProgramRecord[]>([]);
  const [joinedIds, setJoinedIds] = React.useState<Set<string>>(new Set());
  const [loading, setLoading] = React.useState(true);
  const [myOnly, setMyOnly] = React.useState(false);
  const [savingId, setSavingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      try {
        const response = await fetchBackendWithAuth<{ data?: ProgramRecord[] }>(
          "/program/list",
          {
            method: "POST",
            body: JSON.stringify({ offset: 0, num: 50, active_only: true }),
          },
        );
        const data = unwrapBackendData(response);
        if (!cancelled && Array.isArray(data)) {
          setPrograms(data);
        }

        if (auth.user) {
          const mineResponse = await fetchBackendWithAuth<{ data?: ProgramRecord[] }>(
            "/program/mine",
            {
              method: "POST",
              body: JSON.stringify({ offset: 0, num: 50 }),
            },
          );
          const mineData = unwrapBackendData(mineResponse);
          if (!cancelled && Array.isArray(mineData)) {
            setJoinedIds(
              new Set(
                mineData
                  .map((program) => resolveEntityId(program, ""))
                  .filter(Boolean),
              ),
            );
          }
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [auth.user]);

  const toggleJoin = React.useCallback(
    async (program: ProgramRecord) => {
      const id = resolveEntityId(program, "");
      if (!id || !auth.user) {
        return;
      }

      const joined = joinedIds.has(id);
      setSavingId(id);
      try {
        await fetchBackendWithAuth(joined ? "/program/leave" : "/program/join", {
          method: "POST",
          body: JSON.stringify({ program_id: id }),
        });
        setJoinedIds((current) => {
          const next = new Set(current);
          if (joined) {
            next.delete(id);
          } else {
            next.add(id);
          }
          return next;
        });
        message.success(joined ? "Left the program." : "Joined the program.");
      } catch (error) {
        console.error(error);
        message.error("We couldn't update your program.");
      } finally {
        setSavingId(null);
      }
    },
    [auth.user, joinedIds, message],
  );

  const visiblePrograms = myOnly
    ? programs.filter((program) => joinedIds.has(resolveEntityId(program, "")))
    : programs;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900">
        Programs
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Credit-card perks, cash back, and membership programs offered by brands
        and sites. Join the ones you use and keep them in your My programs.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type={myOnly ? "default" : "primary"}
          onClick={() => setMyOnly(false)}
        >
          All programs
        </Button>
        {auth.user ? (
          <Button
            type={myOnly ? "primary" : "default"}
            onClick={() => setMyOnly(true)}
          >
            {joinedIds.size > 0
              ? `My programs (${joinedIds.size})`
              : "My programs"}
          </Button>
        ) : null}
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">
          Loading programs…
        </div>
      ) : visiblePrograms.length === 0 ? (
        <div className="py-10">
          <Empty
            description={
              myOnly && auth.user
                ? "You haven't joined any programs yet."
                : "No programs available right now."
            }
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {visiblePrograms.map((program, index) => {
            const id = resolveEntityId(program, `program-${index}`);
            const name =
              typeof program.name === "string" && program.name
                ? program.name
                : "Program";
            const type = typeof program.type === "string" ? program.type : "";
            const description =
              typeof program.description === "string"
                ? program.description
                : "";
            const offeringName =
              typeof program.offering_name === "string"
                ? program.offering_name
                : "";
            const offeringEntityId =
              typeof program.entity_id === "string" ? program.entity_id : "";
            const offeringType =
              typeof program.entity_type === "string"
                ? program.entity_type
                : "";
            const joined = joinedIds.has(id);

            return (
              <div
                key={id}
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
                  <p className="m-0 mt-1 text-sm text-slate-600">
                    {description}
                  </p>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  {offeringName && offeringEntityId ? (
                    <Link
                      href={`${offeringType === "b" ? "/brand-detail" : "/site-detail"}/${encodeURIComponent(offeringEntityId)}`}
                      className="text-sm font-medium text-[#007c83] hover:underline"
                    >
                      {offeringName}
                    </Link>
                  ) : (
                    <span className="text-sm text-slate-400">
                      Offering unavailable
                    </span>
                  )}
                  {auth.user ? (
                    <Button
                      size="small"
                      type={joined ? "default" : "primary"}
                      loading={savingId === id}
                      onClick={() => void toggleJoin(program)}
                    >
                      {joined ? "Leave" : "Join"}
                    </Button>
                  ) : (
                    <AppButtonLink
                      href={buildLoginHref(pathname)}
                      size="small"
                    >
                      Join
                    </AppButtonLink>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}