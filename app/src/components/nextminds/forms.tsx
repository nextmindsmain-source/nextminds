import { useEffect, useState } from "react";

import type { FormEvent, ReactNode } from "react";

import { trackEvent } from "@/components/analytics/tracker";
import { supabase } from "@/lib/supabase";

import { Arrow, EMAIL } from "./site";

type State = "idle" | "sending" | "sent" | "error";
type Row = { name: string; email: string; phone: string | null; service: string | null; message: string };

/** Saves to the same `enquiries` table the admin dashboard reads. */
function useEnquiry(toRow: (get: (key: string) => string) => Row, event: string) {
  const [state, setState] = useState<State>("idle");
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const get = (key: string) => String(data.get(key) ?? "").trim();
    if (get("hp_trap_field")) {
      // Honeypot field filled in: a bot. Pretend it worked.
      setState("sent");
      return;
    }
    setState("sending");
    const row = toRow(get);
    const { error } = await supabase()
      .from("enquiries")
      .insert({
        name: row.name.slice(0, 120),
        email: row.email.slice(0, 200),
        phone: row.phone?.slice(0, 40) || null,
        service: row.service?.slice(0, 120) || null,
        message: row.message.slice(0, 5000),
      });
    if (error) {
      setState("error");
      return;
    }
    form.reset();
    trackEvent("message", event);
    setState("sent");
  };
  return { state, onSubmit };
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label>
      <span>{label}</span>
      {children}
    </label>
  );
}

function Shell({
  state,
  onSubmit,
  submit,
  success,
  children,
}: ReturnType<typeof useEnquiry> & { submit: string; success: ReactNode; children: ReactNode }) {
  // The confirmation replaces the form, and only after the database accepted the entry.
  if (state === "sent") {
    return (
      <div className="nm-form nm-form--done" role="status">
        {success}
      </div>
    );
  }
  return (
    <form className="nm-form" onSubmit={onSubmit}>
      <input aria-hidden="true" autoComplete="off" className="nm-form__hp" name="hp_trap_field" tabIndex={-1} type="text" />
      {children}
      <button className="nm-work__btn nm-work__btn--solid nm-form__submit" disabled={state === "sending"} type="submit">
        {state === "sending" ? "Sending..." : submit} <Arrow size={16} />
      </button>
      {state === "error" ? (
        <p className="nm-form__note" role="alert">
          Something went wrong. Please try again or write to {EMAIL}.
        </p>
      ) : null}
    </form>
  );
}

const interests = [
  "NEXTMINDS Business Suite",
  "NEXTMINDS Real Estate Platform",
  "AI & Business Automation",
  "Learning Solutions",
  "Real Estate Solutions",
  "Digital Marketing",
  "Web Design & Landing Pages",
  "Creative Media & Multimedia Production",
  "Custom Software Development",
  "General inquiry",
];

export function InquiryForm({ success }: { success: ReactNode }) {
  const form = useEnquiry(
    (get) => ({
      name: get("name"),
      email: get("email"),
      phone: get("phone"),
      service: get("solution"),
      message: (get("business") ? `Business name: ${get("business")}\n\n` : "") + get("message"),
    }),
    "Contact form sent",
  );
  return (
    <Shell {...form} submit="Send Inquiry" success={success}>
      <div className="nm-form__row">
        <Field label="Name">
          <input autoComplete="name" name="name" required type="text" />
        </Field>
        <Field label="Email">
          <input autoComplete="email" name="email" required type="email" />
        </Field>
      </div>
      <div className="nm-form__row">
        <Field label="Business name (optional)">
          <input autoComplete="organization" name="business" type="text" />
        </Field>
        <Field label="Phone (optional)">
          <input autoComplete="tel" name="phone" type="tel" />
        </Field>
      </div>
      <Field label="Interested solution">
        <select defaultValue="" name="solution">
          <option value="">Select a solution</option>
          {interests.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </Field>
      <Field label="Message">
        <textarea name="message" required rows={6} />
      </Field>
      {/* Link "Privacy Policy" here once that page exists. */}
      <p className="nm-form__note">We use your details to respond to your inquiry.</p>
    </Shell>
  );
}

const products: Record<string, string> = {
  "business-suite": "NEXTMINDS Business Suite",
  "real-estate-platform": "NEXTMINDS Real Estate Platform",
};

const industries = [
  "Solopreneur / independent professional",
  "Small business",
  "Trades and home services",
  "Contractor / construction",
  "Real estate",
  "Education and learning",
  "Other",
];

export function EarlyAccessForm({ success }: { success: ReactNode }) {
  const [product, setProduct] = useState("");
  // Preselect the product the visitor came from. Read after mount so server and client markup match.
  useEffect(() => {
    setProduct(products[new URLSearchParams(window.location.search).get("product") ?? ""] ?? "");
  }, []);
  const form = useEnquiry(
    (get) => ({
      name: get("name"),
      email: get("email"),
      phone: null,
      service: `Early access: ${get("product")}`,
      message: [
        `Business name: ${get("business") || "-"}`,
        `Industry: ${get("industry")}`,
        `Business size: ${get("size") || "-"}`,
        `Marketing consent: ${get("consent") ? "yes" : "no"}`,
        `Goal: ${get("goal") || "-"}`,
      ].join("\n"),
    }),
    "Early access registration",
  );
  return (
    <Shell {...form} submit="Register for Early Access" success={success}>
      <div className="nm-form__row">
        <Field label="Name">
          <input autoComplete="name" name="name" required type="text" />
        </Field>
        <Field label="Business name (optional)">
          <input autoComplete="organization" name="business" type="text" />
        </Field>
      </div>
      <div className="nm-form__row">
        <Field label="Email">
          <input autoComplete="email" name="email" required type="email" />
        </Field>
        <Field label="Industry">
          <select defaultValue="" name="industry" required>
            <option disabled value="">
              Select your industry
            </option>
            {industries.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="nm-form__row">
        <Field label="Business size (optional)">
          <select defaultValue="" name="size">
            <option value="">Select a size</option>
            {["Just me", "2–10", "11–50", "More than 50"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="Product of interest">
          <select name="product" onChange={(e) => setProduct(e.target.value)} required value={product}>
            <option disabled value="">
              Select a product
            </option>
            {Object.values(products).map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="What would you like to accomplish? (optional)">
        <textarea name="goal" rows={4} />
      </Field>
      <label className="nm-form__check">
        <input name="consent" type="checkbox" />
        <span>
          I agree to receive relevant NEXTMINDS product updates and marketing communications. I can unsubscribe at any time.
        </span>
      </label>
    </Shell>
  );
}
