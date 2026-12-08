// Where each booklet button goes. `null` hides a button that has nothing working behind it.
const external: Record<string, string> = {
  "Visit PicArt.ca": "https://picart.ca",
  "Visit PositiveAutism.com": "https://positiveautism.com",
  "Explore PositiveAutism": "https://positiveautism.com",
};

const direct: Record<string, string> = {
  "Explore AI Receptionists": "/ai-receptionist",
  "Explore Website Chatbots": "/ai-chatbot",
  "Explore Customer Service": "/ai-customer-service",
  "Explore Appointment Booking": "/ai-appointment-booking",
  "Explore Advertising": "/advertising",
  "Explore Local Visibility": "/local-visibility",
  "Explore Solopreneurs": "/solopreneurs",
  "Explore Small Businesses": "/small-business",
  "Explore Trades": "/trades",
  "Explore Contractors": "/contractors",
  "Explore Business Suite": "/business-suite",
  "Explore AI & Automation": "/ai-automation",
  "Explore Learning Solutions": "/learning-solutions",
  "Explore Education": "/learning-solutions",
  "Explore Real Estate": "/real-estate",
  "Explore Real Estate Solutions": "/real-estate",
  "Explore Real Estate Media": "/real-estate",
  "Explore Real Estate Software": "/real-estate-platform",
  "Explore Marketing": "/digital-marketing",
  "Explore Media": "/media-production",
  "Explore Creative Media": "/media-production",
  "Explore Custom Development": "/custom-software",
  "Explore Web Design": "/web-design",
  "Explore Social Media": "/social-media",
  "Explore Service Options": "/service-options",
  "Compare Service Options": "/service-options",
  "Explore the Initiative": "/positiveautism",
  "Explore Our Solutions": "/solutions",
  "View Website Portfolio": "/portfolio",
  "View Social Media Portfolio": "/portfolio",
  "View Media Portfolio": "/portfolio",
  "View Our Work": "/portfolio",
};

// Buttons that move down the page they are on.
const scrollDown = [
  "Explore Our Products",
  "Find Your Solution",
  "Explore Our Approach",
  "Explore Marketing Solutions",
  "Explore Our Work",
];

const earlyAccess = (product: string) => `/founding-members?product=${product}`;

export function buttonHref(label: string, page: string): string | null {
  // "Try ..." buttons stay hidden until there is a working demo to try.
  if (label.startsWith("Try ")) return null;
  // On the audience overview these two cards lead to the audience pages, not the service pages.
  if (page === "industries" && label === "Explore Real Estate") return "/real-estate-industry";
  if (page === "industries" && label === "Explore Education") return "/education";
  if (external[label]) return external[label];
  if (direct[label]) return direct[label];
  if (scrollDown.includes(label) || (label === "Find Your Industry" && page === "industries")) return "#section-1";
  if (label === "Find Your Industry") return "/industries";
  if (label === "Meet Our Team") return "#team";
  if (label === "Register for Early Access") return "#register";
  if (label.startsWith("Get Early Access")) {
    const realEstate = label.includes("Real Estate") || (!label.includes("Business Suite") && page.startsWith("real-estate"));
    return earlyAccess(realEstate ? "real-estate-platform" : "business-suite");
  }
  // Demos, quotes, proposals and meetings all go to the inquiry form until a booking link exists.
  return page === "contact" ? "#inquiry" : "/contact#inquiry";
}
