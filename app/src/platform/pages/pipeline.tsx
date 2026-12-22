import { Plus } from "@phosphor-icons/react";
import { useMemo, useState } from "react";

import { PageHead, useToast } from "@/components/admin/ui";

import { RecordForm, useFormat } from "../crud";
import { usePlatform } from "../context";
import { entityByKey, type Row } from "../entities";
import { useTable } from "../store";

/** Deals as a board: drag a card to another stage, or open it to edit. */
export function PipelinePage() {
  const { can } = usePlatform();
  const toast = useToast();
  const format = useFormat();
  const deals = useTable("deals");
  const stages = useTable("pipeline_stages");
  const contacts = useTable("contacts");
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [preset, setPreset] = useState<Record<string, unknown>>({});
  const entity = entityByKey("deals")!;
  const canEdit = can("crm.edit");

  const columns = useMemo(() => [...stages.rows].sort((a, b) => Number(a.position) - Number(b.position)), [stages.rows]);
  const contactName = (id: unknown) => String(contacts.rows.find((c) => c.id === id)?.full_name ?? "");

  const move = async (dealId: string, stage: Row) => {
    const deal = deals.rows.find((d) => d.id === dealId);
    if (!deal || deal.stage_id === stage.id) return;
    const status = stage.kind === "won" ? "won" : stage.kind === "lost" ? "lost" : "open";
    try {
      await deals.update(dealId, { stage_id: stage.id, status });
      toast(`Moved to ${String(stage.name)}.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not move the deal.", "err");
    }
  };

  const open = deals.rows.filter((d) => d.status === "open");
  const total = (list: Row[]) => list.reduce((s, d) => s + Number(d.value), 0);

  return (
    <>
      <PageHead
        actions={
          can("crm.create") ? (
            <button className="nma-btn nma-btn--primary" onClick={() => { setPreset({}); setEditing("new"); }} type="button">
              <Plus size={18} weight="bold" /> New deal
            </button>
          ) : null
        }
        sub={`${open.length} open deals worth ${format.money(total(open))}`}
        title="Pipeline"
      />
      {deals.error ? <div className="nma-alert" role="alert">{deals.error}</div> : null}
      {deals.loading || stages.loading ? (
        <div aria-busy="true" className="nmp-skeleton nmp-skeleton--wide"><i /><i /><i /></div>
      ) : columns.length === 0 ? (
        <div className="nma-card nmp-empty"><b>No pipeline stages yet.</b><p>A default pipeline is created for each organization when the CRM is switched on.</p></div>
      ) : (
        <div className="nmp-board">
          {columns.map((stage) => {
            const list = deals.rows.filter((d) => d.stage_id === stage.id);
            return (
              <section
                className={`nmp-col ${over === stage.id ? "is-over" : ""}`}
                key={stage.id}
                onDragLeave={() => setOver(null)}
                onDragOver={(e) => { if (canEdit) { e.preventDefault(); setOver(stage.id); } }}
                onDrop={() => { setOver(null); if (dragging && canEdit) void move(dragging, stage); setDragging(null); }}
              >
                <header>
                  <h3>{String(stage.name)}</h3>
                  <small>{list.length} · {format.money(total(list))}</small>
                </header>
                <div className="nmp-col__cards">
                  {list.map((d) => (
                    <article className={`nmp-deal ${dragging === d.id ? "is-drag" : ""}`} draggable={canEdit} key={d.id} onClick={() => canEdit && setEditing(d)} onDragEnd={() => setDragging(null)} onDragStart={() => setDragging(d.id)}>
                      <b>{String(d.title)}</b>
                      <span>{contactName(d.contact_id) || "No contact"}</span>
                      <em>{format.money(d.value)}</em>
                      {d.expected_close ? <small>Close {format.date(d.expected_close)}</small> : null}
                    </article>
                  ))}
                  {list.length === 0 ? <p className="nmp-muted">Drop a deal here</p> : null}
                </div>
                {can("crm.create") ? (
                  <button className="nmp-col__add" onClick={() => { setPreset({ stage_id: stage.id, status: stage.kind === "won" ? "won" : stage.kind === "lost" ? "lost" : "open" }); setEditing("new"); }} type="button">
                    <Plus size={14} /> Add deal
                  </button>
                ) : null}
              </section>
            );
          })}
        </div>
      )}
      {editing ? (
        <RecordForm
          entity={entity}
          onClose={() => setEditing(null)}
          onSave={async (v) => { if (editing === "new") await deals.create(v); else await deals.update(editing.id, v); toast("Saved."); }}
          preset={editing === "new" ? preset : undefined}
          row={editing === "new" ? undefined : editing}
        />
      ) : null}
    </>
  );
}
