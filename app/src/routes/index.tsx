import { createFileRoute } from "@tanstack/react-router";

import {
  Areas,
  Automation,
  BusinessSuite,
  Company,
  Customers,
  Experience,
  Hero,
  Partners,
  Portfolio,
  ProfessionalServices,
  Ticker,
} from "@/components/nextminds/home";
import { Contact, Footer, Nav } from "@/components/nextminds/site";
import { SmoothScroll } from "@/components/nextminds/smooth-scroll";
import { HomeContentContext, fetchHome } from "@/lib/content";
import { SITE_URL, organization, pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      title: "NextMinds | AI Agents, Web Design, Real Estate Media & Video",
      description:
        "NextMinds Business Solutions in Ontario, Canada: AI agent development, web design, real estate media and video production from one team.",
      path: "/",
      jsonLd: [
        organization,
        {
          "@type": "WebSite",
          "@id": `${SITE_URL}/#website`,
          url: SITE_URL,
          name: "NextMinds",
          publisher: { "@id": `${SITE_URL}/#organization` },
        },
      ],
    }),
  loader: () => fetchHome(),
  component: Index,
});

function Index() {
  const home = Route.useLoaderData();
  return (
    <HomeContentContext.Provider value={home}>
      <SmoothScroll />
      <Nav />
      <main className="nm-home">
        <Hero />
        <Ticker />
        <Experience />
        <Areas />
        <BusinessSuite />
        <Automation />
        <Customers />
        <ProfessionalServices />
        <Portfolio />
        <Company />
        <Partners />
        <Contact />
      </main>
      <Footer />
    </HomeContentContext.Provider>
  );
}
