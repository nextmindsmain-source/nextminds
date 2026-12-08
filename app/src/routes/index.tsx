import { createFileRoute } from "@tanstack/react-router";

import {
  Areas,
  Automation,
  BusinessSuite,
  Company,
  Creator,
  Customers,
  Experience,
  Hero,
  Partners,
  Portfolio,
  ProfessionalServices,
} from "@/components/nextminds/home";
import { Contact, Footer, Nav } from "@/components/nextminds/site";
import { SmoothScroll } from "@/components/nextminds/smooth-scroll";
import { HomeContentContext, fetchHome } from "@/lib/content";
import { SITE_URL, organization, pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      title: "NEXTMINDS | Technology that grows with you",
      description:
        "NEXTMINDS brings together business software, intelligent automation, digital creativity and professional services. Based in Niagara, Ontario.",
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
        <Experience />
        <Areas />
        <BusinessSuite />
        <Automation />
        <Customers />
        <ProfessionalServices />
        <Creator />
        <Portfolio />
        <Company />
        <Partners />
        <Contact />
      </main>
      <Footer />
    </HomeContentContext.Provider>
  );
}
