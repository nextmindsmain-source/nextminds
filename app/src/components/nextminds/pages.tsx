// One cinematic template for every booklet page. The wording lives in page-copy.ts.
import { Check, EnvelopeSimple, MapPin, PhoneCall } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import type { ReactNode } from "react";

import { SITE_URL, abs, breadcrumbs, organization, pageHead } from "../../lib/seo";
import { Dashboard, Kinetic, LearningPath, NeuralField, tilt } from "./fx";
import { EarlyAccessForm, InquiryForm } from "./forms";
import { cardImages, heroImage, sectionImages } from "./page-art";
import { pageCopy, type PageCopy, type Section } from "./page-copy";
import { buttonHref } from "./page-links";
import { Arrow, EMAIL, Footer, Nav, PHONE, Rise } from "./site";
import { SmoothScroll } from "./smooth-scroll";
import "./site.css";
import "./home.css";
import "./pages.css";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <Nav />
      <main className="nm-page">{children}</main>
      <Footer />
    </>
  );
}

export const findPage = (slug: string) => pageCopy.find((page) => page.slug === slug);

export function bookletHead(slug: string) {
  const page = findPage(slug);
  if (!page) return {};
  const path = `/${slug}`;
  return pageHead({
    title: page.title,
    description: page.description,
    path,
    jsonLd: [
      {
        "@type": slug === "contact" ? "ContactPage" : "WebPage",
        "@id": `${SITE_URL}${path}#page`,
        name: page.name,
        url: abs(path),
        about: { "@id": `${SITE_URL}/#organization` },
      },
      organization,
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: page.name, path },
      ]),
    ],
  });
}

// Code-drawn artwork for sections that explain how something works, keyed by page and section label.
const drawings: Record<string, Record<string, { art: () => ReactNode; note?: string }>> = {
  "business-suite": { Benefits: { art: Dashboard, note: "Illustration" } },
  "ai-automation": { Integration: { art: NeuralField } },
  "learning-solutions": { Method: { art: LearningPath } },
  creator: { Benefits: { art: LearningPath } },
};

// Pages the booklet gives no button to, reached from the card that describes them.
const cardPages: Record<string, Record<string, string>> = {
  "learning-solutions": { "Corporate training": "/corporate-training" },
};

// Sections written as a run of short sentences, shown as a checklist to make them easy to scan.
const sentenceLists: Record<string, string> = {
  "ai-receptionist": "Capabilities",
  "ai-chatbot": "Capabilities",
  "ai-customer-service": "Capabilities",
  "ai-appointment-booking": "Capabilities",
  creator: "Benefits",
  solopreneurs: "Needs",
  "small-business": "Needs",
  trades: "Needs",
  contractors: "Needs",
  "real-estate-industry": "Needs",
  education: "Needs",
};

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function Button({ label, href, ghost }: { label: string; href: string; ghost?: boolean }) {
  const external = href.startsWith("http");
  return (
    <a
      className={`nm-work__btn nm-work__btn--${ghost ? "ghost" : "solid"}`}
      href={href}
      rel={external ? "noreferrer" : undefined}
      target={external ? "_blank" : undefined}
    >
      {label} {ghost ? null : <Arrow size={16} />}
    </a>
  );
}

function Buttons({ labels, page }: { labels: string[]; page: string }) {
  const shown = labels.flatMap((label) => {
    const href = buttonHref(label, page);
    return href ? [{ label, href }] : [];
  });
  if (!shown.length) return null;
  return (
    <div className="nm-actions nm-pg__actions">
      {shown.map(({ label, href }, i) => (
        <Button ghost={i > 0} href={href} key={label} label={label} />
      ))}
    </div>
  );
}

/** Film-poster opening: the headline on the left, the page's picture bleeding off the right. */
function Opening({ page }: { page: PageCopy }) {
  const hero = page.sections[0]!;
  return (
    <header className="nm-pg-hero">
      <div aria-hidden="true" className="nm-pg-hero__picture">
        <img alt="" fetchPriority="high" src={heroImage(page.slug)} />
      </div>
      <div className="nm-wrap">
        <nav aria-label="Breadcrumb" className="nm-crumbs">
          <Link to="/">Home</Link>
          <span>/</span>
          <b>{page.name}</b>
        </nav>
        <Kinetic as="h1" className="nm-pg-hero__title" text={hero.heading} />
        {hero.text.map((line) => (
          <p className="nm-pg-hero__lead" key={line}>
            {line}
          </p>
        ))}
        <Buttons labels={hero.buttons} page={page.slug} />
      </div>
    </header>
  );
}

const pair = /^(.{2,60}?)(?: — |: )(.+)$/;

function Cards({ items, buttons, page }: { items: [string, string][]; buttons: string[]; page: string }) {
  return (
    <ul className={`nm-pg-cards ${items.length === 2 || items.length === 4 ? "nm-pg-cards--two" : ""}`}>
      {items.map(([title, text], i) => {
        const own = cardPages[page]?.[title];
        const linkLabel = own ? `Explore ${title.replace(/\b\w/g, (c) => c.toUpperCase())}` : buttons[i];
        const href = own ?? (buttons[i] ? buttonHref(buttons[i]!, page) : null);
        return (
          <Rise as="li" delay={(i % 3) * 90} key={title}>
            <div className="nm-glow-card" id={slugify(title)} {...tilt}>
              {cardImages[title] ? (
                <img alt="" className="nm-pg-cards__image" loading="lazy" src={cardImages[title]} />
              ) : null}
              <small aria-hidden="true">{String(i + 1).padStart(2, "0")}</small>
              <h3>{title}</h3>
              <p>{text}</p>
              {href ? (
                <a className="nm-pg-cards__link" href={href}>
                  {linkLabel} <Arrow size={16} />
                </a>
              ) : null}
            </div>
          </Rise>
        );
      })}
    </ul>
  );
}

/** Picks a layout from the shape of the copy: FAQ, timeline, cards, checklist or prose. */
function Body({ section, page }: { section: Section; page: string }) {
  const { label, text, buttons } = section;

  if (label === "FAQ") {
    return (
      <div className="nm-pg-faq">
        {text.map((line) => {
          const cut = line.indexOf("? ") + 1;
          return (
            <details key={line}>
              <summary>{line.slice(0, cut)}</summary>
              <p>{line.slice(cut + 1)}</p>
            </details>
          );
        })}
      </div>
    );
  }

  if (label === "History") {
    return (
      <ol className="nm-pg-timeline">
        {text.map((line) => {
          const [when, ...what] = line.split(" — ");
          return (
            <Rise as="li" key={line}>
              <b>{when}</b>
              <p>{what.join(" — ")}</p>
            </Rise>
          );
        })}
      </ol>
    );
  }

  const items = (line: string) => {
    if (line.includes(" • ")) return line.split(" • ");
    return sentenceLists[page] === label ? line.split(/(?<=\.) /) : null;
  };

  const cards: [string, string][] = [];
  const rest: string[] = [];
  for (const line of text) {
    const match = line.match(pair);
    if (match) cards.push([match[1]!, match[2]!]);
    else rest.push(line);
  }

  if (cards.length >= 2) {
    const perCard = buttons.length === cards.length;
    return (
      <>
        <Cards buttons={perCard ? buttons : []} items={cards} page={page} />
        {rest.map((line) => (
          <p className="nm-body nm-pg__note" key={line}>
            {line}
          </p>
        ))}
        {perCard ? null : <Buttons labels={buttons} page={page} />}
      </>
    );
  }

  return (
    <>
      {text.map((line) => {
        const list = items(line);
        return list ? (
          <ul className="nm-pg-list" key={line}>
            {list.map((item) => (
              <li key={item}>
                <Check aria-hidden size={20} weight="bold" />
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="nm-pg__prose" key={line}>
            {line}
          </p>
        );
      })}
      <Buttons labels={buttons} page={page} />
    </>
  );
}

function Closing({ section, page }: { section: Section; page: string }) {
  return (
    <section className="nm-section nm-section--contact">
      <div className="nm-cta">
        <div aria-hidden="true" className="nm-cta__grid" />
        <div aria-hidden="true" className="nm-cta__orb nm-cta__orb--a" />
        <div aria-hidden="true" className="nm-cta__orb nm-cta__orb--b" />
        <Rise className="nm-cta__inner">
          <h2 className="nm-cta__title">{section.heading}</h2>
          {section.text.map((line) => (
            <p className="nm-cta__lede" key={line}>
              {line}
            </p>
          ))}
          <Buttons labels={section.buttons} page={page} />
        </Rise>
      </div>
    </section>
  );
}

// Illustrative images, labelled as concepts. Replace with authorized projects when supplied.
const samples = [
  { filter: "Websites", image: "e-commerce" },
  { filter: "Commercial video", image: "media" },
  { filter: "Real estate media", image: "real-estate" },
  { filter: "Photography", image: "portraiture" },
  { filter: "AI-generated media", image: "creative" },
  { filter: "Websites", image: "web" },
  { filter: "Learning content", image: "online-education" },
];

function Gallery({ filters }: { filters: string[] }) {
  const [active, setActive] = useState("All");
  // Categories with nothing to show yet are left out rather than opening an empty grid.
  const used = filters.filter((f) => f === "All" || samples.some((s) => s.filter === f));
  return (
    <>
      <div className="nm-pg-filters">
        {used.map((filter) => (
          <button aria-pressed={active === filter} key={filter} onClick={() => setActive(filter)} type="button">
            {filter}
          </button>
        ))}
      </div>
      <ul className="nm-pg-gallery">
        {samples
          .filter((s) => active === "All" || s.filter === active)
          .map(({ filter, image }) => (
            <li key={image}>
              <img alt={`${filter} concept sample`} loading="lazy" src={`/assets/services/${image}.jpg`} />
              <span>
                <b>{filter}</b>
                <small>Concept sample</small>
              </span>
            </li>
          ))}
      </ul>
    </>
  );
}

function ContactDetails({ section }: { section: Section }) {
  const area = section.text[section.text.length - 1];
  return (
    <>
      <div className="nm-pg-contact">
        <a className="nm-infocard" href={`mailto:${EMAIL}`}>
          <EnvelopeSimple aria-hidden size={28} weight="duotone" />
          <span>
            <small>Email</small>
            <b>{EMAIL}</b>
          </span>
        </a>
        <a className="nm-infocard" href="tel:+12896901777">
          <PhoneCall aria-hidden size={28} weight="duotone" />
          <span>
            <small>Phone</small>
            <b>{PHONE}</b>
          </span>
        </a>
        <div className="nm-infocard">
          <MapPin aria-hidden size={28} weight="duotone" />
          <span>
            <small>Location</small>
            <b>Niagara, Ontario, Canada</b>
          </span>
        </div>
      </div>
      <p className="nm-body nm-pg__note">{area}</p>
    </>
  );
}

export function BookletPage({ slug }: { slug: string }) {
  const page = findPage(slug);
  if (!page) return null;
  const confirmation = page.sections.find((s) => s.label === "Confirmation");
  const success = confirmation ? (
    <>
      <h3>{confirmation.heading}</h3>
      {confirmation.text.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <Buttons labels={confirmation.buttons} page={slug} />
    </>
  ) : null;
  const sections = page.sections.slice(1).filter((s) => s.label !== "Confirmation");
  let pictures = 0;

  return (
    <PageShell>
      <Opening page={page} />
      {sections.map((section, i) => {
        if (section.label === "CTA" || section.label === "Early access") {
          return <Closing key={section.heading} page={slug} section={section} />;
        }
        const { label, heading } = section;
        const isForm = label === "Form" || label === "Inquiry form";
        const id = isForm ? (label === "Form" ? "register" : "inquiry") : label === "Team" ? "team" : `section-${i + 1}`;
        let body: ReactNode;
        if (label === "Form") body = <EarlyAccessForm success={success} />;
        else if (label === "Inquiry form") body = <InquiryForm success={success} />;
        else if (label === "Gallery filter copy") body = <Gallery filters={section.text[0]!.split(" • ")} />;
        else if (label === "Contact details") body = <ContactDetails section={section} />;
        else body = <Body page={slug} section={section} />;

        const image = sectionImages[slug]?.[label];
        const drawing = drawings[slug]?.[label];
        // Card grids, timelines and galleries take the full width; everything else sits beside its heading.
        const wide =
          label === "Gallery filter copy" ||
          label === "Contact details" ||
          label === "History" ||
          section.text.filter((line) => pair.test(line)).length >= 2;
        const layout = image || drawing ? "media" : isForm ? "form" : wide ? "wide" : "editorial";
        const flip = layout === "media" && pictures++ % 2 === 1;
        const title = (
          <>
            {label === "Upcoming" ? <p className="nm-label">Upcoming</p> : null}
            <Kinetic className="nm-pg__title" text={heading} />
          </>
        );

        return (
          <section className={`nm-section nm-pg ${i % 2 ? "" : "nm-section--deep"}`} id={id} key={heading}>
            <div className={`nm-wrap nm-pg--${layout} ${flip ? "is-flipped" : ""}`}>
              {layout === "media" ? (
                <>
                  <div>
                    {title}
                    {body}
                  </div>
                  <Rise className="nm-pg-media">
                    {drawing ? (
                      <>
                        <drawing.art />
                        {drawing.note ? <span className="nm-deck__note">{drawing.note}</span> : null}
                      </>
                    ) : (
                      <img alt="" loading="lazy" src={image} />
                    )}
                  </Rise>
                </>
              ) : (
                <>
                  <div>{title}</div>
                  <div>{body}</div>
                </>
              )}
            </div>
          </section>
        );
      })}
    </PageShell>
  );
}
