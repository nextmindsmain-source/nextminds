// Homepage sections. The wording here is client-approved: do not paraphrase it.
import {
  AddressBook,
  AppWindow,
  CalendarCheck,
  ChatCircleDots,
  Code,
  FilmSlate,
  GlobeHemisphereWest,
  GraduationCap,
  Handshake,
  HardHat,
  Headset,
  HouseLine,
  Kanban,
  MapPin,
  Megaphone,
  PhoneCall,
  PlugsConnected,
  Robot,
  ShareNetwork,
  Storefront,
  User,
  Wrench,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useMemo, useRef } from "react";

import type { CSSProperties, ReactNode } from "react";

import { ScrollScrub } from "@/components/scroll-scrub/scroll-scrub";
import { useHome } from "@/lib/content";
import { scrollScrubScenes, scrollScrubTheme } from "@/scroll-scrub-scenes";

import {
  Band,
  CountUp,
  Dashboard,
  Globe,
  Kinetic,
  LearningPath,
  NeuralField,
  tilt,
  PropertyShoot,
  useFrame,
} from "./fx";
import { Arrow, HeroActions, Rise, SlideActions } from "./site";
import "./home.css";

const slideIcons = [Robot, AppWindow, HouseLine, FilmSlate];
const firstActions = <HeroActions />;
const slideActions = <SlideActions />;

/** Four scroll slides over the film. Slide 1 is fixed copy; slides 2-4 follow the admin editor. */
export function Hero() {
  const { hero } = useHome();
  // Rebuilt only when the saved copy changes, so the scrub controller keeps a stable scenes array.
  const scenes = useMemo(
    () =>
      scrollScrubScenes.map((scene, i) => {
        const SlideIcon = slideIcons[i] ?? Robot;
        const icon = <SlideIcon aria-hidden size={14} weight="duotone" />;
        if (i === 0) {
          return {
            ...scene,
            icon,
            actions: firstActions,
            label: "NextMinds",
            kicker: "",
            title: "Technology that grows with you.",
            subtitle: "One technology partner. Connected solutions.",
            body: "NEXTMINDS brings together business software, intelligent automation, digital creativity and professional services to help organizations simplify operations, connect with customers and grow.",
          };
        }
        return { ...scene, ...hero[i], icon, actions: slideActions };
      }),
    [hero],
  );
  return <ScrollScrub scenes={scenes} theme={scrollScrubTheme} />;
}

type Item = { icon: Icon; title: string };

export function Ticker() {
  return (
    <div aria-hidden="true" className="nm-bands">
      <Band words={["Business Software", "Intelligent Automation", "Digital Creativity", "Professional Services"]} />
    </div>
  );
}

const facts: (Item & { year?: number })[] = [
  { icon: CalendarCheck, title: "Serving businesses since 2001", year: 2001 },
  { icon: Code, title: "Founder’s technology experience since 1989", year: 1989 },
  { icon: MapPin, title: "Based in Niagara, Ontario" },
  { icon: GlobeHemisphereWest, title: "Local and international capabilities" },
];

export function Experience() {
  return (
    <section className="nm-section nm-exp" id="experience">
      <div className="nm-wrap">
        <Kinetic accent="build on." text="Experience you can" />
        <ul className="nm-exp__grid">
          {facts.map(({ icon: FactIcon, title, year }, i) => (
            <Rise as="li" delay={i * 110} key={title}>
              <div className="nm-glow-card" {...tilt}>
                <span aria-hidden="true" className="nm-exp__big">
                  {year ? <CountUp to={year} /> : <FactIcon size="1em" weight="thin" />}
                </span>
                <p>{title}</p>
              </div>
            </Rise>
          ))}
        </ul>
      </div>
    </section>
  );
}

const areas: { name: string; short: string; text: string; art: () => ReactNode; slug?: string; icon: Icon }[] = [
  {
    name: "Business Software and SaaS",
    short: "Business Suite",
    text: "Organize daily operations, manage customer relationships and coordinate the tools you need as your business grows.",
    art: Dashboard,
    icon: AppWindow,
  },
  {
    name: "AI and Business Automation",
    short: "AI",
    text: "Custom AI agents that work for your business.",
    art: NeuralField,
    slug: "ai-agents-development",
    icon: Robot,
  },
  {
    name: "Learning Solutions",
    short: "Learning",
    text: "Learning platforms built around your content.",
    art: LearningPath,
    slug: "e-learning-platforms",
    icon: GraduationCap,
  },
  {
    name: "Real Estate Solutions",
    short: "Real Estate",
    text: "Professional real estate media and marketing solutions.",
    art: PropertyShoot,
    slug: "real-estate-media",
    icon: HouseLine,
  },
];

/** Four cards that pile up as you scroll; each earlier card sinks back behind the next. */
export function Areas() {
  const deck = useRef<HTMLDivElement>(null);
  useFrame(deck, (el) => {
    const cards = Array.from(el.children) as HTMLElement[];
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      const gap = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
      const covered = Math.min(1, Math.max(0, 1 - gap / card.offsetHeight));
      card.style.setProperty("--covered", covered.toFixed(3));
    });
  });

  return (
    <section className="nm-section nm-areas" id="solutions">
      <div className="nm-wrap">
        <div className="nm-areas__head">
          <Kinetic accent="Create better experiences." text="Build a smarter business." />
          <nav aria-label="Business areas" className="nm-areas__index">
            {areas.map(({ name, icon: AreaIcon }, i) => (
              <a href={`#area-${i + 1}`} key={name}>
                <AreaIcon aria-hidden size={22} weight="duotone" />
                {name}
              </a>
            ))}
          </nav>
        </div>
        <div className="nm-deck" ref={deck}>
          {areas.map(({ name, short, text, art: Art, slug }, i) => (
            <article className="nm-deck__card" id={`area-${i + 1}`} key={name} style={{ "--i": i } as CSSProperties}>
              <div className="nm-deck__copy">
                <span aria-hidden="true" className="nm-deck__num">
                  0{i + 1}
                </span>
                <h3>{name}</h3>
                <p>{text}</p>
                {slug ? (
                  <Link className="nm-work__btn nm-work__btn--solid" params={{ slug }} to="/services/$slug">
                    Explore {short} <Arrow size={16} />
                  </Link>
                ) : (
                  <a className="nm-work__btn nm-work__btn--solid" href="#business-suite">
                    Explore {short} <Arrow size={16} />
                  </a>
                )}
              </div>
              <div className="nm-deck__media">
                <Art />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

// Layer labels are taken from the approved description beside them.
const suite: Item[] = [
  { icon: Headset, title: "Self-service or managed support" },
  { icon: PlugsConnected, title: "The tools you need" },
  { icon: AddressBook, title: "Customer relationships" },
  { icon: Kanban, title: "Daily operations" },
];

export function BusinessSuite() {
  return (
    <section className="nm-section nm-suite" id="business-suite">
      <div className="nm-wrap nm-split">
        <div>
          <p className="nm-label">NEXTMINDS Business Suite</p>
          <Kinetic accent="One connected platform." text="Your business." />
          <p className="nm-body nm-split__text">
            NEXTMINDS Business Suite helps you organize daily operations, manage customer relationships and coordinate the
            tools you need as your business grows. Start with the essentials and add capabilities when you need them. Choose
            self-service or fully managed support.
          </p>
          <div className="nm-actions">
            <Link className="nm-work__btn nm-work__btn--solid" to="/contact">
              Get Early Access <Arrow size={16} />
            </Link>
            <Link className="nm-work__btn nm-work__btn--ghost" to="/contact">
              See How It Works
            </Link>
          </div>
        </div>
        <Rise className="nm-stack">
          <ul>
            {suite.map(({ icon: LayerIcon, title }, i) => (
              <li key={title} style={{ "--i": i } as CSSProperties}>
                <span aria-hidden="true" className="nm-stack__plate">
                  <LayerIcon size={44} weight="duotone" />
                </span>
                <b>{title}</b>
              </li>
            ))}
          </ul>
        </Rise>
      </div>
    </section>
  );
}

export function Automation() {
  return (
    <section className="nm-section nm-ai" id="ai-automation">
      <div className="nm-wrap nm-split">
        <Rise className="nm-voice">
          <span aria-hidden="true" className="nm-voice__blob" />
          <span aria-hidden="true" className="nm-voice__blob nm-voice__blob--b" />
          <div className="nm-voice__core">
            <Robot aria-hidden size={48} weight="duotone" />
            <span aria-hidden="true" className="nm-voice__wave">
              {Array.from({ length: 17 }, (_, i) => (
                <i key={i} style={{ animationDelay: `${((i * 7) % 11) * -0.13}s` }} />
              ))}
            </span>
            <b>Intelligent assistant</b>
          </div>
          <ul>
            <li>
              <PhoneCall aria-hidden size={22} weight="duotone" /> Calls
            </li>
            <li>
              <ChatCircleDots aria-hidden size={22} weight="duotone" /> Website inquiries
            </li>
            <li>
              <CalendarCheck aria-hidden size={22} weight="duotone" /> Booked appointments
            </li>
          </ul>
        </Rise>
        <div>
          <p className="nm-label">AI and Business Automation</p>
          <Kinetic accent="Less time on repetitive tasks." text="More time for your business." />
          <p className="nm-body nm-split__text">
            From answering calls and website inquiries to booking appointments, our AI solutions help you stay responsive
            without being tied to your phone or inbox. Experience what an intelligent assistant can do for your business.
          </p>
          {/* Add "Try Our AI Demo" here only once a working demo exists. */}
          <div className="nm-actions">
            <Link className="nm-work__btn nm-work__btn--solid" to="/contact">
              Request an AI Demo <Arrow size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const customers: Item[] = [
  { icon: User, title: "Solopreneurs" },
  { icon: Storefront, title: "Small Businesses" },
  { icon: Wrench, title: "Trades and Home Services" },
  { icon: HardHat, title: "Contractors and Construction Businesses" },
  { icon: HouseLine, title: "Real Estate Professionals" },
  { icon: GraduationCap, title: "Education and Learning Organizations" },
];

export function Customers() {
  return (
    <section className="nm-section nm-section--deep" id="customers">
      <div className="nm-wrap">
        <p className="nm-label">Solutions by Customer Type</p>
        <Kinetic accent="the way you work." text="Designed around" />
        <ul className="nm-who">
          {customers.map(({ icon: WhoIcon, title }, i) => (
            <Rise as="li" delay={(i % 3) * 110} key={title}>
              <div className="nm-glow-card" {...tilt}>
                <WhoIcon aria-hidden className="nm-who__ghost" size={190} weight="thin" />
                <span className="nm-who__icon">
                  <WhoIcon aria-hidden size={34} weight="duotone" />
                </span>
                <h3>{title}</h3>
              </div>
            </Rise>
          ))}
        </ul>
      </div>
    </section>
  );
}

const professional: (Item & { slug?: string })[] = [
  { icon: AppWindow, title: "Web Design and Landing Pages", slug: "digital-agency" },
  { icon: Megaphone, title: "Digital Marketing" },
  { icon: ShareNetwork, title: "Social Media Content and Management" },
  { icon: FilmSlate, title: "Creative Media and Multimedia Production", slug: "media-production" },
  { icon: Code, title: "Custom Software Development" },
];

export function ProfessionalServices() {
  return (
    <section className="nm-section nm-pro" id="services">
      <div className="nm-wrap">
        <Kinetic accent="Services" text="Professional" />
        <ul className="nm-pro__list">
          {professional.map(({ icon: ServiceIcon, title, slug }, i) => {
            const row = (
              <>
                <small>0{i + 1}</small>
                <h3>{title}</h3>
                <ServiceIcon aria-hidden className="nm-pro__icon" size={64} weight="duotone" />
                <Arrow size={30} />
              </>
            );
            return (
              <Rise as="li" delay={i * 70} key={title}>
                {slug ? (
                  <Link params={{ slug }} to="/services/$slug">
                    {row}
                  </Link>
                ) : (
                  <Link to="/contact">{row}</Link>
                )}
              </Rise>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// Illustrative category images, not client work. Swap in real projects when supplied.
const work: { title: string; image: string }[] = [
  { title: "Websites", image: "/assets/services/e-commerce.jpg" },
  { title: "Photography", image: "/assets/services/portraiture.jpg" },
  { title: "Video production", image: "/assets/services/media.jpg" },
  { title: "Projects", image: "/assets/services/online-education.jpg" },
  { title: "Creative work", image: "/assets/services/creative.jpg" },
];

/** Pinned gallery: scrolling down drives the frames sideways. On phones it is a swipe row. */
export function Portfolio() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const eased = useRef(0);
  useFrame(section, (el) => {
    const row = track.current;
    if (!row) return;
    if (window.innerWidth <= 860 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.height = "";
      row.style.transform = "";
      return;
    }
    const distance = Math.max(0, row.scrollWidth - el.clientWidth);
    const height = `${window.innerHeight + distance}px`;
    if (el.style.height !== height) el.style.height = height;
    const goal = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (distance || 1)));
    eased.current += (goal - eased.current) * 0.14;
    const p = eased.current;
    row.style.transform = `translate3d(${-p * distance}px, 0, 0)`;
    el.style.setProperty("--p", p.toFixed(4));
  });

  return (
    <section className="nm-reel" id="portfolio" ref={section}>
      <div className="nm-reel__stage">
        <div className="nm-reel__track" ref={track}>
          <div className="nm-reel__intro">
            <p className="nm-label">Portfolio and Previous Work</p>
            <Kinetic accent="to life." text="Ideas brought" />
            <Link className="nm-work__btn nm-work__btn--solid" to="/contact">
              View Portfolio <Arrow size={16} />
            </Link>
          </div>
          {work.map(({ title, image }, i) => (
            <figure key={title}>
              <div className="nm-reel__frame">
                <img alt="" loading="lazy" src={image} />
              </div>
              <figcaption>
                <small>0{i + 1}</small>
                {title}
              </figcaption>
            </figure>
          ))}
        </div>
        <span aria-hidden="true" className="nm-reel__bar" />
      </div>
    </section>
  );
}

export function Company() {
  return (
    <section className="nm-section nm-globe" id="about">
      <div className="nm-wrap nm-split">
        <div>
          <Kinetic accent="Innovation with impact." text="Technology with purpose." />
          <p className="nm-body nm-split__text">
            NEXTMINDS is a Canadian technology and digital innovation business based in Niagara, Ontario.
          </p>
          <div className="nm-actions">
            <Link className="nm-work__btn nm-work__btn--solid" to="/contact">
              Meet NEXTMINDS <Arrow size={16} />
            </Link>
          </div>
        </div>
        <div className="nm-globe__stage">
          <Globe />
        </div>
      </div>
    </section>
  );
}

// Names only until approved logos and links are supplied.
const partners = ["STIC", "UPCA", "PicArt", "PositiveAutism"];

export function Partners() {
  return (
    <section className="nm-section nm-allies" id="partners">
      <div className="nm-wrap">
        <Kinetic accent="Initiatives" text="Partners and" />
        <ul className="nm-allies__row">
          {partners.map((name, i) => (
            <Rise as="li" delay={i * 100} key={name}>
              <span aria-hidden="true" className="nm-allies__rings" />
              <small aria-hidden="true">0{i + 1}</small>
              <Handshake aria-hidden className="nm-allies__icon" size={40} weight="duotone" />
              <h3>{name}</h3>
            </Rise>
          ))}
        </ul>
      </div>
    </section>
  );
}
