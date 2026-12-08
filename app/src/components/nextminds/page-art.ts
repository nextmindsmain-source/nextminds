// Pictures for the booklet pages. The /pages/ and /services/ images are AI-generated illustrations,
// not photographs of NEXTMINDS staff, clients or work. Replace them as real material arrives.
const own = (name: string) => `/assets/pages/${name}.jpg`;
const stock = (name: string) => `/assets/services/${name}.jpg`;

/** Opening picture of each page; two audience pages share one with a related page. */
const shared: Record<string, string> = {
  "real-estate-industry": "real-estate-platform",
  education: "learning-solutions",
};
export const heroImage = (slug: string) => own(shared[slug] ?? slug);

/** A picture beside a section, keyed by page and the section's booklet label. */
export const sectionImages: Record<string, Record<string, string>> = {
  products: { "Service options": own("service-options") },
  "business-suite": { Editions: own("small-business") },
  "real-estate-platform": { Benefits: stock("web"), Capabilities: stock("real-estate") },
  "service-options": { "Self-service": own("solopreneurs"), "Fully managed": own("solutions"), Support: own("contact") },
  "ai-automation": { "How we work": own("service-options") },
  "learning-solutions": { "Modular advantage": stock("e-learning"), "Institutional vs corporate": stock("online-education") },
  "real-estate": { Technology: own("real-estate-platform"), "Property media": stock("real-estate") },
  "web-design": { Approach: stock("e-commerce") },
  "social-media": { Services: stock("creative") },
  "media-production": {
    "Traditional production": stock("portraiture"),
    "AI-enhanced production": stock("creative"),
    "Specialized production": stock("media"),
  },
  "custom-software": { Capabilities: stock("web"), Approach: own("service-options") },
  about: { Mission: own("solutions"), Vision: own("industries") },
  partners: {
    STIC: stock("online-education"),
    UPCA: stock("real-estate"),
    PicArt: stock("portraiture"),
    PositiveAutism: own("positiveautism"),
  },
  positiveautism: { Resources: stock("e-learning") },
  "founding-members": { Benefits: own("solutions") },
  contact: { "Contact options": own("partners") },
  "ai-receptionist": { Capabilities: own("ai-customer-service") },
  "ai-chatbot": { Capabilities: own("web-design") },
  "ai-customer-service": { Capabilities: own("solutions") },
  "ai-appointment-booking": { Capabilities: own("small-business") },
  "corporate-training": { Deliverables: stock("e-learning") },
  advertising: { Scope: own("social-media") },
  "local-visibility": { Scope: own("small-business") },
  solopreneurs: { Needs: own("web-design") },
  "small-business": { Needs: own("business-suite") },
  trades: { Needs: own("ai-receptionist") },
  contractors: { Needs: own("custom-software") },
  "real-estate-industry": { Needs: stock("real-estate") },
  education: { Needs: stock("online-education") },
};

/** Pictures on cards that stand for a whole page or audience, keyed by the card title. */
export const cardImages: Record<string, string> = {
  "NEXTMINDS Business Suite": own("business-suite"),
  "NEXTMINDS Real Estate Platform": own("real-estate-platform"),
  "Business software": own("business-suite"),
  "AI & automation": own("ai-automation"),
  "Learning Solutions": own("learning-solutions"),
  "Real estate": own("real-estate"),
  "Digital marketing & web design": own("digital-marketing"),
  "Creative media": own("media-production"),
  "Custom software": own("custom-software"),
  "Solopreneurs & independent professionals": own("solopreneurs"),
  "Small businesses": own("small-business"),
  "Trades & home services": own("trades"),
  Contractors: own("contractors"),
  "Real estate professionals": own("real-estate-platform"),
  "Education & corporate learning": own("learning-solutions"),
};
