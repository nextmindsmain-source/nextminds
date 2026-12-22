import { useEffect, useMemo, useState } from "react";

import { supabase } from "@/lib/supabase";
import "@/components/admin/admin.css";
import "@/platform/platform.css";

type Info = { name: string; logo_url: string | null; brand: { primary: string }; timezone: string; currency: string; services: { id: string; name: string; description: string; duration_minutes: number; price: number | null }[]; staff: string[] };
type Slot = { starts_at: string; staff_email: string | null };
type Done = { token: string; starts_at: string; service: string };

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function BookingPage({ slug }: { slug: string }) {
  const [info, setInfo] = useState<Info | null | undefined>(undefined);
  const [service, setService] = useState("");
  const [day, setDay] = useState(() => ymd(new Date()));
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [f, setF] = useState({ name: "", email: "", phone: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const [manage] = useState(() => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("manage")));
  const [managed, setManaged] = useState<"cancelled" | "moved" | null>(null);

  useEffect(() => {
    void supabase().rpc("public_booking_info", { p_org_slug: slug }).then(({ data, error }) => setInfo(error ? null : (data as Info | null)));
  }, [slug]);

  useEffect(() => {
    if (!service || !day) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads data, then stores it
    setSlots(null);
    setSlot(null);
    void supabase().rpc("available_slots", { p_org_slug: slug, p_service: service, p_day: day }).then(({ data }) => setSlots((data as Slot[] | null) ?? []));
  }, [service, day, slug]);

  const fmt = useMemo(() => new Intl.DateTimeFormat("en-CA", { dateStyle: "full", timeStyle: "short", timeZone: info?.timezone }), [info?.timezone]);
  const time = (iso: string) => new Date(iso).toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit", timeZone: info?.timezone });
  const svc = info?.services.find((s) => s.id === service);
  const style = { "--nma-accent": info?.brand?.primary ?? "#00a1d6" } as React.CSSProperties;

  const book = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!service) next.service = "Choose a service.";
    if (!slot) next.slot = "Choose a time.";
    if (!f.name.trim()) next.name = "Enter your name.";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) next.email = "Enter a valid email address.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setProblem("");
    const { data, error } = await supabase().rpc("book_appointment", { p_org_slug: slug, p_service: service, p_staff: slot!.staff_email, p_starts: slot!.starts_at, p_name: f.name, p_email: f.email, p_phone: f.phone || null, p_notes: f.notes || null });
    setBusy(false);
    if (error) return setProblem(/overlap|available|taken/i.test(error.message) ? "Sorry, that time was just taken. Please choose another." : error.message);
    setDone(data as Done);
  };

  const cancel = async () => {
    const { data } = await supabase().rpc("cancel_appointment", { p_token: manage ?? done?.token });
    if (data) setManaged("cancelled");
    else setProblem("This booking can't be cancelled any more.");
  };
  const reschedule = async () => {
    if (!slot) return setErrors({ slot: "Choose a new time." });
    const { data } = await supabase().rpc("reschedule_appointment", { p_token: manage, p_starts: slot.starts_at });
    if (data) setManaged("moved");
    else setProblem("That time can't be booked. Please choose another.");
  };

  return (
    <div className="nma-root">
      <div className="nmp-public" style={style}>
        <div className="nmp-public__card">
          {info === undefined ? <p>Loading…</p> : info === null ? (
            <><h1>Booking isn't available</h1><p className="nmp-muted">This booking page doesn't exist or isn't open right now.</p></>
          ) : managed ? (
            <><h1>{managed === "cancelled" ? "Booking cancelled" : "Booking moved"}</h1><p className="nmp-muted">{managed === "cancelled" ? "Your appointment has been cancelled." : "Your appointment has a new time."}</p></>
          ) : done ? (
            <>
              <h1>You're booked</h1>
              <p>{done.service} on {fmt.format(new Date(done.starts_at))}</p>
              <p className="nmp-muted">{info.name} will confirm shortly. Keep this link to cancel or move your booking:</p>
              <p className="nmp-code">{`${window.location.origin}/book/${slug}?manage=${done.token}`}</p>
              <button className="nma-btn" onClick={() => void cancel()} type="button">Cancel this booking</button>
              {problem ? <p className="nma-formerror" role="alert">{problem}</p> : null}
            </>
          ) : (
            <form noValidate onSubmit={(e) => void (manage ? e.preventDefault() : book(e))}>
              <h1>{manage ? "Change your booking" : `Book with ${info.name}`}</h1>
              {manage ? (
                <p className="nmp-muted">Pick a new time to move your booking, or cancel it.</p>
              ) : (
                <label className="nma-field"><span>Service</span>
                  <select onChange={(e) => setService(e.target.value)} value={service}>
                    <option value="">Choose a service…</option>
                    {info.services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.duration_minutes} min)</option>)}
                  </select>
                  {errors.service ? <small className="nmp-error">{errors.service}</small> : null}
                </label>
              )}
              {svc?.description ? <p className="nmp-muted">{svc.description}</p> : null}
              {manage && !service ? (
                <label className="nma-field"><span>Service</span><select onChange={(e) => setService(e.target.value)} value={service}><option value="">Choose the same service…</option>{info.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
              ) : null}
              <label className="nma-field"><span>Day</span><input min={ymd(new Date())} onChange={(e) => setDay(e.target.value)} type="date" value={day} /></label>
              {service ? (
                slots === null ? <p className="nmp-muted">Finding times…</p> : slots.length === 0 ? <p className="nmp-muted">No times free that day. Try another day.</p> : (
                  <div className="nmp-slots" role="radiogroup" aria-label="Available times">
                    {slots.map((s) => <button aria-checked={slot === s} className={slot === s ? "is-on" : ""} key={`${s.starts_at}${s.staff_email}`} onClick={() => setSlot(s)} role="radio" type="button">{time(s.starts_at)}</button>)}
                  </div>
                )
              ) : null}
              {errors.slot ? <small className="nmp-error">{errors.slot}</small> : null}
              {manage ? (
                <div className="nma-modal__actions"><button className="nma-btn" onClick={() => void cancel()} type="button">Cancel booking</button><button className="nma-btn nma-btn--primary" onClick={() => void reschedule()} type="button">Move to this time</button></div>
              ) : (
                <>
                  <label className="nma-field"><span>Your name *</span><input autoComplete="name" onChange={(e) => setF({ ...f, name: e.target.value })} value={f.name} />{errors.name ? <small className="nmp-error">{errors.name}</small> : null}</label>
                  <label className="nma-field"><span>Email *</span><input autoComplete="email" onChange={(e) => setF({ ...f, email: e.target.value })} type="email" value={f.email} />{errors.email ? <small className="nmp-error">{errors.email}</small> : null}</label>
                  <label className="nma-field"><span>Phone</span><input autoComplete="tel" onChange={(e) => setF({ ...f, phone: e.target.value })} type="tel" value={f.phone} /></label>
                  <label className="nma-field"><span>Anything we should know?</span><textarea onChange={(e) => setF({ ...f, notes: e.target.value })} rows={3} value={f.notes} /></label>
                  <button className="nma-btn nma-btn--primary" disabled={busy} type="submit">{busy ? "Booking…" : "Book appointment"}</button>
                </>
              )}
              {problem ? <p className="nma-formerror" role="alert">{problem}</p> : null}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
