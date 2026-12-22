import { Copy } from "@phosphor-icons/react";

import { useToast } from "@/components/admin/ui";

import { usePlatform } from "../context";
import { useTable } from "../store";

const copy = async (text: string, ok: () => void) => {
  try {
    await navigator.clipboard.writeText(text);
    ok();
  } catch {
    window.prompt("Copy this link:", text);
  }
};

export function AppointmentsLink() {
  const { org, mode } = usePlatform();
  const toast = useToast();
  if (mode === "demo") return <span className="nmp-muted">Public booking page is live only in a real organization</span>;
  const url = `${window.location.origin}/book/${org.slug}`;
  return (
    <>
      <a className="nma-btn" href={url} rel="noreferrer" target="_blank">Open booking page</a>
      <button className="nma-btn" onClick={() => void copy(url, () => toast("Booking link copied."))} type="button"><Copy size={16} /> Copy link</button>
    </>
  );
}

export function FormsLinks() {
  const forms = useTable("forms").rows.filter((f) => f.status === "published");
  const { mode } = usePlatform();
  const toast = useToast();
  return (
    <section className="nma-card nmp-panel" style={{ marginTop: "1rem" }}>
      <h2>Share links</h2>
      {mode === "demo" ? <p>Public form links work in a real organization.</p> : forms.length === 0 ? <p>Publish a form to get its public link.</p> : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {forms.map((f) => {
            const url = `${window.location.origin}/f/${f.id}`;
            return <li key={f.id}><b style={{ color: "var(--nma-ink)" }}>{String(f.name)}</b> <button className="nma-btn" onClick={() => void copy(url, () => toast("Form link copied."))} type="button"><Copy size={14} /> Copy link</button></li>;
          })}
        </ul>
      )}
    </section>
  );
}
