import { useEffect, useState } from "react";

import { supabase } from "@/lib/supabase";
import "@/components/admin/admin.css";
import "@/platform/platform.css";

type Def = { name: string; description: string; success_message: string; fields: { label: string; name: string; kind: string; required: boolean; options: string[] }[] };

export function PublicFormPage({ formId }: { formId: string }) {
  const [def, setDef] = useState<Def | null | undefined>(undefined);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
    if (!/^[0-9a-f-]{36}$/i.test(formId)) return setDef(null);
    void supabase().rpc("public_form", { p_form: formId }).then(({ data, error }) => setDef(error ? null : (data as Def | null)));
  }, [formId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!def) return;
    const next: Record<string, string> = {};
    for (const f of def.fields) {
      const v = values[f.name];
      if (f.required && (v === undefined || v === "" || v === false)) next[f.name] = `${f.label} is required.`;
      else if (f.kind === "email" && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v))) next[f.name] = "Enter a valid email address.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setProblem("");
    const { error } = await supabase().rpc("submit_form", { p_form: formId, p_data: values });
    setBusy(false);
    if (error) return setProblem("Sorry, we couldn't send that. Please try again.");
    setSent(true);
  };

  return (
    <div className="nma-root">
      <div className="nmp-public">
        <div className="nmp-public__card">
          {def === undefined ? <p>Loading…</p> : def === null ? (
            <><h1>Form not available</h1><p className="nmp-muted">This form doesn't exist or isn't open right now.</p></>
          ) : sent ? (
            <><h1>Thank you</h1><p>{def.success_message || "Your response has been sent."}</p></>
          ) : (
            <form noValidate onSubmit={(e) => void submit(e)}>
              <h1>{def.name}</h1>
              {def.description ? <p className="nmp-muted">{def.description}</p> : null}
              {def.fields.map((f) => (
                <label className="nma-field" key={f.name}>
                  <span>{f.label}{f.required ? " *" : ""}</span>
                  {f.kind === "textarea" ? <textarea onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} rows={4} />
                    : f.kind === "select" ? <select onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}><option value="">Choose…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                    : f.kind === "checkbox" ? <input onChange={(e) => setValues({ ...values, [f.name]: e.target.checked })} type="checkbox" />
                    : f.kind === "file" ? <small className="nmp-muted">File uploads aren't available yet.</small>
                    : <input onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} type={f.kind === "phone" ? "tel" : f.kind} />}
                  {errors[f.name] ? <small className="nmp-error" role="alert">{errors[f.name]}</small> : null}
                </label>
              ))}
              {problem ? <p className="nma-formerror" role="alert">{problem}</p> : null}
              <button className="nma-btn nma-btn--primary" disabled={busy} type="submit">{busy ? "Sending…" : "Send"}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
