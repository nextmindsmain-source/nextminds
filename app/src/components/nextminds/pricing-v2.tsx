// Second pricing design, for comparison with pricing.tsx. Add-on cards double as the calculator,
// each with its own icon. Prices, wording and totals come from pricing.tsx so the two cannot drift apart.
import {
  AddressBook,
  CalendarCheck,
  ChartLineUp,
  ChatCircleDots,
  Check,
  Globe,
  Headset,
  Infinity as InfinityIcon,
  ListMagnifyingGlass,
  MapPin,
  Megaphone,
  Microphone,
  Phone,
  Prohibit,
  Receipt,
  Sparkle,
  Storefront,
  Tag,
  UsersThree,
  Wrench,
  type Icon,
} from "@phosphor-icons/react";
import { useState } from "react";

import { PageShell } from "./pages";
import {
  EstimateSummary,
  LISTING,
  addOns,
  aiPlans,
  included,
  money,
  monthlyExtras,
  rates,
  useEstimate,
} from "./pricing";
import { Arrow } from "./site";
import "./pricing-v2.css";

const describe = (name: string) => addOns.find(([title]) => title === name)?.[1];

const icons: Record<string, Icon> = {
  "Business Essential": Storefront,
  "Digital Advertising Hub (optional)": Megaphone,
  "No AI subscription": Prohibit,
  "AI Business Assistant — Growth": Sparkle,
  "AI Business Assistant — Unlimited": InfinityIcon,
  "Managed WordPress Hosting": Globe,
  "WhatsApp Business Connect": ChatCircleDots,
  "Local Business Phone Number": Phone,
  "Toll-Free Business Phone Number": Headset,
  "Initial setup": Wrench,
  "Local Directory Visibility": MapPin,
  "Customer & sales management": UsersThree,
  "Marketing & online presence": ChartLineUp,
  "Appointments & customer experience": CalendarCheck,
  "Commerce & administration": Receipt,
};

function Badge({ name }: { name: string }) {
  const Glyph = icons[name] ?? Tag;
  return (
    <i aria-hidden="true" className="nm-v2-icon">
      <Glyph size={24} weight="duotone" />
    </i>
  );
}

function Pick({
  name,
  text,
  price,
  per = "/ month",
  type,
  checked,
  onChange,
}: {
  name: string;
  text?: string;
  price: number;
  per?: string;
  type: "radio" | "checkbox";
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="nm-v2-pick">
      <input
        checked={checked}
        name={type === "radio" ? "ai" : undefined}
        onChange={(e) => onChange(e.target.checked)}
        type={type}
      />
      <Badge name={name} />
      <span>
        <strong>{name}</strong>
        {text ? <span>{text}</span> : null}
      </span>
      <b>
        ${price} <small>{per}</small>
      </b>
    </label>
  );
}

function Builder() {
  const estimate = useEstimate();
  const { ai, setAi, extras, setExtras, listing, setListing, monthly, initial, change } = estimate;
  const [hub, hubText] = addOns[0]!;

  return (
    <div className="nm-v2-builder">
      <form onChange={change} onSubmit={(e) => e.preventDefault()}>
        <div className="nm-v2-fixed">
          <Badge name="Business Essential" />
          <span>
            <strong>Business Essential</strong>
            <span>Access to the business tools listed here.</span>
          </span>
          <b>
            $145 <small>/ month</small>
          </b>
        </div>
        <div className="nm-v2-fixed">
          <Badge name={`${hub} (optional)`} />
          <span>
            <strong>{hub} (optional)</strong>
            <span>{hubText}</span>
          </span>
          <b>
            $0 <small>/ month</small>
          </b>
        </div>

        <fieldset>
          <legend>AI plan (choose one)</legend>
          {aiPlans.map(([name, price]) => (
            <Pick
              checked={ai === price}
              key={name}
              name={name}
              onChange={() => setAi(price)}
              price={price}
              text={describe(name)}
              type="radio"
            />
          ))}
          <p className="nm-v2-note">
            AI Business Assistant plans are alternatives, not cumulative subscriptions. Telephone
            and other usage charges may still apply.
          </p>
        </fieldset>

        <fieldset>
          <legend>Monthly services</legend>
          {monthlyExtras.map(([name, price]) => (
            <Pick
              checked={extras.includes(name)}
              key={name}
              name={name}
              onChange={(on) =>
                setExtras(on ? [...extras, name] : extras.filter((x) => x !== name))
              }
              price={price}
              text={describe(name)}
              type="checkbox"
            />
          ))}
        </fieldset>

        <fieldset>
          <legend>One-time services</legend>
          <div className="nm-v2-fixed">
            <Badge name="Initial setup" />
            <span>
              <strong>Initial setup</strong>
              <span>One-time setup fee</span>
            </span>
            <b>
              $145 <small>one-time</small>
            </b>
          </div>
          <Pick
            checked={listing}
            name="Local Directory Visibility"
            onChange={setListing}
            per="one-time"
            price={LISTING}
            text="Publish and refresh your business details across supported local directories to improve discoverability. An annual refresh is recommended, but completely optional. No automatic renewal."
            type="checkbox"
          />
        </fieldset>
      </form>

      <p aria-hidden="true" className="nm-v2-bar">
        <span>
          Monthly <b>{money(monthly)}</b>
        </span>
        <span>
          Initial <b>{money(initial)}</b>
        </span>
      </p>

      <div className="nm-v2-summary">
        <EstimateSummary estimate={estimate} />
      </div>

      <noscript>
        <p className="nm-v2-note">
          Enable JavaScript to use the interactive calculator. All prices are listed above.
        </p>
      </noscript>
    </div>
  );
}

const rateTabs: [string, Icon][] = [
  ["Usage rates", ListMagnifyingGlass],
  ["AI voice", Microphone],
  ["By quote", AddressBook],
];

function Rates() {
  const [active, setActive] = useState(0);
  return (
    <>
      <div className="nm-v2-tabs">
        {rateTabs.map(([tab, Glyph], i) => (
          <button aria-pressed={active === i} key={tab} onClick={() => setActive(i)} type="button">
            <Glyph aria-hidden size={18} weight="duotone" />
            {tab}
          </button>
        ))}
      </div>
      {rates.map(({ id, heading, intro, rows, note }, i) => (
        <div className="nm-v2-rates" hidden={active !== i} key={id}>
          {/* The first table is already named by the section heading above the tabs. */}
          {i ? <h3>{heading}</h3> : null}
          {intro ? <p>{intro}</p> : null}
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
          {note ? <p className="nm-v2-note">{note}</p> : null}
        </div>
      ))}
    </>
  );
}

export function PricingV2Page() {
  return (
    <PageShell>
      <div className="nm-v2">
        <header className="nm-v2-hero">
          <p className="nm-v2-eyebrow">One subscription. Connected tools.</p>
          <h1>Run your business. Build your next opportunity.</h1>
          <p>
            Manage customers, appointments, marketing and sales in one connected business platform.
            Add specialized services as your business grows.
          </p>
        </header>

        <section aria-labelledby="v2-essential" className="nm-v2-plan">
          <div className="nm-v2-plan__price">
            <p className="nm-v2-eyebrow">Core subscription</p>
            <h2 id="v2-essential">Business Essential</h2>
            <p className="nm-v2-figure">
              $145 <small>CAD / month</small>
            </p>
            <p>
              <strong>$145 CAD</strong> One-time setup fee
            </p>
            <a className="nm-work__btn nm-work__btn--solid" href="#build">
              Build your subscription <Arrow size={16} />
            </a>
          </div>
          <div className="nm-v2-plan__list">
            <h2>What&apos;s included</h2>
            <div>
              {included.map(([title, items]) => (
                <section key={title}>
                  <h3>
                    <Badge name={title} />
                    {title}
                  </h3>
                  <ul>
                    {items.map((item) => (
                      <li key={item}>
                        <Check aria-hidden size={16} weight="bold" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </section>

        <section className="nm-v2-block" id="build">
          <h2>Customize your business solution</h2>
          <p>
            Optional monthly services. Select the capabilities your business needs. Choose optional
            services to calculate your estimated initial payment and monthly subscription.
          </p>
          <Builder />
        </section>

        <section className="nm-v2-block" id="rates">
          <h2>Additional usage and services</h2>
          <Rates />
          <p className="nm-v2-note nm-v2-fine">
            All prices are in Canadian dollars (CAD) and exclude applicable taxes. Usage allowances,
            carrier fees, payment processing charges and other service-specific conditions apply.
            Directory updates are not continuously synchronized after the one-time service. A
            dedicated native mobile app is not included in the web customer portal.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
