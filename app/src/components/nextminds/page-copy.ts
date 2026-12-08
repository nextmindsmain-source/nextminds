// Public website copy for the booklet's pages. Keep the wording as written.
export type Section = { label: string; heading: string; text: string[]; buttons: string[] };
export type PageCopy = { slug: string; name: string; title: string; description: string; sections: Section[] };

export const pageCopy: PageCopy[] = [
  {
    "slug": "products",
    "name": "Products overview",
    "title": "Business Software Products | NEXTMINDS",
    "description": "Discover NEXTMINDS Business Suite and our specialized real estate platform. Start with the essentials and expand as you grow.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Connected software. Built to grow with you.",
        "text": [
          "Our proprietary software brings business tools together in flexible, industry-adaptable experiences. Start with the capabilities your business needs and expand as your requirements change."
        ],
        "buttons": [
          "Explore Our Products"
        ]
      },
      {
        "label": "Product cards",
        "heading": "Choose the right platform",
        "text": [
          "NEXTMINDS Business Suite — A modular business platform for solopreneurs, small businesses, trades and contractors.",
          "NEXTMINDS Real Estate Platform — A specialized digital workspace designed for real estate professionals."
        ],
        "buttons": [
          "Get Early Access to Business Suite",
          "Get Early Access to the Real Estate Platform"
        ]
      },
      {
        "label": "Service options",
        "heading": "Choose how you work",
        "text": [
          "Manage your own platform and content with self-service, or work with NEXTMINDS through a fully managed service tailored to your requirements."
        ],
        "buttons": [
          "Compare Service Options"
        ]
      }
    ]
  },
  {
    "slug": "business-suite",
    "name": "NEXTMINDS Business Suite",
    "title": "Business Management Software & CRM | NEXTMINDS Business Suite",
    "description": "Manage contacts, leads, appointments, estimates, invoicing and more with a modular business platform. Explore early access and service options.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Run your business from one connected platform.",
        "text": [
          "NEXTMINDS Business Suite brings customer relationships, day-to-day operations and growth tools together. Designed for solopreneurs, small businesses, trades and contractors, it lets you start with the essentials and add capabilities as your business evolves."
        ],
        "buttons": [
          "Get Early Access",
          "Request a Demo"
        ]
      },
      {
        "label": "Benefits",
        "heading": "Less switching. More time for your business.",
        "text": [
          "Keep customer information organized. Track opportunities and follow-ups. Coordinate appointments and estimates. Simplify billing and maintain visibility into daily work. Add marketing and automation capabilities when they make sense for you."
        ],
        "buttons": []
      },
      {
        "label": "Feature overview",
        "heading": "The tools you need, when you need them",
        "text": [
          "Customer management — Organize contacts, leads, deals and customer history.",
          "Appointments — Coordinate bookings and scheduling.",
          "Estimates and invoicing — Move from inquiries to quotes and billing with fewer manual steps.",
          "Business websites and content — Connect your online presence with your business operations.",
          "Marketing calendar — Plan and publish your content according to your selected service.",
          "Automation and integrations — Extend workflows and connect supported tools.",
          "Additional capabilities — Explore job management, payments, e-commerce and reporting as modules become available.",
          "Module availability and integrations depend on the selected edition and plan."
        ],
        "buttons": []
      },
      {
        "label": "Editions",
        "heading": "A platform that adapts to your business",
        "text": [
          "Whether you work independently, manage a small team, provide home services or coordinate contracting work, your workspace can be configured around your industry’s needs. Start with the core platform and expand as you grow."
        ],
        "buttons": [
          "Find Your Industry"
        ]
      },
      {
        "label": "Service levels",
        "heading": "Self-service or fully managed",
        "text": [
          "Self-service: Configure your workspace, create and publish your own content through the calendar, and use standard workflows with standard support.",
          "Fully managed: NEXTMINDS assists with setup, creates and publishes agreed content, configures AI agents, manages agreed workflows and provides ongoing optimization and enhanced support."
        ],
        "buttons": [
          "Discuss Your Service Options"
        ]
      },
      {
        "label": "Early access",
        "heading": "Become a NEXTMINDS founding member",
        "text": [
          "Join our early access program to register your interest and help shape the platform. We’ll contact you about availability, onboarding and introductory options when confirmed. Registration is free and does not commit you to a subscription."
        ],
        "buttons": [
          "Get Early Access"
        ]
      },
      {
        "label": "FAQ",
        "heading": "Frequently asked questions",
        "text": [
          "Do I need every module? No. Start with the capabilities that fit your needs.",
          "Can I keep my existing tools? We can discuss compatible integrations and migration requirements.",
          "Is setup included? Self-service customers configure their workspace; fully managed customers receive assistance within the agreed scope.",
          "How much does it cost? Pricing and available plans will be shared as they are finalized.",
          "Can I see a demo? Request a demonstration to explore the platform and its available capabilities."
        ],
        "buttons": [
          "Request a Demo"
        ]
      }
    ]
  },
  {
    "slug": "real-estate-platform",
    "name": "NEXTMINDS Real Estate Platform",
    "title": "Real Estate Software for Realtors | NEXTMINDS",
    "description": "Explore a real estate workspace for customer relationships, leads, appointments, listings and marketing. Register for early access.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Build relationships. Showcase properties. Stay organized.",
        "text": [
          "NEXTMINDS is developing a specialized real estate workspace that connects customer management, lead tracking, appointments, listing workflows and digital marketing for real estate professionals."
        ],
        "buttons": [
          "Get Early Access",
          "Request a Demo"
        ]
      },
      {
        "label": "Benefits",
        "heading": "More focus on clients and opportunities",
        "text": [
          "Keep client information and follow-ups organized, coordinate appointments and manage your digital presence from a workspace designed around real estate needs. Explore options for connecting your website, property marketing and professional media."
        ],
        "buttons": []
      },
      {
        "label": "Capabilities",
        "heading": "A connected real estate experience",
        "text": [
          "CRM and lead management • Appointment coordination • Listing and property content workflows • Website and marketing tools • Optional professional photography, cinematic property videos and Matterport 3D walkthroughs delivered in collaboration with UPCA. Available features vary by plan and launch phase."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Be among the first to explore the platform",
        "text": [
          "Register your interest in our founding members program. We’ll contact you about the launch, demonstrations and available plans."
        ],
        "buttons": [
          "Get Early Access"
        ]
      }
    ]
  },
  {
    "slug": "service-options",
    "name": "Self-Service & Fully Managed",
    "title": "Self-Service and Fully Managed Business Solutions | NEXTMINDS",
    "description": "Compare NEXTMINDS self-service and fully managed software, content, AI configuration and workflow support.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Choose how much support you need.",
        "text": [
          "Whether you prefer to manage your own technology or want NEXTMINDS to help run your digital operations, we offer two approaches that can evolve with your business."
        ],
        "buttons": [
          "Discuss Your Options"
        ]
      },
      {
        "label": "Self-service",
        "heading": "Self-service",
        "text": [
          "Configure your workspace, create and publish your content through the supported calendar, configure available AI tools and use standard workflows. Standard support and knowledge resources are available according to your plan. Ongoing managed optimization is not included."
        ],
        "buttons": []
      },
      {
        "label": "Fully managed",
        "heading": "Fully managed",
        "text": [
          "NEXTMINDS assists with initial configuration, creates and publishes agreed content, configures AI agents and manages agreed workflows. Ongoing optimization and enhanced support are included within the agreed scope."
        ],
        "buttons": []
      },
      {
        "label": "Support",
        "heading": "Help when you need it",
        "text": [
          "Both approaches include access to support resources and human email or chat during business hours, according to your plan. AI support is intended to be available around the clock once enabled. Remote or on-site assistance is subject to agreed scope. Additional premium support options will be introduced as capacity grows."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Start at the level that fits your business",
        "text": [
          "Ask about available modules, services and plan options. We’ll help identify a practical starting point."
        ],
        "buttons": [
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "solutions",
    "name": "Solutions overview",
    "title": "Business Technology & Digital Solutions | NEXTMINDS",
    "description": "Explore connected business software, AI automation, educational content, real estate technology, digital marketing, media and custom software.",
    "sections": [
      {
        "label": "Hero",
        "heading": "One partner. Solutions that work together.",
        "text": [
          "Technology should simplify your business, not complicate it. NEXTMINDS combines software, intelligent automation, creative production and professional expertise to help you choose the capabilities you need today and expand over time."
        ],
        "buttons": [
          "Find Your Solution"
        ]
      },
      {
        "label": "Solution cards",
        "heading": "Choose your starting point",
        "text": [
          "Business software — Manage your business with NEXTMINDS Business Suite.",
          "AI & automation — Answer inquiries, book appointments and connect workflows.",
          "Learning Solutions — Produce and modernize academic and corporate content.",
          "Real estate — Combine relationship management, marketing and property media.",
          "Digital marketing & web design — Build your presence and generate opportunities.",
          "Creative media — Tell your story through photography, video and AI-enhanced content.",
          "Custom software — Build and connect technology around your needs."
        ],
        "buttons": [
          "Explore Business Suite",
          "Explore AI & Automation",
          "Explore Learning Solutions",
          "Explore Real Estate",
          "Explore Marketing",
          "Explore Media",
          "Explore Custom Development"
        ]
      },
      {
        "label": "CTA",
        "heading": "Not sure where to begin?",
        "text": [
          "Tell us what you want to accomplish. We’ll help you identify a practical starting point."
        ],
        "buttons": [
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "ai-automation",
    "name": "AI & Business Automation",
    "title": "AI Agents & Business Automation in Niagara | NEXTMINDS",
    "description": "AI receptionists, website chatbots, customer service and appointment booking agents, plus business workflow integrations for Canadian businesses.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Stay responsive. Work smarter.",
        "text": [
          "Intelligent automation can help your business answer inquiries, manage routine interactions and connect everyday workflows. NEXTMINDS designs solutions around the way your business actually works."
        ],
        "buttons": [
          "Request an AI Demo",
          "Explore AI Receptionists"
        ]
      },
      {
        "label": "Flagship solutions",
        "heading": "Practical AI for everyday business",
        "text": [
          "AI telephone receptionist — Answer routine calls, share approved business information and route inquiries.",
          "AI website chatbot — Help visitors find answers and connect with your team.",
          "AI customer service assistant — Support consistent responses using approved business knowledge.",
          "AI appointment booking — Help customers find available times and book through supported integrations."
        ],
        "buttons": [
          "Explore AI Receptionists",
          "Explore Website Chatbots",
          "Explore Customer Service",
          "Explore Appointment Booking"
        ]
      },
      {
        "label": "Integration",
        "heading": "Make your tools work together",
        "text": [
          "We help connect supported business applications, customer information and workflow automation. From simple integrations to tailored workflows, our goal is to reduce manual work while preserving human control where it matters."
        ],
        "buttons": [
          "Discuss Your Automation Project"
        ]
      },
      {
        "label": "How we work",
        "heading": "Configured for your business",
        "text": [
          "We identify your use case, define the approved information and workflows, configure the solution, test its responses and agree on escalation and ongoing support. You can manage standard configurations yourself or choose a fully managed service."
        ],
        "buttons": []
      },
      {
        "label": "Upcoming",
        "heading": "What we’re working on next",
        "text": [
          "We are expanding into sales and lead qualification, customer follow-up, business knowledge assistants, administrative assistance and more advanced multi-agent workflows. These capabilities will be introduced as they are ready."
        ],
        "buttons": [
          "Register Your Interest"
        ]
      },
      {
        "label": "CTA",
        "heading": "Experience practical AI",
        "text": [
          "See a demonstration and discuss the right automation starting point for your business."
        ],
        "buttons": [
          "Request an AI Demo",
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "ai-receptionist",
    "name": "AI Telephone Receptionist",
    "title": "AI Telephone Receptionist for Small Businesses | NEXTMINDS",
    "description": "Explore an AI telephone receptionist for handling routine inquiries, routing calls and booking appointments through supported integrations.",
    "sections": [
      {
        "label": "Hero",
        "heading": "A smarter way to answer your business calls.",
        "text": [
          "Give callers a responsive first point of contact, even when your team is busy. A NEXTMINDS AI receptionist can answer routine questions, capture inquiry details and connect callers with the appropriate next step."
        ],
        "buttons": [
          "Try the AI Receptionist",
          "Request a Demo"
        ]
      },
      {
        "label": "Capabilities",
        "heading": "Make every inquiry easier to manage",
        "text": [
          "Answer frequently asked questions using approved business information. Capture contact details with appropriate consent. Route requests or escalate to a human according to your configuration. Coordinate appointments through supported booking integrations."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Designed around your business",
        "text": [
          "We configure the receptionist around your services, business hours, tone and escalation rules. Tell us what calls your team handles most often."
        ],
        "buttons": [
          "Discuss Your AI Receptionist"
        ]
      }
    ]
  },
  {
    "slug": "ai-chatbot",
    "name": "AI Website Chatbot",
    "title": "AI Website Chatbot for Business | NEXTMINDS",
    "description": "Help website visitors find answers, explore services and connect with your business using a configurable AI website assistant.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Turn website questions into helpful conversations.",
        "text": [
          "Give visitors a way to explore your services, find approved answers and reach the right person without searching through multiple pages."
        ],
        "buttons": [
          "Try Our Website Assistant",
          "Request a Demo"
        ]
      },
      {
        "label": "Capabilities",
        "heading": "Help visitors take the next step",
        "text": [
          "Answer common questions, guide visitors to relevant services, collect inquiries with appropriate consent and connect them with booking or contact options. Configure boundaries and escalation for questions that require human attention."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Make your website more useful",
        "text": [
          "Let’s discuss the information, customer journeys and integrations your assistant needs."
        ],
        "buttons": [
          "Request a Chatbot Demo"
        ]
      }
    ]
  },
  {
    "slug": "ai-customer-service",
    "name": "AI Customer Service Assistant",
    "title": "AI Customer Service Assistant | NEXTMINDS",
    "description": "Support consistent customer answers with an AI assistant configured around approved business information and human escalation.",
    "sections": [
      {
        "label": "Hero",
        "heading": "More consistent support. More time for your team.",
        "text": [
          "Help customers get routine answers while your team focuses on requests that need human judgment. Our customer service assistants use approved business information and agreed response boundaries."
        ],
        "buttons": [
          "Request a Demo"
        ]
      },
      {
        "label": "Capabilities",
        "heading": "Support that fits your workflow",
        "text": [
          "Answer common service questions, provide approved guidance, collect context for follow-up and escalate complex or sensitive requests. Connect supported channels and business tools according to the agreed scope."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Build a more responsive experience",
        "text": [
          "We’ll work with you to identify suitable support tasks and define how your assistant hands over to your team."
        ],
        "buttons": [
          "Discuss Your Customer Service Needs"
        ]
      }
    ]
  },
  {
    "slug": "ai-appointment-booking",
    "name": "AI Appointment Booking",
    "title": "AI Appointment Booking Assistant | NEXTMINDS",
    "description": "Help customers book appointments through supported scheduling integrations and business-defined availability.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Make it easier for customers to book.",
        "text": [
          "An AI booking assistant can guide customers through your services and available appointments, helping reduce back-and-forth messages."
        ],
        "buttons": [
          "Request a Demo"
        ]
      },
      {
        "label": "Capabilities",
        "heading": "Connect conversations with scheduling",
        "text": [
          "Use approved service information and supported scheduling tools to offer appropriate appointment options. Configure availability, booking rules, confirmations and human escalation according to your business needs."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Simplify the path from inquiry to appointment",
        "text": [
          "Tell us how you schedule appointments today and where your team loses time."
        ],
        "buttons": [
          "Discuss Your Booking Workflow"
        ]
      }
    ]
  },
  {
    "slug": "learning-solutions",
    "name": "NEXTMINDS Learning Solutions",
    "title": "Educational Content & Corporate Training Production | NEXTMINDS",
    "description": "Academic course production, instructional design, course modernization and corporate training content powered by NEXTMINDS CREATOR.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Create learning that can evolve.",
        "text": [
          "NEXTMINDS Learning Solutions combines instructional design, structured production, advanced technology and human expertise to create educational content for institutions and corporations."
        ],
        "buttons": [
          "Discuss Your Learning Project",
          "Explore Our Approach"
        ]
      },
      {
        "label": "Services",
        "heading": "Complete educational production capabilities",
        "text": [
          "Custom course production — Develop curriculum-aligned courses, lessons, assessments, presentations and multimedia resources.",
          "Course modernization — Transform existing materials into updated digital learning experiences.",
          "Content licensing and white-label production — Explore adaptable educational content and institution-branded delivery.",
          "Corporate training — Build onboarding, professional development and role-specific learning materials.",
          "Educational multimedia — Produce instructional videos, illustrations, narration, slides and learning assets.",
          "Localization and LMS integration — Adapt content to language, audience and supported delivery requirements."
        ],
        "buttons": []
      },
      {
        "label": "Method",
        "heading": "A structured, reviewed production process",
        "text": [
          "Powered by NEXTMINDS CREATOR, our methodology supports configurable multi-model AI evaluation at curriculum and syllabus, course and lesson levels, followed by human expert review. Three selectable AI reviewers are the default. Academic subject matter experts participate according to the project’s review requirements."
        ],
        "buttons": []
      },
      {
        "label": "Modular advantage",
        "heading": "Keep learning materials relevant",
        "text": [
          "Our modular production approach supports targeted updates to affected content instead of requiring a full course rebuild every time requirements change. Discuss ongoing course maintenance and modernization options."
        ],
        "buttons": []
      },
      {
        "label": "Institutional vs corporate",
        "heading": "A production partner for different learning needs",
        "text": [
          "For universities and post-secondary institutions, NEXTMINDS provides technology and content production in collaboration with STIC, which manages institutional relationships and training delivery. For corporations, NEXTMINDS works directly with teams to develop learning materials aligned to their workforce needs. We also develop and commercialize our own educational content."
        ],
        "buttons": [
          "Institutional Project Inquiry",
          "Corporate Training Inquiry"
        ]
      },
      {
        "label": "Upcoming",
        "heading": "Expanding the learning experience",
        "text": [
          "Interactive educational applications are in development. We will introduce them as they become ready for use."
        ],
        "buttons": [
          "Register Your Interest"
        ]
      },
      {
        "label": "CTA",
        "heading": "Let’s design your next learning experience",
        "text": [
          "Share your subject, audience, learning goals, existing materials and delivery requirements. We’ll discuss a production approach that fits your needs."
        ],
        "buttons": [
          "Discuss Your Learning Project"
        ]
      }
    ]
  },
  {
    "slug": "corporate-training",
    "name": "Corporate Training Content",
    "title": "Corporate Training & Employee Learning Content | NEXTMINDS",
    "description": "Develop onboarding, employee training and professional development content with NEXTMINDS Learning Solutions.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Turn knowledge into effective learning experiences.",
        "text": [
          "Help your team learn consistently with structured, branded training materials designed around your processes, people and goals."
        ],
        "buttons": [
          "Discuss Your Training Project"
        ]
      },
      {
        "label": "Deliverables",
        "heading": "Training content tailored to your organization",
        "text": [
          "Employee onboarding, standard operating procedure training, professional development, microlearning, instructional videos, assessments, case studies and multilingual materials. We can adapt existing documentation or develop new learning materials in collaboration with your subject matter experts."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Build training that keeps pace with your business",
        "text": [
          "Our modular production approach makes it easier to review and update affected learning materials as your organization changes."
        ],
        "buttons": [
          "Request a Training Proposal"
        ]
      }
    ]
  },
  {
    "slug": "creator",
    "name": "NEXTMINDS CREATOR",
    "title": "NEXTMINDS CREATOR | Intelligent Educational & Media Production",
    "description": "Discover the proprietary NEXTMINDS production technology supporting modular educational content, multimedia workflows and human expert review.",
    "sections": [
      {
        "label": "Hero",
        "heading": "The technology behind our creative and learning capabilities.",
        "text": [
          "NEXTMINDS CREATOR is our proprietary intelligent production platform, designed to connect educational content development, creative media, brand consistency and structured quality review."
        ],
        "buttons": []
      },
      {
        "label": "Benefits",
        "heading": "Built to support professional production",
        "text": [
          "Structured production workflows help coordinate learning and multimedia content. Modular materials support targeted updates. Reusable brand assets help maintain consistency. Configurable AI evaluation and human expertise support quality review."
        ],
        "buttons": []
      },
      {
        "label": "Positioning",
        "heading": "Technology in service of better outcomes",
        "text": [
          "NEXTMINDS CREATOR supports our professional services. It is not currently offered as a standalone software subscription. Let’s discuss the educational or creative products you need."
        ],
        "buttons": [
          "Explore Learning Solutions",
          "Explore Creative Media"
        ]
      }
    ]
  },
  {
    "slug": "real-estate",
    "name": "Real Estate Solutions",
    "title": "Real Estate Technology & Property Media in Niagara | NEXTMINDS",
    "description": "Real estate software, digital marketing, HDR photography, cinematic property video and Matterport 3D walkthroughs in Niagara and Hamilton.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Technology and media for real estate professionals.",
        "text": [
          "Build client relationships, showcase properties and strengthen your online presence with connected real estate tools, digital marketing and professional property media."
        ],
        "buttons": [
          "Explore Real Estate Software",
          "Request Property Media"
        ]
      },
      {
        "label": "Technology",
        "heading": "Stay organized and visible",
        "text": [
          "Explore the NEXTMINDS Real Estate Platform for customer relationships, lead tracking, appointments and listing-related workflows. Create a digital presence that supports your professional brand."
        ],
        "buttons": [
          "Get Early Access"
        ]
      },
      {
        "label": "Property media",
        "heading": "Show properties at their best",
        "text": [
          "In collaboration with UPCA, we offer professional HDR real estate photography, cinematic property video tours and Matterport 3D walkthroughs in Niagara and Hamilton. Ask about complementary digital marketing and AI-enhanced creative options where appropriate."
        ],
        "buttons": [
          "Request Property Media"
        ]
      },
      {
        "label": "CTA",
        "heading": "Create a better real estate digital experience",
        "text": [
          "Tell us about your property, brokerage or real estate business and the solutions you need."
        ],
        "buttons": [
          "Book a Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "digital-marketing",
    "name": "Digital Marketing",
    "title": "Digital Marketing & Social Media in Niagara | NEXTMINDS",
    "description": "Premium websites, landing pages, social media content and management, Meta advertising and Google Business Profile management.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Build a digital presence that works for your business.",
        "text": [
          "From your website to your social channels and local business profile, NEXTMINDS connects creative content, marketing and technology to help you reach customers and communicate more effectively."
        ],
        "buttons": [
          "Explore Marketing Solutions",
          "Request a Proposal"
        ]
      },
      {
        "label": "Priority services",
        "heading": "Make your brand visible and memorable",
        "text": [
          "Premium cinematic and interactive websites — Tell your story with a distinctive digital experience.",
          "Landing pages — Give campaigns a focused destination with clear next steps.",
          "Social media content — Branded graphics, reels, short videos and creative assets.",
          "Social media management — Content planning, review, approval and publishing within the agreed scope.",
          "Facebook and Instagram advertising — Plan and manage campaigns aligned with your objectives.",
          "Google Business Profile management — Maintain accurate local business information and support online visibility."
        ],
        "buttons": [
          "Explore Web Design",
          "Explore Social Media",
          "Explore Advertising",
          "Explore Local Visibility"
        ]
      },
      {
        "label": "CTA",
        "heading": "Choose the level of support you need",
        "text": [
          "Create and publish your own content through the platform, or work with NEXTMINDS to manage your agreed content and campaigns."
        ],
        "buttons": [
          "Request a Marketing Proposal"
        ]
      }
    ]
  },
  {
    "slug": "web-design",
    "name": "Premium Web Design & Landing Pages",
    "title": "Cinematic Websites & Landing Page Design | NEXTMINDS Niagara",
    "description": "Premium cinematic and interactive websites, conversion-focused landing pages, e-commerce and website development for businesses.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Make your first impression unforgettable.",
        "text": [
          "Your website should communicate who you are, what you offer and why customers should choose you. NEXTMINDS creates premium cinematic, interactive and professional websites that combine storytelling, thoughtful design and practical technology."
        ],
        "buttons": [
          "View Website Portfolio",
          "Request a Quote"
        ]
      },
      {
        "label": "Services",
        "heading": "Choose the experience your business needs",
        "text": [
          "Premium cinematic websites — Immersive visual storytelling and purposeful motion.",
          "Landing pages — Clear, focused experiences for specific services and campaigns.",
          "Professional websites — Organized, responsive business websites built around customer journeys.",
          "E-commerce — Digital storefronts designed around products and purchasing workflows.",
          "Website maintenance and hosting — Available according to the project and service agreement."
        ],
        "buttons": []
      },
      {
        "label": "Approach",
        "heading": "Creative design with a business purpose",
        "text": [
          "We prioritize understandable messaging, responsive layouts, performance and accessible interactions. Where appropriate, we connect your website to CRM, booking or intelligent automation tools."
        ],
        "buttons": [
          "Discuss Your Website"
        ]
      },
      {
        "label": "CTA",
        "heading": "Your business deserves more than a generic template.",
        "text": [
          "Explore examples of our work and tell us what you want your website to accomplish."
        ],
        "buttons": [
          "View Our Work",
          "Request a Website Quote"
        ]
      }
    ]
  },
  {
    "slug": "social-media",
    "name": "Social Media Content & Management",
    "title": "Social Media Content & Management | NEXTMINDS",
    "description": "Branded graphics, reels, short videos, content planning, approval and publishing for businesses in Niagara and beyond.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Stay visible. Stay consistent. Tell your story.",
        "text": [
          "NEXTMINDS creates social media content that reflects your brand and helps you communicate with your audience. From graphics and reels to recurring content campaigns, choose the level of support that fits your business."
        ],
        "buttons": [
          "View Social Media Portfolio",
          "Request a Proposal"
        ]
      },
      {
        "label": "Services",
        "heading": "Content that fits your brand",
        "text": [
          "Branded graphics and posts, short-form videos and reels, promotional assets, content calendars and creative campaigns. We combine human creative direction, professional production and AI-enhanced workflows where appropriate."
        ],
        "buttons": []
      },
      {
        "label": "Models",
        "heading": "Your content. Your choice.",
        "text": [
          "Self-service: Create and publish your own content through the supported content calendar.",
          "Fully managed: NEXTMINDS plans, creates and publishes agreed content, with a review and approval process aligned to your service agreement."
        ],
        "buttons": [
          "Explore Service Options"
        ]
      },
      {
        "label": "CTA",
        "heading": "Let’s create a consistent digital presence",
        "text": [
          "Tell us about your business, channels, brand and content goals. We’ll propose a practical scope."
        ],
        "buttons": [
          "Request a Social Media Proposal"
        ]
      }
    ]
  },
  {
    "slug": "advertising",
    "name": "Facebook & Instagram Advertising",
    "title": "Facebook & Instagram Advertising Management | NEXTMINDS",
    "description": "Plan and manage Facebook and Instagram advertising campaigns with creative assets and landing pages aligned to business goals.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Reach the right audience with a clear message.",
        "text": [
          "Connect your advertising creative, landing pages and customer journey. NEXTMINDS helps plan and manage Facebook and Instagram campaigns around your business objectives."
        ],
        "buttons": [
          "Discuss Your Campaign"
        ]
      },
      {
        "label": "Scope",
        "heading": "Campaigns built around a practical plan",
        "text": [
          "Define the audience and objective, develop creative assets, configure agreed campaigns, monitor available performance information and refine within the agreed scope. Advertising spend and management fees are defined separately in your proposal."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Make your next campaign more focused",
        "text": [
          "Tell us your goals, audience and budget so we can discuss the right approach."
        ],
        "buttons": [
          "Request an Advertising Proposal"
        ]
      }
    ]
  },
  {
    "slug": "local-visibility",
    "name": "Google Business Profile Management",
    "title": "Google Business Profile Management in Niagara | NEXTMINDS",
    "description": "Maintain an accurate Google Business Profile and strengthen your local digital presence with NEXTMINDS.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Help local customers find accurate information about your business.",
        "text": [
          "A well-maintained Google Business Profile helps customers understand your services, location, hours and ways to contact you. We help keep your profile aligned with your business and digital presence."
        ],
        "buttons": [
          "Discuss Local Visibility"
        ]
      },
      {
        "label": "Scope",
        "heading": "Keep your business information useful",
        "text": [
          "Review business details, categories, approved photos and service information; coordinate profile updates and support professional reputation management according to your agreement."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Make your local presence consistent",
        "text": [
          "Connect your business profile with your website, content and customer contact options."
        ],
        "buttons": [
          "Request a Proposal"
        ]
      }
    ]
  },
  {
    "slug": "media-production",
    "name": "Creative Media & Multimedia Production",
    "title": "Commercial Photography, Video & AI Media | NEXTMINDS Niagara",
    "description": "Professional photography, commercial video, AI-enhanced media, remote interviews and on-location production in Niagara and Hamilton.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Bring your story to life.",
        "text": [
          "NEXTMINDS combines professional photography, video production and AI-enhanced creative workflows to produce visual content for businesses, professionals and learning projects."
        ],
        "buttons": [
          "View Media Portfolio",
          "Request a Quote"
        ]
      },
      {
        "label": "Traditional production",
        "heading": "Capture the moments and details that matter",
        "text": [
          "Commercial photography, product imagery, professional portraits, promotional videos, corporate storytelling, on-location production in Niagara and Hamilton, and remote interviews."
        ],
        "buttons": []
      },
      {
        "label": "AI-enhanced production",
        "heading": "Expand what is creatively possible",
        "text": [
          "AI-generated images and video, explainer videos, branded social media assets, digital presenters, recurring digital characters, motion graphics, narration and multilingual content adaptation. Human creative direction and review help align each production with your brand and objectives."
        ],
        "buttons": []
      },
      {
        "label": "Specialized production",
        "heading": "Media for different needs",
        "text": [
          "Real estate photography, cinematic tours and Matterport 3D walkthroughs in collaboration with UPCA. Artistic portraiture through Picture Artistry (PicArt.ca). Educational multimedia through NEXTMINDS Learning Solutions and NEXTMINDS CREATOR."
        ],
        "buttons": [
          "Explore Real Estate Media",
          "Explore Learning Solutions"
        ]
      },
      {
        "label": "CTA",
        "heading": "Let’s create something worth sharing.",
        "text": [
          "Share your brief, intended audience, format and timeline. We’ll discuss a production approach that fits your project."
        ],
        "buttons": [
          "Request a Media Quote"
        ]
      }
    ]
  },
  {
    "slug": "custom-software",
    "name": "Custom Software Development",
    "title": "Custom Software Development & Integration | NEXTMINDS",
    "description": "Custom web and mobile applications, business software, API integrations, data migration and platform customization for organizations.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Software built around the way you work.",
        "text": [
          "When standard software does not fit your requirements, NEXTMINDS helps design, develop and connect tailored technology. We build custom solutions as well as extensions to our proprietary platforms."
        ],
        "buttons": [
          "Discuss Your Software Project"
        ]
      },
      {
        "label": "Capabilities",
        "heading": "From an idea to a working solution",
        "text": [
          "Custom web and mobile applications, business workflow tools, industry-specific platforms, supported API integrations, data migration and synchronization, and tailored modules. We can also evaluate how existing systems can be extended rather than replaced."
        ],
        "buttons": []
      },
      {
        "label": "Approach",
        "heading": "Develop with a clear purpose",
        "text": [
          "We define the requirements, agree on scope and milestones, develop and test the solution, and plan deployment and ongoing support. Our approach combines software engineering, intelligent development tools and human quality review."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Let’s solve the right problem.",
        "text": [
          "Tell us about the process, application or opportunity you want to address."
        ],
        "buttons": [
          "Book a Free Discovery Meeting",
          "Discuss Your Project"
        ]
      }
    ]
  },
  {
    "slug": "industries",
    "name": "Who We Serve",
    "title": "Technology Solutions for Small Business & Education | NEXTMINDS",
    "description": "Business technology for solopreneurs, small businesses, trades, contractors, real estate professionals and educational organizations.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Solutions built around your world.",
        "text": [
          "Every business has different priorities. NEXTMINDS combines modular software, professional services and intelligent automation to help you start where you need the most support."
        ],
        "buttons": [
          "Find Your Industry"
        ]
      },
      {
        "label": "Industry cards",
        "heading": "Choose your industry",
        "text": [
          "Solopreneurs & independent professionals — Build your presence and stay organized.",
          "Small businesses — Connect customer management, marketing and operations.",
          "Trades & home services — Capture inquiries and coordinate service workflows.",
          "Contractors — Simplify estimates, customer communications and job-related processes.",
          "Real estate professionals — Manage relationships and showcase properties.",
          "Education & corporate learning — Develop content that supports learning goals."
        ],
        "buttons": [
          "Explore Solopreneurs",
          "Explore Small Businesses",
          "Explore Trades",
          "Explore Contractors",
          "Explore Real Estate",
          "Explore Education"
        ]
      },
      {
        "label": "CTA",
        "heading": "Not listed here?",
        "text": [
          "Tell us what you do and what you need. We can discuss a tailored combination of solutions."
        ],
        "buttons": [
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "solopreneurs",
    "name": "Solopreneurs & Independent Professionals",
    "title": "Solopreneur Business Software | NEXTMINDS",
    "description": "When you are responsible for everything, time matters. Connect your customer relationships, appointments, website and routine administration with solutions that fit your business.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Run your business without juggling too many tools.",
        "text": [
          "When you are responsible for everything, time matters. Connect your customer relationships, appointments, website and routine administration with solutions that fit your business."
        ],
        "buttons": [
          "Get Early Access",
          "Book a Free Discovery Meeting"
        ]
      },
      {
        "label": "Needs",
        "heading": "What we can help you achieve",
        "text": [
          "Keep contacts and follow-ups organized. Make it easy for clients to book. Create a professional online presence. Explore automation when repetitive tasks start taking too much time."
        ],
        "buttons": []
      },
      {
        "label": "Recommended starting point",
        "heading": "Start with what matters most",
        "text": [
          "Start with a website or the Business Suite; add booking, AI assistance or managed content when you need it."
        ],
        "buttons": [
          "Get Early Access",
          "Book a Free Discovery Meeting"
        ]
      },
      {
        "label": "CTA",
        "heading": "Let’s find the right starting point",
        "text": [
          "Tell us about your business or organization and the tools you already use. We can discuss a practical solution."
        ],
        "buttons": [
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "small-business",
    "name": "Small Businesses",
    "title": "Small Business CRM & Automation | NEXTMINDS",
    "description": "From your first customer to a growing team, NEXTMINDS helps bring your customer management, digital presence and operations together.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Connect the tools your small business needs.",
        "text": [
          "From your first customer to a growing team, NEXTMINDS helps bring your customer management, digital presence and operations together."
        ],
        "buttons": [
          "Explore Business Suite",
          "Book a Free Discovery Meeting"
        ]
      },
      {
        "label": "Needs",
        "heading": "What we can help you achieve",
        "text": [
          "Organize leads and customer relationships. Simplify estimates, appointments and invoices. Maintain a consistent online presence. Automate suitable routine communications."
        ],
        "buttons": []
      },
      {
        "label": "Recommended starting point",
        "heading": "Start with what matters most",
        "text": [
          "Choose modular Business Suite capabilities, a professional website, AI receptionist or fully managed digital services."
        ],
        "buttons": [
          "Explore Business Suite",
          "Book a Free Discovery Meeting"
        ]
      },
      {
        "label": "CTA",
        "heading": "Let’s find the right starting point",
        "text": [
          "Tell us about your business or organization and the tools you already use. We can discuss a practical solution."
        ],
        "buttons": [
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "trades",
    "name": "Trades & Home Services",
    "title": "Business Software & AI for Trades | NEXTMINDS",
    "description": "When you are working on-site, missed calls and scattered customer information can make it harder to stay organized. NEXTMINDS helps connect inquiries, bookings, estimates and communications.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Spend more time on the job, less time managing inquiries.",
        "text": [
          "When you are working on-site, missed calls and scattered customer information can make it harder to stay organized. NEXTMINDS helps connect inquiries, bookings, estimates and communications."
        ],
        "buttons": [
          "Request an AI Demo",
          "Get Early Access"
        ]
      },
      {
        "label": "Needs",
        "heading": "What we can help you achieve",
        "text": [
          "Capture routine inquiries with an AI receptionist. Organize customer and appointment information. Prepare estimates and invoices with available modules. Build a local website and Google Business Profile presence."
        ],
        "buttons": []
      },
      {
        "label": "Recommended starting point",
        "heading": "Start with what matters most",
        "text": [
          "Start with the Business Suite and AI reception options. Add a website, local visibility services or managed marketing according to your needs."
        ],
        "buttons": [
          "Request an AI Demo",
          "Get Early Access"
        ]
      },
      {
        "label": "CTA",
        "heading": "Let’s find the right starting point",
        "text": [
          "Tell us about your business or organization and the tools you already use. We can discuss a practical solution."
        ],
        "buttons": [
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "contractors",
    "name": "Contractors & Construction Businesses",
    "title": "Contractor Business Software | NEXTMINDS",
    "description": "Contracting businesses need a clear view of customers, estimates, communications and job-related information. NEXTMINDS offers adaptable tools and services that can grow with your workflows.",
    "sections": [
      {
        "label": "Hero",
        "heading": "From the first inquiry to the next project, stay organized.",
        "text": [
          "Contracting businesses need a clear view of customers, estimates, communications and job-related information. NEXTMINDS offers adaptable tools and services that can grow with your workflows."
        ],
        "buttons": [
          "Get Early Access",
          "Discuss Your Workflow"
        ]
      },
      {
        "label": "Needs",
        "heading": "What we can help you achieve",
        "text": [
          "Track leads and customer history. Coordinate estimates and appointments. Organize project-related communication. Explore job workflow tools and integrations as available. Showcase your work through a professional website and media."
        ],
        "buttons": []
      },
      {
        "label": "Recommended starting point",
        "heading": "Start with what matters most",
        "text": [
          "Start with the Business Suite and discuss contractor-specific configurations, AI reception and integrations."
        ],
        "buttons": [
          "Get Early Access",
          "Discuss Your Workflow"
        ]
      },
      {
        "label": "CTA",
        "heading": "Let’s find the right starting point",
        "text": [
          "Tell us about your business or organization and the tools you already use. We can discuss a practical solution."
        ],
        "buttons": [
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "real-estate-industry",
    "name": "Real Estate Professionals",
    "title": "Digital Solutions for Real Estate Professionals | NEXTMINDS",
    "description": "Real estate professionals need responsive communications, organized customer information and compelling property marketing. NEXTMINDS brings together real estate software, marketing and professional property media.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Build your brand around stronger client relationships.",
        "text": [
          "Real estate professionals need responsive communications, organized customer information and compelling property marketing. NEXTMINDS brings together real estate software, marketing and professional property media."
        ],
        "buttons": [
          "Get Early Access",
          "Explore Real Estate Solutions"
        ]
      },
      {
        "label": "Needs",
        "heading": "What we can help you achieve",
        "text": [
          "Manage leads and appointments. Build a professional real estate website. Present properties with HDR photography, cinematic video and Matterport walkthroughs in collaboration with UPCA. Explore AI reception and follow-up options as available."
        ],
        "buttons": []
      },
      {
        "label": "Recommended starting point",
        "heading": "Start with what matters most",
        "text": [
          "Explore the real estate platform, marketing and partner-delivered media services."
        ],
        "buttons": [
          "Get Early Access",
          "Explore Real Estate Solutions"
        ]
      },
      {
        "label": "CTA",
        "heading": "Let’s find the right starting point",
        "text": [
          "Tell us about your business or organization and the tools you already use. We can discuss a practical solution."
        ],
        "buttons": [
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "education",
    "name": "Education & Learning Organizations",
    "title": "Educational Content Production for Institutions & Companies | NEXTMINDS",
    "description": "NEXTMINDS Learning Solutions supports educational content production for institutions through STIC and works directly with corporations on training materials.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Create learning experiences that can evolve.",
        "text": [
          "NEXTMINDS Learning Solutions supports educational content production for institutions through STIC and works directly with corporations on training materials."
        ],
        "buttons": [
          "Explore Learning Solutions",
          "Discuss Your Project"
        ]
      },
      {
        "label": "Needs",
        "heading": "What we can help you achieve",
        "text": [
          "Develop and modernize courses. Create instructional videos, assessments and branded materials. Support modular updates and structured expert review. Adapt content to different languages and audiences."
        ],
        "buttons": []
      },
      {
        "label": "Recommended starting point",
        "heading": "Start with what matters most",
        "text": [
          "Powered by NEXTMINDS CREATOR, our production services bring structured workflows, AI-assisted evaluation and human expertise together."
        ],
        "buttons": [
          "Explore Learning Solutions",
          "Discuss Your Project"
        ]
      },
      {
        "label": "CTA",
        "heading": "Let’s find the right starting point",
        "text": [
          "Tell us about your business or organization and the tools you already use. We can discuss a practical solution."
        ],
        "buttons": [
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "portfolio",
    "name": "Portfolio",
    "title": "Website, Media & Software Portfolio | NEXTMINDS",
    "description": "Explore selected web design, social media, photography, video, AI media, software and learning projects from NEXTMINDS.",
    "sections": [
      {
        "label": "Hero",
        "heading": "See what technology and creativity can do together.",
        "text": [
          "Explore selected work across websites, social media, commercial media, real estate, software and educational content. Each project demonstrates a different way to combine technology, design and storytelling."
        ],
        "buttons": [
          "Explore Our Work"
        ]
      },
      {
        "label": "Gallery filter copy",
        "heading": "Find the work that interests you",
        "text": [
          "All • Websites • Social media • Commercial video • Real estate media • Photography • AI-generated media • Software demos • Learning content"
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Have something in mind?",
        "text": [
          "Let’s discuss what we can create for your business or organization."
        ],
        "buttons": [
          "Discuss Your Project"
        ]
      }
    ]
  },
  {
    "slug": "about",
    "name": "About NEXTMINDS",
    "title": "About NEXTMINDS | Technology Business in Niagara Since 2001",
    "description": "Learn about NEXTMINDS, our founder’s technology experience since 1989, our Canadian roots and our approach to connected business solutions.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Technology with purpose. Innovation with impact.",
        "text": [
          "NEXTMINDS is a Canadian technology and digital innovation business based in Niagara, Ontario, serving businesses, professionals and educational organizations locally and internationally. Since 2001, our focus has been helping customers make technology practical and valuable."
        ],
        "buttons": []
      },
      {
        "label": "Mission",
        "heading": "Our mission",
        "text": [
          "To help businesses and organizations achieve their goals through integrated software, intelligent automation, creative production and human expertise."
        ],
        "buttons": []
      },
      {
        "label": "Vision",
        "heading": "Our vision",
        "text": [
          "To build an ecosystem of connected technology and professional services that grows with customers, supports better learning experiences and makes innovation accessible and meaningful."
        ],
        "buttons": []
      },
      {
        "label": "History",
        "heading": "Our journey",
        "text": [
          "1989 — Our founder begins developing database software in Colombia for government, real estate and legal organizations.",
          "1991–1994 — COMPUTER SHOP offers computer assembly, sales, technical training and architectural plotting services in Colombia.",
          "2000–2001 — Our founder works at Yupi.com, a pioneering Spanish-language Internet portal.",
          "2001–2009 — NEXTMINDS begins in Miami, Florida, providing websites, e-commerce and software services.",
          "2009–2026 — NEXTMINDS expands in Niagara, Ontario, into development, digital marketing, photography and videography.",
          "2022–2026 — Our founder selects and directs a team of 33 IT professionals for a major technology initiative as part of his professional experience.",
          "2026 onward — NEXTMINDS brings proprietary software, AI automation, educational content and creative production into a connected ecosystem."
        ],
        "buttons": []
      },
      {
        "label": "Founder",
        "heading": "Carlos Eduardo Ramirez Lagos — Founder & Managing Director",
        "text": [
          "Carlos is a technology entrepreneur with professional experience dating back to 1989. He holds a bachelor’s degree in Computer Science from Universidad Industrial de Santander in Colombia. His career spans database and software development, technology entrepreneurship, e-commerce, digital marketing, multimedia and technology leadership across Colombia, the United States and Canada. He has led the selection and direction of a team of 33 IT professionals for a major technology initiative. Today, Carlos leads NEXTMINDS’ strategic direction, technology innovation and business development."
        ],
        "buttons": []
      },
      {
        "label": "Team",
        "heading": "The people behind NEXTMINDS",
        "text": [
          "Brayan — Head of AI & Software Development. Leads engineering, AI implementation and product development.",
          "Cyryl — Head of Media & Marketing. Leads multimedia production, digital marketing and creative direction."
        ],
        "buttons": []
      },
      {
        "label": "Values",
        "heading": "What guides our work",
        "text": [
          "Innovation — Find better ways to solve practical challenges.",
          "Customer success — Focus on the value we deliver.",
          "Long-term partnerships — Build relationships that evolve with our customers.",
          "Responsible artificial intelligence — Apply AI thoughtfully and responsibly.",
          "Continuous improvement — Improve our technology, services and expertise.",
          "Human-centered technology — Make technology serve people."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Let’s grow together",
        "text": [
          "Whether you are beginning your digital journey or looking for a technology partner to support your next stage, we’d love to hear from you."
        ],
        "buttons": [
          "Meet Our Team",
          "Book a Free Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "partners",
    "name": "Partners & Initiatives",
    "title": "Partners & Collaborative Initiatives | NEXTMINDS",
    "description": "Explore NEXTMINDS collaborations in educational production, real estate media, artistic photography and specialized educational resources.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Stronger solutions through collaboration.",
        "text": [
          "We work with specialized companies and initiatives to bring complementary expertise to the projects we deliver."
        ],
        "buttons": []
      },
      {
        "label": "STIC",
        "heading": "STIC — Institutional learning",
        "text": [
          "STIC manages institutional relationships and training delivery. NEXTMINDS supports educational projects with technology, content production and multimedia capabilities."
        ],
        "buttons": [
          "Explore Learning Solutions"
        ]
      },
      {
        "label": "UPCA",
        "heading": "UPCA — Real estate media",
        "text": [
          "In collaboration with UPCA, NEXTMINDS offers professional real estate photography, cinematic property tours and Matterport 3D walkthroughs."
        ],
        "buttons": [
          "Explore Real Estate Solutions"
        ]
      },
      {
        "label": "PicArt",
        "heading": "Picture Artistry — Artistic portraiture",
        "text": [
          "PicArt.ca focuses on artistic portraiture. NEXTMINDS offers commercial photography and multimedia production for business customers."
        ],
        "buttons": [
          "Visit PicArt.ca"
        ]
      },
      {
        "label": "PositiveAutism",
        "heading": "PositiveAutism — Specialized educational resources",
        "text": [
          "PositiveAutism is an independent initiative supported by NEXTMINDS through educational content production, technology and digital marketing. Its focus is accessible learning resources and guidance for autistic individuals, families, educators and caregivers."
        ],
        "buttons": [
          "Explore the Initiative"
        ]
      }
    ]
  },
  {
    "slug": "positiveautism",
    "name": "PositiveAutism Initiative",
    "title": "PositiveAutism | A NEXTMINDS Collaborative Initiative",
    "description": "Discover how NEXTMINDS supports PositiveAutism through technology, accessible educational resources, media production and marketing.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Technology and creativity for more accessible learning.",
        "text": [
          "PositiveAutism is an independent initiative focused on specialized educational resources and guidance for autistic individuals, families, educators and caregivers. NEXTMINDS supports the initiative through educational content production, digital media, technology and marketing."
        ],
        "buttons": [
          "Explore PositiveAutism"
        ]
      },
      {
        "label": "Resources",
        "heading": "Practical resources for everyday learning",
        "text": [
          "Visual learning materials, social narratives, daily living and independent living resources, communication materials, educational videos and parent and caregiver guidance. The initiative has developed a catalogue of more than 200 worksheets; check PositiveAutism for current availability."
        ],
        "buttons": []
      },
      {
        "label": "Upcoming",
        "heading": "Developing new ways to support learning",
        "text": [
          "PositiveAutism is developing video modeling resources, with interactive educational applications and personalized learning tools planned for a later phase. These resources will be introduced as they become ready."
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Discover the initiative",
        "text": [
          "Visit PositiveAutism for available resources and updates. Educational resources are intended to support learning and guidance; they do not replace individualized professional advice."
        ],
        "buttons": [
          "Visit PositiveAutism.com",
          "Register Your Interest"
        ]
      }
    ]
  },
  {
    "slug": "resources",
    "name": "Resources",
    "title": "Business Technology Resources & Insights | NEXTMINDS",
    "description": "Explore practical insights, product demonstrations, tutorials and educational resources from NEXTMINDS.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Explore ideas that help you move forward.",
        "text": [
          "Discover practical insights on business technology, intelligent automation, digital marketing, software and learning content. Our resources will grow as we share demonstrations, tutorials and perspectives from our work."
        ],
        "buttons": []
      },
      {
        "label": "Categories",
        "heading": "Explore by topic",
        "text": [
          "Business software • AI & automation • Digital presence • Creative media • Learning solutions • Product demonstrations"
        ],
        "buttons": []
      },
      {
        "label": "CTA",
        "heading": "Have a question about a topic?",
        "text": [
          "Tell us what you would like to learn about or discuss a specific challenge with our team."
        ],
        "buttons": [
          "Contact Us"
        ]
      }
    ]
  },
  {
    "slug": "founding-members",
    "name": "Founding Members / Early Access",
    "title": "NEXTMINDS Founding Members | Early Access",
    "description": "Register your interest in NEXTMINDS Business Suite and real estate software. Free early access registration with no subscription commitment.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Be part of what’s next.",
        "text": [
          "Join the NEXTMINDS founding members program to register your interest in our business software or real estate platform. We’ll share availability, onboarding options and confirmed introductory offers as they become ready."
        ],
        "buttons": [
          "Register for Early Access"
        ]
      },
      {
        "label": "Benefits",
        "heading": "Start with a conversation",
        "text": [
          "Tell us what your business needs, explore available demonstrations and help us understand the capabilities that matter most. Registration is free and does not commit you to a paid subscription."
        ],
        "buttons": []
      },
      {
        "label": "Form",
        "heading": "Register your interest",
        "text": [
          "Name • Business name (optional) • Email • Industry • Business size (optional) • Product of interest • What would you like to accomplish? (optional)",
          "Optional unchecked marketing consent: I agree to receive relevant NEXTMINDS product updates and marketing communications. I can unsubscribe at any time. See our Privacy Policy."
        ],
        "buttons": [
          "Register for Early Access"
        ]
      },
      {
        "label": "Confirmation",
        "heading": "Thank you for your interest.",
        "text": [
          "We’ve received your registration. We’ll contact you about relevant next steps and product availability. If you’d like to discuss your needs sooner, book a complimentary discovery meeting."
        ],
        "buttons": [
          "Book a Discovery Meeting"
        ]
      }
    ]
  },
  {
    "slug": "contact",
    "name": "Contact & Discovery Meeting",
    "title": "Contact NEXTMINDS | Niagara, Ontario",
    "description": "Contact NEXTMINDS in Niagara, Ontario. Book a complimentary 30-minute discovery meeting or request a demonstration or project quote.",
    "sections": [
      {
        "label": "Hero",
        "heading": "Let’s talk about what you want to achieve.",
        "text": [
          "Book a complimentary 30-minute discovery meeting to discuss your business, technology needs or project. No obligation. We’ll help you identify the next practical step."
        ],
        "buttons": [
          "Book a Free Discovery Meeting",
          "Send an Inquiry"
        ]
      },
      {
        "label": "Contact options",
        "heading": "Choose how to connect",
        "text": [
          "Request a software or AI demonstration. Discuss a website, marketing or media project. Talk about custom software or educational content. Or send a general inquiry."
        ],
        "buttons": []
      },
      {
        "label": "Contact details",
        "heading": "NEXTMINDS — Niagara, Ontario, Canada",
        "text": [
          "Email: info@nextminds.com",
          "Phone: (289) 690-1777",
          "Serving Niagara and Hamilton, with remote services for customers locally and internationally. On-location services in Niagara and Hamilton. Meetings by appointment."
        ],
        "buttons": []
      },
      {
        "label": "Inquiry form",
        "heading": "Tell us about your project",
        "text": [
          "Name • Email • Business name (optional) • Phone (optional) • Interested solution • Message",
          "We use your details to respond to your inquiry. See our Privacy Policy. Optional marketing consent is separate."
        ],
        "buttons": [
          "Send Inquiry"
        ]
      },
      {
        "label": "Confirmation",
        "heading": "Thank you for reaching out.",
        "text": [
          "Your inquiry has been received. Our team will follow up with you."
        ],
        "buttons": [
          "Explore Our Solutions"
        ]
      }
    ]
  }
];
