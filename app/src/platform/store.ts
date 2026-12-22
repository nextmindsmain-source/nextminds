// Reads and writes business records for the active organization.
// Live mode talks to Supabase (Row Level Security does the real access check). Demo mode keeps sample data in memory.
import { useCallback, useEffect, useRef, useState } from "react";

import { supabase } from "@/lib/supabase";

import { usePlatform } from "./context";
import { type Entity, type Row, entityByKey, ENTITIES } from "./entities";

// ── Demo database ───────────────────────────────────────────────────────────
const demoTables = new Map<string, Row[]>();
const demoListeners = new Set<() => void>();
const demoLog: { id: string; actor_email: string; action: string; entity: string; created_at: string }[] = [];

function demoRows(table: string, entity: Entity): Row[] {
  const key = table;
  if (!demoTables.has(key)) {
    // Tables shared by several entities (contacts, content_posts) are seeded once.
    const seed = ENTITIES.filter((e) => e.table === table).flatMap((e) => e.demo()) as Row[];
    const unique = new Map(seed.map((r) => [r.id, r]));
    demoTables.set(key, [...unique.values()]);
  }
  void entity;
  return demoTables.get(key)!;
}

const notifyDemo = () => demoListeners.forEach((l) => l());

export function useDemoVersion() {
  const [version, set] = useState(0);
  useEffect(() => {
    const l = () => set((v) => v + 1);
    demoListeners.add(l);
    return () => void demoListeners.delete(l);
  }, []);
  return version;
}

export const demoActivity = () => demoLog;

// ── Values ──────────────────────────────────────────────────────────────────
/** Blank strings become null so optional columns stay empty instead of holding "". */
export function clean(entity: Entity, values: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const f of entity.fields) {
    if (!(f.key in values)) continue;
    let v = values[f.key];
    if (f.type === "tags") v = Array.isArray(v) ? v : String(v ?? "").split(",").map((t) => t.trim()).filter(Boolean);
    else if (f.type === "number" || f.type === "money") v = v === "" || v == null ? (f.required ? 0 : null) : Number(v);
    else if (f.type === "checkbox") v = Boolean(v);
    else if (f.type === "datetime") v = v ? new Date(String(v)).toISOString() : null;
    else if (typeof v === "string") v = v.trim() === "" ? (f.required ? "" : null) : v;
    if (f.key === "email" || f.key === "customer_email") v = typeof v === "string" ? v.toLowerCase() : v;
    if (f.key === "code" && typeof v === "string") v = v.toUpperCase();
    out[f.key] = v;
  }
  return out;
}

export const SETUP_MESSAGE = "The platform tables are not set up yet. In Supabase, open the SQL Editor, run app/supabase/platform.sql, then reload this page.";
const friendly = (message: string) => (/relation .* does not exist|schema cache|Could not find the table/i.test(message) ? SETUP_MESSAGE : message);

// ── Hook ────────────────────────────────────────────────────────────────────
export type EntityState = {
  rows: Row[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  create: (values: Record<string, unknown>) => Promise<void>;
  update: (id: string, values: Record<string, unknown>) => Promise<void>;
  remove: (id: string) => Promise<void>;
};

export function useEntityRows(entity: Entity, enabled = true): EntityState {
  const { org, mode, email } = usePlatform();
  const demo = mode === "demo";
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);
  const demoVersion = useDemoVersion();

  const matches = useCallback((r: Row) => Object.entries(entity.fixed ?? {}).every(([k, v]) => r[k] === v), [entity.fixed]);

  const reload = useCallback(async () => {
    if (!enabled) {
      setRows([]);
      setLoading(false);
      return;
    }
    if (demo) {
      setRows(demoRows(entity.table, entity).filter(matches).slice().sort(sorter(entity)));
      setLoading(false);
      return;
    }
    if (mode === "legacy") {
      setError(SETUP_MESSAGE);
      setLoading(false);
      return;
    }
    setLoading(true);
    let q = supabase().from(entity.table).select("*").eq("org_id", org.id);
    if (entity.fixed) q = q.match(entity.fixed);
    if (entity.orderBy) q = q.order(entity.orderBy.column, { ascending: entity.orderBy.ascending });
    const { data, error: err } = await q.limit(2000);
    if (!alive.current) return;
    setError(err ? friendly(err.message) : null);
    setRows((data as Row[] | null) ?? []);
    setLoading(false);
    // demoVersion makes demo edits reload the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, mode, entity, org.id, matches, enabled, demoVersion]);

  useEffect(() => {
    alive.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
    void reload();
    return () => {
      alive.current = false;
    };
  }, [reload]);

  const log = useCallback(
    async (action: string, entityId: string) => {
      if (demo) {
        demoLog.unshift({ id: `log-${Date.now()}`, actor_email: email, action, entity: entity.table, created_at: new Date().toISOString() });
        return;
      }
      // Best effort: a failed log line must never block the change itself.
      await supabase().from("activity_logs").insert({ org_id: org.id, actor_email: email, action, entity: entity.table, entity_id: entityId });
    },
    [demo, email, entity.table, org.id],
  );

  const create = useCallback(
    async (values: Record<string, unknown>) => {
      const payload = { ...clean(entity, values), ...(entity.fixed ?? {}) };
      if (demo) {
        const row = { id: `${entity.table}-${Date.now()}`, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...payload } as Row;
        demoRows(entity.table, entity).unshift(row);
        void log(`${entity.key}.created`, row.id);
        notifyDemo();
        return;
      }
      const { data, error: err } = await supabase().from(entity.table).insert({ ...payload, org_id: org.id }).select("id").single();
      if (err) throw new Error(friendly(err.message));
      void log(`${entity.key}.created`, (data as { id: string }).id);
      await reload();
    },
    [demo, entity, org.id, log, reload],
  );

  const update = useCallback(
    async (id: string, values: Record<string, unknown>) => {
      const payload = clean(entity, values);
      if (demo) {
        const list = demoRows(entity.table, entity);
        const i = list.findIndex((r) => r.id === id);
        if (i >= 0) list[i] = { ...list[i]!, ...payload, updated_at: new Date().toISOString() };
        void log(`${entity.key}.updated`, id);
        notifyDemo();
        return;
      }
      const { error: err } = await supabase().from(entity.table).update(payload).eq("id", id).eq("org_id", org.id);
      if (err) throw new Error(friendly(err.message));
      void log(`${entity.key}.updated`, id);
      await reload();
    },
    [demo, entity, org.id, log, reload],
  );

  const remove = useCallback(
    async (id: string) => {
      if (demo) {
        const list = demoRows(entity.table, entity);
        const i = list.findIndex((r) => r.id === id);
        if (i >= 0) list.splice(i, 1);
        void log(`${entity.key}.deleted`, id);
        notifyDemo();
        return;
      }
      const { error: err, count } = await supabase().from(entity.table).delete({ count: "exact" }).eq("id", id).eq("org_id", org.id);
      if (err) throw new Error(friendly(err.message));
      // Row Level Security hides rows you may not delete: zero rows removed means no permission.
      if (count === 0) throw new Error("You don't have permission to delete this.");
      void log(`${entity.key}.deleted`, id);
      await reload();
    },
    [demo, entity, org.id, log, reload],
  );

  return { rows, loading, error, reload, create, update, remove };
}

function sorter(entity: Entity) {
  const o = entity.orderBy;
  if (!o) return () => 0;
  return (a: Row, b: Row) => {
    const x = a[o.column];
    const y = b[o.column];
    const cmp = String(x ?? "").localeCompare(String(y ?? ""), undefined, { numeric: true });
    return o.ascending ? cmp : -cmp;
  };
}

/** Options for a "ref" field: ids and a readable label from the other entity. */
export function useRefOptions(entityKey: string, labelKey: string) {
  const target = entityByKey(entityKey);
  const state = useEntityRows(target ?? ENTITIES[0]!);
  if (!target) return { options: [] as { value: string; label: string }[], loading: false };
  return { options: state.rows.map((r) => ({ value: r.id, label: String(r[labelKey] ?? r.id) })), loading: state.loading };
}

/** Counts and sums used by dashboards. Reads each table once per call. */
export function useTable(entityKey: string, enabled = true) {
  return useEntityRows(entityByKey(entityKey) ?? ENTITIES[0]!, enabled);
}
