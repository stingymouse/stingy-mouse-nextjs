"use client";

import React from "react";
import {
  App,
  Button,
  Input,
  Modal,
  Select,
  Space,
  Tag,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";

import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import {
  CARD_NETWORKS,
  formatCardNetworkLabel,
  formatProgramBenefitBadge,
  formatProgramTypeLabel,
  normalizeProgramRecord,
  type CardNetwork,
  type ProgramSummary,
} from "@/lib/program-pricing";

const PROGRAM_TYPES = ["credit_card", "membership", "other"] as const;
const BENEFIT_TYPES = [
  "info",
  "tax_exempt",
  "percent_off",
  "dollar_off",
] as const;

type EditorState = {
  mode: "create" | "edit";
  pkey?: string;
  entityType: "brand" | "site";
  entityId: string;
  name: string;
  type: (typeof PROGRAM_TYPES)[number];
  cardNetwork: CardNetwork | "";
  benefitType: (typeof BENEFIT_TYPES)[number];
  benefitValue: string;
  signupUrl: string;
  description: string;
  active: boolean;
};

const EMPTY_EDITOR: EditorState = {
  mode: "create",
  entityType: "brand",
  entityId: "",
  name: "",
  type: "membership",
  cardNetwork: "",
  benefitType: "info",
  benefitValue: "",
  signupUrl: "",
  description: "",
  active: true,
};

function toEditorState(program: ProgramSummary): EditorState {
  return {
    mode: "edit",
    pkey: program.pkey,
    entityType: program.entity_type === "s" ? "site" : "brand",
    entityId: program.entity_id,
    name: program.name,
    type: (PROGRAM_TYPES as readonly string[]).includes(program.type)
      ? (program.type as (typeof PROGRAM_TYPES)[number])
      : "other",
    cardNetwork: program.card_network ?? "",
    benefitType: program.benefit_type,
    benefitValue:
      program.benefit_value === null ? "" : String(program.benefit_value),
    signupUrl: program.signup_url ?? "",
    description: program.description ?? "",
    active: program.active,
  };
}

/**
 * Moderator program management embedded in the /entity-create wizard.
 * Creates programs (POST /program/create) and updates existing ones
 * (PUT /program/:id) — both endpoints are moderator-guarded server-side.
 */
export function ProgramManager() {
  const { message } = App.useApp();
  const [programs, setPrograms] = React.useState<ProgramSummary[]>([]);
  const [brands, setBrands] = React.useState<Record<string, unknown>[]>([]);
  const [sites, setSites] = React.useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [editor, setEditor] = React.useState<EditorState | null>(null);

  const loadPrograms = React.useCallback(async () => {
    const response = await fetchBackendWithAuth<{
      data?: Record<string, unknown>[];
    }>("/program/list", {
      method: "POST",
      body: JSON.stringify({ offset: 0, num: 50, active_only: false }),
    });
    const data = unwrapBackendData(response);
    setPrograms(
      Array.isArray(data)
        ? data
            .map((record) => normalizeProgramRecord(record))
            .filter((program): program is ProgramSummary => program !== null)
        : [],
    );
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const listBody = JSON.stringify({
      offset: 0,
      num: 50,
      orderField: "created_at",
      orderBy: "desc",
      getTotalCount: false,
    });

    const load = async () => {
      setLoading(true);
      try {
        const [brandResponse, siteResponse] = await Promise.all([
          fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
            "/brand/list",
            { method: "POST", body: listBody },
          ),
          fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
            "/site/list",
            { method: "POST", body: listBody },
          ),
        ]);
        if (cancelled) {
          return;
        }
        const brandData = unwrapBackendData(brandResponse);
        setBrands(Array.isArray(brandData) ? brandData : []);
        const siteData = unwrapBackendData(siteResponse);
        setSites(Array.isArray(siteData) ? siteData : []);
        await loadPrograms();
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          message.error("We couldn't load programs.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [loadPrograms, message]);

  const entityOptions = React.useMemo(() => {
    const source = editor?.entityType === "site" ? sites : brands;
    return source.map((record) => {
      const pkey = typeof record.pkey === "string" ? record.pkey : "";
      const name =
        typeof record.name === "string" && record.name.trim()
          ? record.name.trim()
          : pkey;
      return { value: pkey, label: name };
    });
  }, [brands, editor?.entityType, sites]);
  const saveProgram = React.useCallback(async () => {
    if (!editor) {
      return;
    }
    if (!editor.name.trim() || !editor.entityId) {
      message.error("Program name and offering are required.");
      return;
    }
    const needsValue =
      editor.benefitType === "percent_off" || editor.benefitType === "dollar_off";
    const parsedValue = needsValue ? Number(editor.benefitValue) : null;
    if (needsValue && (!Number.isFinite(parsedValue) || (parsedValue ?? 0) <= 0)) {
      message.error("Please enter a positive benefit value.");
      return;
    }

    setSaving(true);
    try {
      if (editor.mode === "edit" && editor.pkey) {
        await fetchBackendWithAuth(`/program/${encodeURIComponent(editor.pkey)}`, {
          method: "PUT",
          body: JSON.stringify({
            name: editor.name.trim(),
            type: editor.type,
            card_network:
              editor.type === "credit_card" ? editor.cardNetwork || null : null,
            benefit_type: editor.benefitType,
            ...(needsValue && parsedValue !== null
              ? { benefit_value: parsedValue }
              : {}),
            signup_url: editor.signupUrl.trim() || null,
            description: editor.description.trim() || null,
            active: editor.active,
          }),
        });
        message.success("Program updated.");
      } else {
        await fetchBackendWithAuth("/program/create", {
          method: "POST",
          body: JSON.stringify({
            entity_type: editor.entityType,
            entity_id: editor.entityId,
            name: editor.name.trim(),
            type: editor.type,
            ...(editor.type === "credit_card" && editor.cardNetwork
              ? { card_network: editor.cardNetwork }
              : {}),
            benefit_type: editor.benefitType,
            ...(needsValue && parsedValue !== null
              ? { benefit_value: parsedValue }
              : {}),
            ...(editor.signupUrl.trim()
              ? { signup_url: editor.signupUrl.trim() }
              : {}),
            ...(editor.description.trim()
              ? { description: editor.description.trim() }
              : {}),
            active: editor.active,
          }),
        });
        message.success("Program created.");
      }
      setEditor(null);
      await loadPrograms();
    } catch (error) {
      console.error(error);
      message.error(
        editor.mode === "edit"
          ? "We couldn't update the program."
          : "We couldn't create the program.",
      );
    } finally {
      setSaving(false);
    }
  }, [editor, loadPrograms, message]);
  return (
    <div className="space-y-4" data-testid="program-manager">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-sm text-[var(--sm-text-secondary)]">
          Programs are benefits offered by a brand or site (card perks,
          memberships, tax exemptions). Visitors see them on the related entity
          pages.
        </p>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setEditor({ ...EMPTY_EDITOR })}
        >
          New program
        </Button>
      </div>

      {loading ? (
        <p className="m-0 text-sm text-[var(--sm-text-muted)]">Loading programs…</p>
      ) : programs.length === 0 ? (
        <p className="m-0 text-sm text-[var(--sm-text-muted)]">
          No programs yet. Create the first one.
        </p>
      ) : (
        <ul className="m-0 list-none space-y-2 p-0">
          {programs.map((program) => (
            <li
              key={program.pkey}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-2"
            >
              <div className="min-w-0">
                <p className="m-0 truncate text-sm font-semibold text-[var(--sm-text)]">
                  {program.name}
                  {program.active ? null : <Tag className="ml-2">inactive</Tag>}
                </p>
                <p className="m-0 truncate text-xs text-[var(--sm-text-secondary)]">
                  {program.entity_type === "b" ? "Brand" : "Site"}
                  {program.offering_name ? ` · ${program.offering_name}` : ""} ·{" "}
                  {formatProgramTypeLabel(program.type)}
                  {program.card_network
                    ? ` (${formatCardNetworkLabel(program.card_network)})`
                    : ""}{" "}
                  · {formatProgramBenefitBadge(program)}
                </p>
              </div>
              <Button size="small" onClick={() => setEditor(toEditorState(program))}>
                Edit
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Modal
        open={Boolean(editor)}
        title={editor?.mode === "edit" ? "Edit program" : "New program"}
        onCancel={() => setEditor(null)}
        onOk={() => void saveProgram()}
        confirmLoading={saving}
        okText="Save"
        cancelText="Cancel"
        destroyOnHidden
      >
        {editor ? (
          <Space direction="vertical" className="w-full" size="middle">
            {editor.mode === "create" ? (
              <>
                <Select
                  aria-label="Offering type"
                  value={editor.entityType}
                  onChange={(value: "brand" | "site") =>
                    setEditor((current) =>
                      current
                        ? { ...current, entityType: value, entityId: "" }
                        : current,
                    )
                  }
                  options={[
                    { value: "brand", label: "Brand" },
                    { value: "site", label: "Site" },
                  ]}
                  className="w-full"
                />
                <Select
                  aria-label="Offering"
                  showSearch
                  value={editor.entityId || undefined}
                  placeholder="Pick the brand or site"
                  onChange={(value: string) =>
                    setEditor((current) =>
                      current ? { ...current, entityId: value } : current,
                    )
                  }
                  options={entityOptions}
                  className="w-full"
                />
              </>
            ) : null}
            <Input
              aria-label="Program name"
              placeholder="Program name"
              value={editor.name}
              onChange={(event) =>
                setEditor((current) =>
                  current ? { ...current, name: event.target.value } : current,
                )
              }
            />
            <Select
              aria-label="Program type"
              value={editor.type}
              onChange={(value: (typeof PROGRAM_TYPES)[number]) =>
                setEditor((current) =>
                  current
                    ? {
                        ...current,
                        type: value,
                        cardNetwork:
                          value === "credit_card" ? current.cardNetwork : "",
                      }
                    : current,
                )
              }
              options={PROGRAM_TYPES.map((value) => ({
                value,
                label: formatProgramTypeLabel(value),
              }))}
              className="w-full"
            />
            {editor.type === "credit_card" ? (
              <Select
                aria-label="Card network"
                allowClear
                placeholder="Credit card network (e.g. Visa, Mastercard)"
                value={editor.cardNetwork || undefined}
                onChange={(value: CardNetwork | undefined) =>
                  setEditor((current) =>
                    current ? { ...current, cardNetwork: value ?? "" } : current,
                  )
                }
                options={CARD_NETWORKS.map((value) => ({
                  value,
                  label: formatCardNetworkLabel(value) ?? value,
                }))}
                className="w-full"
              />
            ) : null}
            <Space.Compact className="w-full">
              <Select
                aria-label="Benefit type"
                value={editor.benefitType}
                onChange={(value: (typeof BENEFIT_TYPES)[number]) =>
                  setEditor((current) =>
                    current ? { ...current, benefitType: value } : current,
                  )
                }
                options={BENEFIT_TYPES.map((value) => ({ value, label: value }))}
                className="w-1/2"
              />
              {editor.benefitType === "percent_off" ||
              editor.benefitType === "dollar_off" ? (
                <Input
                  aria-label="Benefit value"
                  inputMode="decimal"
                  placeholder={editor.benefitType === "percent_off" ? "%" : "$"}
                  value={editor.benefitValue}
                  onChange={(event) =>
                    setEditor((current) =>
                      current
                        ? { ...current, benefitValue: event.target.value }
                        : current,
                    )
                  }
                  className="w-1/2"
                />
              ) : null}
            </Space.Compact>
            <Input
              aria-label="Signup URL"
              placeholder="Signup URL (optional)"
              value={editor.signupUrl}
              onChange={(event) =>
                setEditor((current) =>
                  current
                    ? { ...current, signupUrl: event.target.value }
                    : current,
                )
              }
            />
            <Input.TextArea
              aria-label="Description"
              placeholder="Description (optional)"
              rows={2}
              value={editor.description}
              onChange={(event) =>
                setEditor((current) =>
                  current
                    ? { ...current, description: event.target.value }
                    : current,
                )
              }
            />
            {editor.mode === "edit" ? (
              <Select
                aria-label="Active"
                value={editor.active}
                onChange={(value: boolean) =>
                  setEditor((current) =>
                    current ? { ...current, active: value } : current,
                  )
                }
                options={[
                  { value: true, label: "Active" },
                  { value: false, label: "Inactive" },
                ]}
                className="w-full"
              />
            ) : null}
          </Space>
        ) : null}
      </Modal>
    </div>
  );
}