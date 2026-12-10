// Approved pricing from Carlos (nextminds-pricing-for-cyryl.html). Keep wording, prices and
// conditions as supplied; all prices are CAD before taxes. The calculator is an estimate only.
import { Check } from "@phosphor-icons/react";
import { useRef, useState } from "react";

import { Kinetic } from "./fx";
import { PageShell } from "./pages";
import { Arrow, Rise } from "./site";
import "./pricing.css";

const BASE = 145;
const SETUP = 145;

export const included: [string, string[]][] = [
  [
    "Customer & sales management",
    [
      "Customer relationships & contacts (CRM)",
      "Lead tracking & sales pipelines",
      "Task tracking & business reporting",
      "Central customer messaging inbox",
    ],
  ],
  [
    "Marketing & online presence",
    [
      "Landing pages & lead conversion funnels",
      "Blog & article publishing",
      "Social media content planner & publishing",
      "Social content review & approval",
      "Email campaigns & marketing tools",
      "Custom forms, surveys & quizzes",
      "Google reviews & online reputation",
    ],
  ],
  [
    "Appointments & customer experience",
    [
      "Online booking & appointment calendars",
      "Your branded, mobile-friendly customer portal",
      "Online community spaces",
    ],
  ],
  [
    "Commerce & administration",
    [
      "Quotes, estimates & invoices",
      "Online payment collection",
      "Online storefront",
      "Digital documents & contracts",
    ],
  ],
];

export const addOns: [string, string, number][] = [
  [
    "Digital Advertising Hub",
    "Create and manage online ad campaigns in one place. Advertising spend is separate.",
    0,
  ],
  [
    "AI Business Assistant — Growth",
    "AI-powered customer chat, voice assistance and content creation with monthly allowances.",
    95,
  ],
  [
    "AI Business Assistant — Unlimited",
    "Higher-volume AI chat, voice and content tools, subject to fair-use limits and applicable plan allowances.",
    185,
  ],
  ["Managed WordPress Hosting", "Managed hosting for one WordPress website.", 19],
  [
    "WhatsApp Business Connect",
    "WhatsApp communications and automation. Messaging usage is additional.",
    19,
  ],
  [
    "Local Business Phone Number",
    "Canadian business telephone number. Calls and messages are billed separately.",
    4,
  ],
  [
    "Toll-Free Business Phone Number",
    "Business toll-free number. Calls and messages are billed separately.",
    7,
  ],
];

type Rate = [service: string, price: string, per: string];

export const rates: { id: string; heading: string; intro?: string; rows: Rate[]; note?: string }[] = [
  {
    id: "usage",
    heading: "Additional usage and services",
    intro: "Usage-based rates are separate from monthly subscription fees.",
    rows: [
      ["Email Campaign Delivery", "$2.00", "1,000 emails"],
      ["Email Address Verification", "$5.00", "1,000 addresses"],
      ["Business SMS", "$15.00", "1,000 segments"],
      ["Business Multimedia Messaging (outbound MMS)", "$45.00", "1,000 segments"],
      ["Outgoing Business Calls", "$0.0330", "minute"],
      ["Incoming Business Calls", "$0.0250", "minute"],
      ["Voice Call Recording", "$0.0050", "minute"],
      ["Voice-to-Text Transcription", "$0.0470", "minute"],
      ["Advanced Automation Actions", "$19.00", "1,000 executions"],
      ["Email Sender Warm-up¹", "$2.45", "1,000 emails"],
    ],
    note: "SMS and MMS carrier fees are additional. Telephone rates are standard starting rates and vary with destination and routing. ¹ Combined warm-up and email delivery rate applies from January 1, 2027.",
  },
  {
    id: "ai-voice",
    heading: "Pay-as-you-go AI voice",
    rows: [
      ["AI Voice — Standard", "$0.1200", "minute"],
      ["AI Voice — Expressive (ElevenLabs)", "$0.1500", "minute"],
      ["AI Voice — Live Conversation (Gemini)", "$0.1900", "minute"],
      ["AI Voice — Live Conversation (OpenAI)", "$0.2286", "minute"],
      ["AI Voice — Advanced Realtime (OpenAI)", "By quote", "minute"],
    ],
    note: "Standard and ElevenLabs AI voice rates exclude model tokens and telephone charges. Speech-to-speech rates also exclude telephone charges. Applicable plan allowances are taken into account.",
  },
  {
    id: "by-quote",
    heading: "Services priced individually",
    rows: [
      ["Domain Name Registration & Renewal", "By quote", "year"],
      ["WhatsApp Message Delivery", "By quote", "usage"],
      ["AI Customer Chat — Pay as You Go", "By quote", "usage"],
      ["Advanced AI Model Usage", "By quote", "usage"],
      ["AI Writing & Visual Content Generation", "By quote", "usage"],
    ],
  },
];

export const aiPlans: [string, number][] = [
  ["No AI subscription", 0],
  ["AI Business Assistant — Growth", 95],
  ["AI Business Assistant — Unlimited", 185],
];

export const monthlyExtras: [string, number][] = [
  ["Managed WordPress Hosting", 19],
  ["WhatsApp Business Connect", 19],
  ["Local Business Phone Number", 4],
  ["Toll-Free Business Phone Number", 7],
];

export const LISTING = 85;

export const money = (n: number) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    currencyDisplay: "narrowSymbol",
  }).format(n);

/** Estimate state and totals, shared by both pricing designs. */
export function useEstimate() {
  const [ai, setAi] = useState(0);
  const [extras, setExtras] = useState<string[]>([]);
  const [listing, setListing] = useState(false);
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);

  const chosen = [
    ...aiPlans.slice(1).filter(([, price]) => price === ai),
    ...monthlyExtras.filter(([name]) => extras.includes(name)),
  ];
  const monthly = BASE + chosen.reduce((sum, [, price]) => sum + price, 0);
  const oneTime = SETUP + (listing ? LISTING : 0);
  const initial = monthly + oneTime;

  const change = () => {
    setStatus("");
    setManual("");
  };

  const copy = async () => {
    const text = [
      "NEXTMINDS — Subscription estimate",
      `Business Essential: ${money(BASE)}/month`,
      ...chosen.map(([name, price]) => `${name}: ${money(price)}/month`),
      `Initial setup: ${money(SETUP)} one-time`,
      ...(listing ? [`Local Directory Visibility: ${money(LISTING)} one-time`] : []),
      `Monthly subscription: ${money(monthly)}`,
      `One-time charges: ${money(oneTime)}`,
      `Total initial payment: ${money(initial)}`,
      "All prices CAD, excluding taxes and usage-based charges.",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Estimate copied.");
    } catch {
      setManual(text);
      setStatus("Select and copy the estimate below.");
      requestAnimationFrame(() => field.current?.select());
    }
  };

  return {
    ai,
    setAi,
    extras,
    setExtras,
    listing,
    setListing,
    status,
    manual,
    field,
    monthly,
    oneTime,
    initial,
    change,
    copy,
  };
}

export function EstimateSummary({ estimate }: { estimate: ReturnType<typeof useEstimate> }) {
  const { monthly, oneTime, initial, status, manual, field, copy } = estimate;
  return (
    <aside className="nm-calc__total">
      <p className="nm-label">Your subscription estimate</p>
      <dl>
        <div>
          <dt>Monthly subscription</dt>
          <dd>{money(monthly)}</dd>
        </div>
        <div>
          <dt>One-time charges</dt>
          <dd>{money(oneTime)}</dd>
        </div>
      </dl>
      <p>Total initial payment (CAD)</p>
      <output aria-live="polite" className="nm-price__figure">
        {money(initial)}
      </output>
      <p>Excludes applicable taxes and usage-based charges.</p>
      <button className="nm-work__btn nm-work__btn--solid" onClick={copy} type="button">
        Copy subscription estimate
      </button>
      <p className="nm-calc__status" role="status">
        {status}
      </p>
      {manual ? (
        <textarea aria-label="Subscription estimate for manual copying" readOnly ref={field} value={manual} />
      ) : null}
      <a className="nm-work__btn nm-work__btn--ghost" href="/contact#inquiry">
        Discuss Your Options
      </a>
    </aside>
  );
}

function Calculator() {
  const estimate = useEstimate();
  const { ai, setAi, extras, setExtras, listing, setListing, monthly, initial, change } = estimate;

  return (
    <div className="nm-calc">
      <form className="nm-calc__form" onChange={change} onSubmit={(e) => e.preventDefault()}>
        <fieldset>
          <legend>Monthly services</legend>
          <div className="nm-choice">
            <span>Business Essential</span>
            <strong>$145 / month</strong>
          </div>
          <div className="nm-choice">
            <span>Digital Advertising Hub (optional)</span>
            <strong>Free</strong>
          </div>
          <fieldset>
            <legend>AI plan (choose one)</legend>
            {aiPlans.map(([name, price]) => (
              <label className="nm-choice" key={name}>
                <input
                  checked={ai === price}
                  name="ai"
                  onChange={() => setAi(price)}
                  type="radio"
                />
                <span>{name}</span>
                <strong>{price ? `+$${price}` : "$0"}</strong>
              </label>
            ))}
          </fieldset>
          {monthlyExtras.map(([name, price]) => (
            <label className="nm-choice" key={name}>
              <input
                checked={extras.includes(name)}
                onChange={(e) =>
                  setExtras(e.target.checked ? [...extras, name] : extras.filter((x) => x !== name))
                }
                type="checkbox"
              />
              <span>{name}</span>
              <strong>+${price}</strong>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>One-time services</legend>
          <div className="nm-choice">
            <span>Initial setup</span>
            <strong>$145</strong>
          </div>
          <label className="nm-choice">
            <input
              checked={listing}
              onChange={(e) => setListing(e.target.checked)}
              type="checkbox"
            />
            <span>Local Directory Visibility</span>
            <strong>+$85</strong>
          </label>
        </fieldset>
      </form>

      {/* Phones: the totals stay in view while choices are made above them. */}
      <p aria-hidden="true" className="nm-calc__bar">
        <span>
          Monthly <b>{money(monthly)}</b>
        </span>
        <span>
          Initial <b>{money(initial)}</b>
        </span>
      </p>

      <EstimateSummary estimate={estimate} />
      <noscript>
        <p className="nm-price__note">
          Enable JavaScript to use the interactive calculator. All prices are listed above.
        </p>
      </noscript>
    </div>
  );
}

export function PricingPage() {
  return (
    <PageShell>
      <div className="nm-price">
        <header className="nm-price-hero">
          <div className="nm-wrap">
            <div>
              <p className="nm-label">One subscription. Connected tools.</p>
              <Kinetic
                as="h1"
                className="nm-pg-hero__title"
                text="Run your business. Build your next opportunity."
              />
              <p className="nm-pg-hero__lead">
                Manage customers, appointments, marketing and sales in one connected business
                platform. Add specialized services as your business grows.
              </p>
              <div className="nm-actions nm-pg__actions">
                <a className="nm-work__btn nm-work__btn--solid" href="#calculator">
                  Build your subscription <Arrow size={16} />
                </a>
                <a className="nm-work__btn nm-work__btn--ghost" href="#included">
                  What&apos;s included
                </a>
              </div>
            </div>
            <section aria-labelledby="essential" className="nm-plan">
              <p className="nm-label">Core subscription</p>
              <h2 id="essential">Business Essential</h2>
              <p className="nm-price__figure">
                $145 <small>CAD / month</small>
              </p>
              <p>Access to the business tools listed here.</p>
              <div>
                <strong>$145 CAD</strong>
                <p>One-time setup fee</p>
              </div>
            </section>
          </div>
        </header>

        <nav aria-label="Pricing sections" className="nm-jump">
          <a href="#included">Included</a>
          <a href="#add-ons">Add-ons</a>
          <a href="#usage">Usage rates</a>
          <a href="#ai-voice">AI voice</a>
          <a href="#by-quote">By quote</a>
          <a href="#calculator">Calculator</a>
        </nav>

        <section className="nm-section" id="included">
          <div className="nm-wrap">
            <Kinetic className="nm-pg__title" text="What's included" />
            <div className="nm-included">
              {included.map(([title, items], i) => (
                <Rise className="nm-price__card" delay={i * 70} key={title}>
                  <h3>{title}</h3>
                  <ul>
                    {items.map((item) => (
                      <li key={item}>
                        <Check aria-hidden size={18} weight="bold" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </Rise>
              ))}
            </div>
          </div>
        </section>

        <section className="nm-section nm-section--deep" id="add-ons">
          <div className="nm-wrap">
            <Kinetic className="nm-pg__title" text="Customize your business solution" />
            <p className="nm-body">
              Optional monthly services. Select the capabilities your business needs.
            </p>
            <ul className="nm-addons">
              {addOns.map(([title, text, price]) => (
                <li className="nm-price__card" key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <b>
                    ${price} <small>/ month</small>
                  </b>
                </li>
              ))}
            </ul>
            <p className="nm-price__note">
              AI Business Assistant plans are alternatives, not cumulative subscriptions. Telephone
              and other usage charges may still apply.
            </p>

            <h2 className="nm-price__sub">One-time services</h2>
            <div className="nm-price__card nm-onetime">
              <div>
                <h3>Local Directory Visibility</h3>
                <p>
                  Publish and refresh your business details across supported local directories to
                  improve discoverability. An annual refresh is recommended, but completely
                  optional. No automatic renewal.
                </p>
              </div>
              <b>
                $85 <small>one-time</small>
              </b>
            </div>
          </div>
        </section>

        {rates.map(({ id, heading, intro, rows, note }) => (
          <section className="nm-section nm-rates" id={id} key={id}>
            <div className="nm-wrap">
              <div>
                <Kinetic className="nm-pg__title" text={heading} />
                {intro ? <p className="nm-body">{intro}</p> : null}
              </div>
              <div>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Service</th>
                      <th scope="col">Price (CAD)</th>
                      <th scope="col">Per</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(([service, price, per]) => (
                      <tr key={service}>
                        <td>{service}</td>
                        <td>{price}</td>
                        <td>{per}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {note ? <p className="nm-price__note">{note}</p> : null}
              </div>
            </div>
          </section>
        ))}

        <section className="nm-section nm-section--deep" id="calculator">
          <div className="nm-wrap">
            <Kinetic className="nm-pg__title" text="Build your subscription" />
            <p className="nm-body">
              Choose optional services to calculate your estimated initial payment and monthly
              subscription.
            </p>
            <Calculator />
            <p className="nm-price__note nm-price__fine">
              All prices are in Canadian dollars (CAD) and exclude applicable taxes. Usage
              allowances, carrier fees, payment processing charges and other service-specific
              conditions apply. Directory updates are not continuously synchronized after the
              one-time service. A dedicated native mobile app is not included in the web customer
              portal.
            </p>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
