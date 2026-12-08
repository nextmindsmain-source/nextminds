// Homepage sections. The wording follows the implementation booklet: do not paraphrase it.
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
  ClipboardText,
  PresentationChart,
  Stack,
  VideoCamera,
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

const facts: Item[] = [
  { icon: CalendarCheck, title: "Serving businesses since 2001" },
  { icon: Code, title: "Founder’s technology experience since 1989" },
  { icon: MapPin, title: "Based in Niagara, Ontario" },
  { icon: GlobeHemisphereWest, title: "Local and international capabilities" },
];

/** Compact credibility band directly under the film. */
export function Experience() {
  return (
    <section className="nm-trust" id="experience">
      <div className="nm-wrap">
        <h2>Experience you can build on</h2>
        <ul>
          {facts.map(({ icon: FactIcon, title }, i) => (
            <Rise as="li" delay={i * 100} key={title}>
              <FactIcon aria-hidden size={26} weight="duotone" />
              {title}
            </Rise>
          ))}
        </ul>
      </div>
    </section>
  );
}

const areas: {
  name: string;
  cta: string;
  text: string;
  art: () => ReactNode;
  page: string;
  note?: string;
  icon: Icon;
}[] = [
  {
    name: "Business Software & SaaS",
    cta: "Explore Business Suite",
    text: "Manage customer relationships, appointments, quotes, invoices and more through a connected, modular platform.",
    art: Dashboard,
    // Must not read as the real product screen. Replace with genuine screenshots when supplied.
    note: "Illustration",
    page: "business-suite",
    icon: AppWindow,
  },
  {
    name: "AI & Business Automation",
    cta: "Explore AI Solutions",
    text: "Respond faster, reduce repetitive work and create more opportunities with intelligent assistants and connected workflows.",
    art: NeuralField,
    page: "ai-automation",
    icon: Robot,
  },
  {
    name: "Learning Solutions",
    cta: "Explore Learning Solutions",
    text: "Develop adaptable academic and corporate learning content with structured production and expert review.",
    art: LearningPath,
    page: "learning-solutions",
    icon: GraduationCap,
  },
  {
    name: "Real Estate Solutions",
    cta: "Explore Real Estate Solutions",
    text: "Connect real estate technology, digital marketing and professional property media.",
    art: PropertyShoot,
    page: "real-estate",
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
          {areas.map(({ name, cta, text, art: Art, page, note }, i) => (
            <article className="nm-deck__card" id={`area-${i + 1}`} key={name} style={{ "--i": i } as CSSProperties}>
              <div className="nm-deck__copy">
                <span aria-hidden="true" className="nm-deck__num">
                  0{i + 1}
                </span>
                <h3>{name}</h3>
                <p>{text}</p>
                <Link className="nm-work__btn nm-work__btn--solid" params={{ page }} to="/$page">
                  {cta} <Arrow size={16} />
                </Link>
              </div>
              <div className="nm-deck__media">
                <Art />
                {note ? <span className="nm-deck__note">{note}</span> : null}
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
            <Link className="nm-work__btn nm-work__btn--solid" params={{ page: "founding-members" }} search={{ product: "business-suite" } as never} to="/$page">
              Get Early Access <Arrow size={16} />
            </Link>
            <Link className="nm-work__btn nm-work__btn--ghost" params={{ page: "business-suite" }} to="/$page">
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
          <p className="nm-label">AI &amp; Business Automation</p>
          <Kinetic accent="Less time on repetitive tasks." text="More time for your business." />
          <p className="nm-body nm-split__text">
            From answering calls and website inquiries to booking appointments, our AI solutions help you stay responsive
            without being tied to your phone or inbox. Experience what an intelligent assistant can do for your business.
          </p>
          {/* Add "Try Our AI Demo" here only once a working demo exists. */}
          <div className="nm-actions">
            <Link className="nm-work__btn nm-work__btn--solid" hash="inquiry" to="/contact">
              Request an AI Demo <Arrow size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const customers: (Item & { text: string })[] = [
  { icon: User, title: "For solopreneurs", text: "Run your business with fewer disconnected tools." },
  { icon: Storefront, title: "For small businesses", text: "Organize customer relationships, communications and growth." },
  { icon: Wrench, title: "For trades and home services", text: "Capture inquiries and coordinate jobs more efficiently." },
  { icon: HardHat, title: "For contractors", text: "Connect estimates, customers and project-related workflows." },
  {
    icon: HouseLine,
    title: "For real estate",
    text: "Build relationships and showcase properties with integrated digital solutions.",
  },
  { icon: GraduationCap, title: "For education", text: "Create learning experiences that can evolve with your needs." },
];

export function Customers() {
  return (
    <section className="nm-section nm-section--deep" id="customers">
      <div className="nm-wrap">
        <Kinetic accent="the way you work" text="Designed around" />
        <ul className="nm-who">
          {customers.map(({ icon: WhoIcon, title, text }, i) => (
            <Rise as="li" delay={(i % 3) * 110} key={title}>
              <div className="nm-glow-card" {...tilt}>
                <WhoIcon aria-hidden className="nm-who__ghost" size={190} weight="thin" />
                <span className="nm-who__icon">
                  <WhoIcon aria-hidden size={34} weight="duotone" />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </div>
            </Rise>
          ))}
        </ul>
        <div className="nm-actions nm-actions--below">
          <Link className="nm-work__btn nm-work__btn--solid" params={{ page: "industries" }} to="/$page">
            Find Solutions for Your Industry <Arrow size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

const professional: (Item & { page: string })[] = [
  { icon: AppWindow, title: "Premium cinematic websites and landing pages that tell your story.", page: "web-design" },
  { icon: ShareNetwork, title: "Social media content and management that keep your brand visible.", page: "social-media" },
  { icon: FilmSlate, title: "Professional photography, video and AI-enhanced multimedia.", page: "media-production" },
  { icon: Code, title: "Custom software and integrations built around your requirements.", page: "custom-software" },
];

export function ProfessionalServices() {
  return (
    <section className="nm-section nm-pro" id="services">
      <div className="nm-wrap">
        <Kinetic accent="creativity" text="Technology meets" />
        <ul className="nm-pro__list">
          {professional.map(({ icon: ServiceIcon, title, page }, i) => {
            const row = (
              <>
                <small>0{i + 1}</small>
                <h3>{title}</h3>
                <ServiceIcon aria-hidden className="nm-pro__icon" size={56} weight="duotone" />
                <Arrow size={30} />
              </>
            );
            return (
              <Rise as="li" delay={i * 70} key={title}>
                <Link params={{ page }} to="/$page">
                  {row}
                </Link>
              </Rise>
            );
          })}
        </ul>
        <div className="nm-actions nm-actions--below">
          <Link className="nm-work__btn nm-work__btn--solid" params={{ page: "solutions" }} to="/$page">
            Explore Professional Services <Arrow size={16} />
          </Link>
          <a className="nm-work__btn nm-work__btn--ghost" href="#portfolio">
            View Our Work
          </a>
        </div>
      </div>
    </section>
  );
}

// Kinds of material named in the booklet's description of the production work.
const materials: Item[] = [
  { icon: Stack, title: "Lessons" },
  { icon: VideoCamera, title: "Instructional video" },
  { icon: PresentationChart, title: "Presentations" },
  { icon: ClipboardText, title: "Assessments" },
];

export function Creator() {
  return (
    <section className="nm-section nm-creator" id="creator">
      <div className="nm-wrap nm-split">
        <div>
          <Kinetic accent="NEXTMINDS CREATOR" text="Powered by" />
          <p className="nm-body nm-split__text">
            Our proprietary production platform combines structured workflows, artificial intelligence and human expertise
            to support educational and multimedia production. Modular content makes it easier to review, maintain and adapt
            materials as needs change.
          </p>
          <div className="nm-actions">
            <Link className="nm-work__btn nm-work__btn--solid" params={{ page: "learning-solutions" }} to="/$page">
              Explore Learning Solutions <Arrow size={16} />
            </Link>
            <Link className="nm-work__btn nm-work__btn--ghost" params={{ page: "creator" }} to="/$page">
              About NEXTMINDS CREATOR
            </Link>
          </div>
        </div>
        <Rise className="nm-reels">
          <ul>
            {materials.map(({ icon: MaterialIcon, title }, i) => (
              <li key={title} style={{ "--i": i } as CSSProperties}>
                <MaterialIcon aria-hidden size={40} weight="duotone" />
                <b>{title}</b>
                <span aria-hidden="true" />
              </li>
            ))}
          </ul>
        </Rise>
      </div>
    </section>
  );
}

// Illustrative images, labelled as concepts. Swap in authorized client work when supplied.
const work: { title: string; image: string }[] = [
  { title: "Websites", image: "/assets/services/e-commerce.jpg" },
  { title: "Social media campaigns", image: "/assets/services/media.jpg" },
  { title: "Real estate media", image: "/assets/services/real-estate.jpg" },
  { title: "Software demonstrations", image: "/assets/services/web.jpg" },
  { title: "Creative projects", image: "/assets/services/creative.jpg" },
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
            <Kinetic accent="create together" text="See what we can" />
            <p className="nm-body">
              Explore selected websites, social media campaigns, real estate media, software demonstrations and creative
              projects. Discover how technology and visual storytelling can work together.
            </p>
            <Link className="nm-work__btn nm-work__btn--solid" params={{ page: "portfolio" }} to="/$page">
              View Portfolio <Arrow size={16} />
            </Link>
          </div>
          {work.map(({ title, image }, i) => (
            <figure key={title}>
              <div className="nm-reel__frame">
                <img alt="" loading="lazy" src={image} />
                <span className="nm-reel__tag">Concept sample</span>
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
            Founded on decades of technology and entrepreneurial experience, NEXTMINDS is a Canadian technology business
            based in Niagara. We work with specialized collaborators to extend our capabilities, including institutional
            learning, real estate media and accessible educational initiatives.
          </p>
          <div className="nm-actions">
            <Link className="nm-work__btn nm-work__btn--solid" params={{ page: "about" }} to="/$page">
              Meet NEXTMINDS <Arrow size={16} />
            </Link>
            <Link className="nm-work__btn nm-work__btn--ghost" params={{ page: "partners" }} to="/$page">
              Partners &amp; Initiatives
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

// Names and roles only until approved logos and links are supplied. These are collaborators, not subsidiaries.
const partners = [
  ["STIC", "Institutional learning"],
  ["UPCA", "Real estate media"],
  ["PicArt", "Artistic portraiture"],
  ["PositiveAutism", "Specialized educational resources"],
] as const;

export function Partners() {
  return (
    <section className="nm-section nm-allies" id="partners">
      <div className="nm-wrap">
        <Kinetic accent="Initiatives" text="Partners &" />
        <ul className="nm-allies__row">
          {partners.map(([name, role], i) => (
            <Rise as="li" delay={i * 100} key={name}>
              <span aria-hidden="true" className="nm-allies__rings" />
              <small aria-hidden="true">0{i + 1}</small>
              <Handshake aria-hidden className="nm-allies__icon" size={40} weight="duotone" />
              <h3>{name}</h3>
              <p>{role}</p>
            </Rise>
          ))}
        </ul>
      </div>
    </section>
  );
}
