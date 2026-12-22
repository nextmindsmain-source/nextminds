import { CaretDown, CaretUp, DownloadSimple, MagnifyingGlass, PencilSimple, Plus, Trash, X } from "@phosphor-icons/react";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { z } from "zod";

import { Confirm, Field as FieldRow, PageHead, useToast } from "@/components/admin/ui";

import { usePlatform } from "./context";
import { type Entity, type Field, type Row, entityByKey } from "./entities";
import { SETUP_MESSAGE, useEntityRows, useRefOptions } from "./store";

// ── Formatting ──────────────────────────────────────────────────────────────
export function useFormat() {
  const { org } = usePlatform();
  return useMemo(() => {
    const money = new Intl.NumberFormat(org.locale, { style: "currency", currency: org.currency });
    const date = new Intl.DateTimeFormat(org.locale, { dateStyle: "medium", timeZone: org.timezone });
    const dateTime = new Intl.DateTimeFormat(org.locale, { dateStyle: "medium", timeStyle: "short", timeZone: org.timezone });
    return {
      money: (n: unknown) => money.format(Number(n) || 0),
      date: (v: unknown) => (v ? date.format(new Date(String(v).length === 10 ? `${v}T12:00:00` : String(v))) : ""),
      dateTime: (v: unknown) => (v ? dateTime.format(new Date(String(v))) : ""),
    };
  }, [org.locale, org.currency, org.timezone]);
}

const label = (v: unknown) => String(v ?? "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function RefCell({ field, value }: { field: Field; value: unknown }) {
  const { options } = useRefOptions(field.ref!, field.refLabel ?? "name");
  if (!value) return <span className="nmp-muted">None</span>;
  return <>{options.find((o) => o.value === value)?.label ?? "…"}</>;
}

export function Cell({ field, value, format }: { field: Field; value: unknown; format: ReturnType<typeof useFormat> }): ReactNode {
  if (field.type === "ref") return <RefCell field={field} value={value} />;
  if (value === null || value === undefined || value === "") return <span className="nmp-muted">None</span>;
  switch (field.type) {
    case "money":
      return format.money(value);
    case "date":
      return format.date(value);
    case "datetime":
      return format.dateTime(value);
    case "checkbox":
      return value ? "Yes" : "No";
    case "select":
      return <span className={`nma-pill nmp-pill nmp-pill--${String(value)}`}>{field.options?.find((o) => o.value === value)?.label ?? label(value)}</span>;
    case "tags":
      return Array.isArray(value) && value.length ? <span className="nmp-tags">{value.slice(0, 3).map((t) => <i key={String(t)}>{String(t)}</i>)}{value.length > 3 ? <i>+{value.length - 3}</i> : null}</span> : <span className="nmp-muted">None</span>;
    case "url":
      return <a href={String(value)} rel="noreferrer" target="_blank">{String(value).replace(/^https?:\/\//, "").slice(0, 40)}</a>;
    default:
      if (typeof value === "object") {
        const text = Object.entries(value as Record<string, unknown>)
          .filter(([, v]) => v !== undefined && v !== "")
          .map(([k, v]) => `${k}: ${String(v)}`)
          .join(" · ");
        return <span className="nmp-clip">{text.slice(0, 90)}</span>;
      }
      return <span className="nmp-clip">{String(value)}</span>;
  }
}

// ── Form ────────────────────────────────────────────────────────────────────
const toLocalInput = (iso: unknown) => {
  if (!iso) return "";
  const d = new Date(String(iso));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

function schemaFor(entity: Entity) {
  const shape: Record<string, z.ZodType> = {};
  for (const f of entity.fields) {
    if (f.hidden) continue;
    let s: z.ZodType;
    if (f.type === "number" || f.type === "money") {
      let n = z.coerce.number({ message: `${f.label} must be a number` });
      if (f.min !== undefined) n = n.min(f.min, `${f.label} must be at least ${f.min}`);
      s = f.required ? n : z.union([z.literal(""), n]).optional();
    } else if (f.type === "email") {
      s = f.required ? z.string().trim().email(`${f.label} must be an email address`) : z.union([z.literal(""), z.string().trim().email(`${f.label} must be an email address`)]).optional();
    } else if (f.type === "url") {
      const u = z.string().trim().url(`${f.label} must be a full link starting with https://`);
      s = f.required ? u : z.union([z.literal(""), u]).optional();
    } else if (f.type === "checkbox") {
      s = z.boolean().optional();
    } else if (f.type === "tags") {
      s = z.union([z.string(), z.array(z.string())]).optional();
    } else {
      let t = z.string();
      if (f.maxLength) t = t.max(f.maxLength, `${f.label} is too long`);
      s = f.required ? t.trim().min(1, `${f.label} is required`) : t.optional();
    }
    shape[f.key] = s;
  }
  return z.object(shape).passthrough();
}

function RefSelect({ field, value, onChange }: { field: Field; value: string; onChange: (v: string) => void }) {
  const { options, loading } = useRefOptions(field.ref!, field.refLabel ?? "name");
  return (
    <select disabled={loading} onChange={(e) => onChange(e.target.value)} value={value}>
      <option value="">{loading ? "Loading…" : field.required ? "Choose…" : "None"}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function initialValues(entity: Entity, row?: Row): Record<string, unknown> {
  const v: Record<string, unknown> = {};
  for (const f of entity.fields) {
    const raw = row?.[f.key];
    if (f.type === "tags") v[f.key] = Array.isArray(raw) ? raw.join(", ") : "";
    else if (f.type === "datetime") v[f.key] = toLocalInput(raw);
    else if (f.type === "checkbox") v[f.key] = row ? Boolean(raw) : f.key === "active" || f.key === "create_contact" || f.key === "track_inventory";
    else if (f.type === "select") v[f.key] = String(raw ?? f.options?.[0]?.value ?? "");
    else if (f.type === "money" || f.type === "number") v[f.key] = raw === null || raw === undefined ? (row ? "" : f.key === "duration_minutes" ? 30 : f.key === "stock" ? 0 : "") : raw;
    else v[f.key] = raw ?? "";
  }
  return v;
}

export function RecordForm({
  entity,
  row,
  preset,
  onClose,
  onSave,
}: {
  entity: Entity;
  row?: Row;
  preset?: Record<string, unknown>;
  onClose: () => void;
  onSave: (values: Record<string, unknown>) => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(() => ({ ...initialValues(entity, row), ...preset }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const schema = useMemo(() => schemaFor(entity), [entity]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (key: string, v: unknown) => setValues((x) => ({ ...x, [key]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const map: Record<string, string> = {};
      for (const issue of parsed.error.issues) map[String(issue.path[0])] ||= issue.message;
      return setErrors(map);
    }
    setErrors({});
    setBusy(true);
    setProblem("");
    try {
      await onSave(values);
      onClose();
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="nma-modal" onMouseDown={onClose} role="presentation">
      <form aria-modal="true" className="nma-modal__card nmp-form" noValidate onMouseDown={(e) => e.stopPropagation()} onSubmit={submit} role="dialog">
        <header className="nmp-form__head">
          <h3>{row ? `Edit ${entity.label.toLowerCase()}` : `New ${entity.label.toLowerCase()}`}</h3>
          <button aria-label="Close" className="nma-iconbtn" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </header>
        <div className="nmp-form__grid">
          {entity.fields.filter((f) => !f.hidden).map((f) => (
            <div className={f.type === "textarea" || f.type === "tags" ? "is-wide" : ""} key={f.key}>
              <FieldRow hint={errors[f.key] ? undefined : f.hint} label={`${f.label}${f.required ? " *" : ""}`}>
                {f.type === "textarea" ? (
                  <textarea maxLength={f.maxLength} onChange={(e) => set(f.key, e.target.value)} rows={4} value={String(values[f.key] ?? "")} />
                ) : f.type === "select" ? (
                  <select onChange={(e) => set(f.key, e.target.value)} value={String(values[f.key] ?? "")}>
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : f.type === "ref" ? (
                  <RefSelect field={f} onChange={(v) => set(f.key, v)} value={String(values[f.key] ?? "")} />
                ) : f.type === "checkbox" ? (
                  <span className="nmp-check">
                    <input checked={Boolean(values[f.key])} onChange={(e) => set(f.key, e.target.checked)} type="checkbox" />
                    <em>{values[f.key] ? "Yes" : "No"}</em>
                  </span>
                ) : (
                  <input
                    maxLength={f.maxLength}
                    min={f.min}
                    onChange={(e) => set(f.key, e.target.value)}
                    step={f.type === "money" ? "0.01" : undefined}
                    type={f.type === "datetime" ? "datetime-local" : f.type === "money" ? "number" : f.type === "tags" ? "text" : f.type}
                    value={String(values[f.key] ?? "")}
                  />
                )}
              </FieldRow>
              {errors[f.key] ? (
                <small className="nmp-error" role="alert">
                  {errors[f.key]}
                </small>
              ) : null}
            </div>
          ))}
        </div>
        {problem ? (
          <p className="nma-formerror" role="alert">
            {problem}
          </p>
        ) : null}
        <div className="nma-modal__actions">
          <button className="nma-btn" onClick={onClose} type="button">
            Cancel
          </button>
          <button className="nma-btn nma-btn--primary" disabled={busy} type="submit">
            {busy ? "Saving…" : row ? "Save changes" : `Create ${entity.label.toLowerCase()}`}
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────
const PAGE = 25;

function toCsv(entity: Entity, rows: Row[]) {
  const cols = entity.fields.map((f) => f.key);
  const esc = (v: unknown) => {
    const s = Array.isArray(v) ? v.join("; ") : typeof v === "object" && v ? JSON.stringify(v) : String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\r\n");
}

export function EntityPage({ entity, extra }: { entity: Entity; extra?: ReactNode }) {
  const { can } = usePlatform();
  const toast = useToast();
  const format = useFormat();
  const state = useEntityRows(entity);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; asc: boolean } | null>(null);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [doomed, setDoomed] = useState<Row | null>(null);

  const canCreate = can(`${entity.module}.create`) && !entity.readOnly;
  const canEdit = can(`${entity.module}.edit`) && !entity.readOnly;
  const canDelete = can(`${entity.module}.delete`);
  const fieldOf = (k: string) => entity.fields.find((f) => f.key === k) ?? ({ key: k, label: label(k), type: k.endsWith("_at") ? "datetime" : "text" } as Field);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = state.rows.filter((r) => (!q || entity.searchKeys.some((k) => String(r[k] ?? "").toLowerCase().includes(q))) && Object.entries(filters).every(([k, v]) => !v || String(r[k]) === v));
    if (sort) list = [...list].sort((a, b) => (String(a[sort.key] ?? "").localeCompare(String(b[sort.key] ?? ""), undefined, { numeric: true })) * (sort.asc ? 1 : -1));
    return list;
  }, [state.rows, query, filters, sort, entity.searchKeys]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
  useEffect(() => setPage(0), [query, filters, sort]);
  // Quick actions link here with ?new=1 to open the create form straight away.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("new") !== "1" || !canCreate) return;
    url.searchParams.delete("new");
    window.history.replaceState(null, "", url.pathname + url.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
    setEditing("new");
  }, [canCreate, entity.key]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const slice = shown.slice(page * PAGE, page * PAGE + PAGE);

  const save = async (values: Record<string, unknown>) => {
    if (editing && editing !== "new") await state.update(editing.id, values);
    else await state.create(values);
    toast(editing === "new" ? `${entity.label} created.` : "Saved.");
  };

  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob(["\uFEFF" + toCsv(entity, shown)], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${entity.plural.toLowerCase().replace(/\s+/g, "-")}.csv` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <PageHead
        actions={
          <>
            {extra}
            <button className="nma-btn" disabled={!shown.length} onClick={exportCsv} type="button">
              <DownloadSimple size={16} /> Export
            </button>
            {canCreate ? (
              <button className="nma-btn nma-btn--primary" onClick={() => setEditing("new")} type="button">
                <Plus size={18} weight="bold" /> New {entity.label.toLowerCase()}
              </button>
            ) : null}
          </>
        }
        sub={entity.description}
        title={entity.plural}
      />

      {state.error ? (
        <div className="nma-alert" role="alert">
          {state.error}
        </div>
      ) : null}

      <section className="nma-card nmp-tablecard">
        <div className="nmp-toolbar">
          <label className="nmp-search">
            <MagnifyingGlass aria-hidden size={16} />
            <input aria-label={`Search ${entity.plural.toLowerCase()}`} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${entity.plural.toLowerCase()}`} value={query} />
          </label>
          {entity.filters?.map((k) => {
            const f = fieldOf(k);
            return (
              <select aria-label={`Filter by ${f.label.toLowerCase()}`} key={k} onChange={(e) => setFilters((x) => ({ ...x, [k]: e.target.value }))} value={filters[k] ?? ""}>
                <option value="">All {f.label.toLowerCase()}s</option>
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            );
          })}
          <span className="nmp-toolbar__count">
            {shown.length} {shown.length === 1 ? entity.label.toLowerCase() : entity.plural.toLowerCase()}
          </span>
        </div>

        {state.loading ? (
          <div aria-busy="true" className="nmp-skeleton">
            {[0, 1, 2, 3, 4].map((i) => (
              <i key={i} />
            ))}
          </div>
        ) : state.error === SETUP_MESSAGE ? null : shown.length === 0 ? (
          <div className="nmp-empty">
            <b>{state.rows.length ? "Nothing matches your search." : `No ${entity.plural.toLowerCase()} yet.`}</b>
            <p>{state.rows.length ? "Try a different search or clear the filters." : entity.emptyHint}</p>
            {!state.rows.length && canCreate ? (
              <button className="nma-btn nma-btn--primary" onClick={() => setEditing("new")} type="button">
                <Plus size={16} weight="bold" /> New {entity.label.toLowerCase()}
              </button>
            ) : null}
          </div>
        ) : (
          <div className="nmp-tablewrap">
            <table className="nmp-table">
              <thead>
                <tr>
                  {entity.columns.map((c) => (
                    <th key={c}>
                      <button onClick={() => setSort((s) => (s?.key === c ? { key: c, asc: !s.asc } : { key: c, asc: true }))} type="button">
                        {fieldOf(c).label}
                        {sort?.key === c ? sort.asc ? <CaretUp size={11} /> : <CaretDown size={11} /> : null}
                      </button>
                    </th>
                  ))}
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {slice.map((r) => (
                  <tr key={r.id} onClick={() => canEdit && setEditing(r)} tabIndex={canEdit ? 0 : undefined} onKeyDown={(e) => e.key === "Enter" && canEdit && setEditing(r)}>
                    {entity.columns.map((c, i) => (
                      <td className={i === 0 ? "is-title" : ""} key={c}>
                        <Cell field={fieldOf(c)} format={format} value={r[c]} />
                      </td>
                    ))}
                    <td className="nmp-actions" onClick={(e) => e.stopPropagation()}>
                      {canEdit ? (
                        <button aria-label={`Edit ${entity.label.toLowerCase()}`} className="nma-iconbtn" onClick={() => setEditing(r)} type="button">
                          <PencilSimple size={16} />
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button aria-label={`Delete ${entity.label.toLowerCase()}`} className="nma-iconbtn" onClick={() => setDoomed(r)} type="button">
                          <Trash size={16} />
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 ? (
          <footer className="nmp-pager">
            <button className="nma-btn" disabled={page === 0} onClick={() => setPage((p) => p - 1)} type="button">
              Previous
            </button>
            <span>
              Page {page + 1} of {pages}
            </span>
            <button className="nma-btn" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} type="button">
              Next
            </button>
          </footer>
        ) : null}
      </section>

      {editing ? <RecordForm entity={entity} onClose={() => setEditing(null)} onSave={save} row={editing === "new" ? undefined : editing} /> : null}
      <Confirm
        action="Delete"
        onCancel={() => setDoomed(null)}
        onConfirm={() => {
          const target = doomed;
          setDoomed(null);
          if (target) void state.remove(target.id).then(() => toast(`${entity.label} deleted.`)).catch((e: unknown) => toast(e instanceof Error ? e.message : "Could not delete.", "err"));
        }}
        open={Boolean(doomed)}
        text={`This permanently removes the ${entity.label.toLowerCase()}. Connected records keep their history.`}
        title={`Delete this ${entity.label.toLowerCase()}?`}
      />
    </>
  );
}

export { entityByKey };
