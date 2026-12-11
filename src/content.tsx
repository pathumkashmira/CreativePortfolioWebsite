import {normalizeLabMedia, type LabMedia} from "./labExperiments";
import { normalizeAssetType, type AssetType } from "./sceneAssetPolicy";
import { isAcademicWork } from "./workClassification";
import { normalizeCommercial, type CommercialSettings } from "./commercialConfig";
import { projectPath } from "./projectRoutes";
import { normalizeCreative, type CreativeSettings } from "./creativeConfig";
import { defaultNavigation, normalizeNavigation, type NavigationSettings } from "./navConfig";
import { defaultAboutPortrait, normalizeAboutPortrait, type AboutPortraitSettings } from "./aboutPortrait";
import { robotsPolicy, setCanonical } from "./seoPolicy";
import { absoluteUrl, siteOrigin } from "./seoUrls";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { projectId, publicAnonKey } from "../utils/supabase/info";

export const API = `https://${projectId}.supabase.co/functions/v1/make-server-49d7236d`;

export type Layout = "spotlight" | "polaroid" | "filmstrip" | "bento" | "academic";
export const LAYOUTS: { value: Layout; label: string }[] = [
  { value: "spotlight", label: "Spotlight index (cursor-follow preview)" },
  { value: "polaroid", label: "Polaroid pinboard" },
  { value: "filmstrip", label: "Film strip (auto-scrolling)" },
  { value: "bento", label: "Bento grid" },
  { value: "academic", label: "Academic stacking cards" },
];
export type Category = { id: string; name: string; description: string; layout: Layout };
export type Film = {
  title: string;
  kind: string;
  year: string;
  description: string;
  video: string;
  poster: string;
  duration: string;
  tools: string;
  client: string;
  ai: boolean;
  featured: boolean;
  visible: boolean;
};
export const TOOL_GROUPS = [
  "3D & CGI",
  "Design & post-production",
  "Creative development & AI",
  "Other tools",
] as const;
export type ToolGroup = (typeof TOOL_GROUPS)[number];
export type EducationEntry = { label: string; text: string; institution?: string; logo?: string; logoBackground?: "transparent" | "light" | "dark" };
export type StudioTool = {
  name: string;
  use: string;
  category?: ToolGroup;
  logo?: string;
  logoBackground?: "transparent" | "light" | "dark";
  // Preserve legacy scores in saved content, but do not display them.
  level?: string;
  value?: number;
};
export function toolGroup(tool: StudioTool): ToolGroup {
  if (tool.category && TOOL_GROUPS.includes(tool.category)) return tool.category;
  const name = tool.name.toLowerCase();
  if (/blender|cycles|eevee|geometry nodes|substance|zbrush|maya|houdini|cinema 4d|unreal/.test(name)) return "3D & CGI";
  if (/photoshop|illustrator|coreldraw|figma|resolve|after effects|premiere|capcut|affinity/.test(name)) return "Design & post-production";
  if (/three\.js|webgl|react|typescript|javascript|supabase|aws|chatgpt|google flow|veo|ai\b|python|node\.js/.test(name)) return "Creative development & AI";
  return "Other tools";
}

export type Section = {
  id: string;
  label: string;
  title: string;
  accent: string;
  intro: string;
  show: boolean;
};
export type Work = {
  campaignLogo?: string;
  slug?: string;
  caseStudyEnabled?: boolean;
  shareImage?: string;
  compareBefore?: string;
  compareAfter?: string;
  compareBeforeLabel?: string;
  compareAfterLabel?: string;
  caseClient?: string;
  caseRole?: string;
  caseBrief?: string;
  caseDirection?: string;
  caseProcess?: string;
  caseDeliverables?: string;
  caseOutcome?: string;
  caseProcessImages?: string[];
  title: string;
  year: string;
  description: string;
  polygons: string;
  renderer: string;
  image: string;
  video?: string;
  visible: boolean;
  category: string;
  featured: boolean;
  tags?: string;
  location?: string;
  gallery?: string[];
  subtitle?: string;
  highlight?: string;
  link?: string;
  linkLabel?: string;
};
export type ShowreelSettings = {
  enabled: boolean;
  heroButton: boolean;
  showSection: boolean;
  title: string;
  accent: string;
  description: string;
  duration: string;
  video: string;
  poster: string;
  captions: string;
};

export type Collaboration = {
  name: string;
  relationship: string;
  description: string;
  logo: string;
  logoBackground: "transparent" | "light" | "dark";
  website: string;
  visible: boolean;
};

export type Testimonial = {
  projectSlug?: string;
  name: string;
  role: string;
  country: string;
  project: string;
  quote: string;
  rating: string;
  photo: string;
  sourceLabel: string;
  sourceUrl: string;
  visible: boolean;
};

export type LabModel = {
  id: string;
  name: string;
  category: string;
  description: string;
  url: string;
  poster: string;
  visible: boolean;
  assetType?: AssetType;
  disableHero?: boolean;
  disableMaterials?: boolean;
  configuratorColors?: string;
  disableParts?: boolean;
  topologyUrl?: string;
  labLayout?: "auto" | "wide" | "square" | "portrait";
  tools?: string;
  notes?: string;
  gallery?: string;
};

export type PortfolioDocument = {
  enabled: boolean;
  url: string;
  description: string;
  updated: string;
};

export type Content = {
  creative?: CreativeSettings;
  commercial?: CommercialSettings;
  navigation: NavigationSettings;
  resources: {
    cv: PortfolioDocument;
    mediaKit: PortfolioDocument;
    showAbout: boolean;
    showFooter: boolean;
  };
  labModels: LabModel[];
  labMedia: LabMedia[];
  labIncludeBundled: boolean;
  testimonials: Testimonial[];
  collaborations: Collaboration[];
  showreel: ShowreelSettings;
  profile: {
    available: boolean;
    availability: string;
    role: string;
    intro: string;
    about: string;
    aboutPortrait: AboutPortraitSettings;
    email: string;
    whatsapp: string;
    fiverr: string;
    location: string;
    filxyStatsVerified?: boolean;
    filxyCustomers: number;
    filxyOrders: number;
    filxyRating: number;
    orvexVideo?: string;
    filxyVideo?: string;
    bio: string;
    aliases: string[];
  };
  keywords: string[];
  categories: Category[];
  films: Film[];
  filmKinds: string[];
  blog: { title: string; accent: string; intro: string; author: string };
  hero: {
    first: string;
    last: string;
    roles: string[];
    cta1: string;
    cta2: string;
    stats: { value: string; label: string }[];
    style: "liquid" | "particles" | "knot" | "particle-cinema";
  };
  theme: {
    accent: string;
    font: "studio" | "editorial" | "tech";
    glassOpacity: number;
    glassBlur: number;
    videoDim: number;
    motionDefault?: "auto" | "reduced";
  };
  sections: Section[];
  ventures: {
    period: string;
    name: string;
    subtitle: string;
    description: string;
    video: string;
    url?: string;
    linkLabel?: string;
    logo?: string;
    logoPlate?: "transparent" | "light" | "dark";
    tone?: "dark" | "accent";
    showFilxyStats?: boolean;
  }[];
  aboutFacts: { label: string; value: string }[];
  education: EducationEntry[];
  contact: { kicker: string; headline1: string; headlineOutline: string; headline2: string };
  footerNote: string;
  links: { label: string; url: string; handle?: string }[];
  works: Work[];
  capabilities: {
    title: string;
    description: string;
    video?: string;
    link?: string;
    linkLabel?: string;
  }[];
  process: { title: string; description: string }[];
  services: {
    name: string;
    price: string;
    turnaround: string;
    video?: string;
    link?: string;
    linkLabel?: string;
  }[];
  servicesNote: string;
  faqs: { question: string; answer: string }[];
  articles: { date: string; title: string; readTime: string; url: string }[];
  journey: { period: string; role: string; org: string; url?: string; details?: string; logo?: string; logoBackground?: "transparent" | "light" | "dark" }[];
  tools: StudioTool[];
  seo: { title: string; description: string; keywords: string; ogImage: string; siteUrl: string };
};

export const defaultContent: Content = {
  navigation: defaultNavigation(),
  resources: {
    cv: { enabled: false, url: "", description: "Professional experience, education and creative capabilities.", updated: "" },
    mediaKit: { enabled: false, url: "", description: "A concise introduction to my creative work, ventures and collaboration opportunities.", updated: "" },
    showAbout: true,
    showFooter: true,
  },
  labModels: [],
  labMedia: [],
  labIncludeBundled: true,
  testimonials: [],
  collaborations: [],
  showreel: {
    enabled: false,
    heroButton: true,
    showSection: true,
    title: "Ideas in motion.",
    accent: "Creativity in every frame.",
    description: "A selection of cinematic CGI, product animation, creative advertising and motion-driven visual experiments.",
    duration: "",
    video: "",
    poster: "",
    captions: "",
  },
  profile: {
    available: true,
    availability: "Available for commissions",
    role: "3D modeler, visual artist and creative director",
    intro:
      "I make product animations, industrial models and digital worlds in Blender for brands through ORVEX Creative Studio.",
    about:
      "I create product animations, industrial models and digital environments in Blender. I founded ORVEX Creative Studio to produce commercial CGI for brands, and I run Filxy Store, a digital subscriptions marketplace. Between a degree in agribusiness and chartered accountancy, I bring a producer's discipline to every render.",
    aboutPortrait: { ...defaultAboutPortrait },
    email: "pethumkashmira@gmail.com",
    whatsapp: "+94 76 966 7684",
    fiverr: "@pathumkashmira1",
    location: "Colombo, Sri Lanka · UTC+5:30",
    filxyStatsVerified: false,
    filxyCustomers: 3200,
    filxyOrders: 12900,
    filxyRating: 4.8,
    orvexVideo: "",
    filxyVideo: "",
    bio: "Pethum Kashmira is a multidisciplinary 3D artist, CGI designer and creative entrepreneur based in Sri Lanka, specializing in product visualization, cinematic animation and immersive digital experiences.\n\nAs the founder of ORVEX Creative Studio and the entrepreneur behind Filxy Store, he combines visual creativity, technology and strategic thinking to develop purposeful digital experiences.\n\nAlongside his creative practice, his academic background in Agri Business Management and ongoing studies in Chartered Accountancy bring a business-oriented perspective to every project.",
    aliases: [
      "Pethum Kashmira",
      "Pathum Kashmira",
      "pethum_kashmira",
      "pathumkashmira1",
      "pethum.dev",
      "ORVEX Creative Studio",
      "Filxy Store",
    ],
  },
  categories: [
    {
      id: "3d-cgi",
      name: "3D & CGI",
      description:
        "Blender models, renders and animation, from hard-surface props to procedural art.",
      layout: "spotlight",
    },
    {
      id: "university",
      name: "University life",
      description: "Moments from lectures, labs and campus life at the University of Ruhuna.",
      layout: "polaroid",
    },
    {
      id: "daily",
      name: "Day to day",
      description: "Everyday life, places and small stories from outside the studio.",
      layout: "filmstrip",
    },
    {
      id: "academic",
      name: "Academic",
      description: "Degrees, professional qualifications and certifications.",
      layout: "academic",
    },
    {
      id: "behind",
      name: "Behind the scenes",
      description: "Work in progress, sketches, wireframes and process.",
      layout: "bento",
    },
  ],
  films: [],
  filmKinds: ["Product promo", "Advertisement", "AI film", "Short film", "Music video"],
  blog: {
    title: "Notes on",
    accent: "3D, AI and craft.",
    intro:
      "Guides, breakdowns and lessons from the studio: modeling, lighting, AI video and building a creative business.",
    author: "Pethum Kashmira",
  },
  hero: {
    first: "Pethum",
    last: "Kashmira",
    roles: [
      "3D modeler",
      "visual artist",
      "creative director",
      "Blender specialist",
      "CGI storyteller",
    ],
    cta1: "View work ↓",
    cta2: "Start a project",
    stats: [
      { value: "Blender", label: "Expert level" },
      { value: "5.0 ★", label: "Top Rated on Fiverr" },
      { value: "2", label: "Ventures founded" },
    ],
    style: "particle-cinema",
  },
  theme: { accent: "#c6ff3d", font: "studio", glassOpacity: 55, glassBlur: 16, videoDim: 25, motionDefault: "auto" },
  sections: [
    {
      id: "clients",
      label: "Clients & collaborations",
      title: "Good work starts",
      accent: "with good people.",
      intro: "A selection of brands, teams and communities I have worked with across creative production and digital projects.",
      show: true,
    },
    {
      id: "featured",
      label: "Featured work",
      title: "Selected work,",
      accent: "every detail counted.",
      intro:
        "A hand-picked selection of the pieces I am proudest of. Browse everything else in the full archive below.",
      show: true,
    },
    {
      id: "films",
      label: "Films & AI",
      title: "Moving pictures,",
      accent: "made with AI and craft.",
      intro:
        "Realistic product promotions, advertisements and AI films. Press play on any reel to watch it on the big screen.",
      show: true,
    },
    {
      id: "archive",
      label: "All works",
      title: "Everything I make,",
      accent: "and everything I live.",
      intro:
        "Studio renders, commercial projects and creative explorations. Open any piece for photos, video and the story behind it.",
      show: true,
    },
    { id: "about", label: "About", title: "", accent: "", intro: "", show: true },
    {
      id: "process",
      label: "Process",
      title: "From brief to final frame,",
      accent: "in four moves.",
      intro: "",
      show: true,
    },
    {
      id: "ventures",
      label: "Ventures",
      title: "Two companies, one creative",
      accent: "operating system.",
      intro: "",
      show: true,
    },
    {
      id: "playground",
      label: "Creative Lab",
      title: "Inside the experiment.",
      accent: "Beyond the render.",
      intro: "Explore 3D scenes, motion studies, visual experiments and interactive node graphs.",
      show: true,
    },
    {
      id: "toolkit",
      label: "Toolkit & credentials",
      title: "Built with technology.",
      accent: "Refined through practice.",
      intro:
        "My toolkit spans 3D production, visual design and interactive creative development. Academic study and professional learning strengthen the strategy, structure and execution behind my work.",
      show: true,
    },
    {
      id: "capabilities",
      label: "Capabilities",
      title: "3D and CGI for brands,",
      accent: "products and games.",
      intro:
        "Whether you need a product launch loop, a CAD-accurate model, a virtual set or a game-ready asset pack, the work is planned for time, cost and quality from the first brief.",
      show: true,
    },
    {
      id: "pricing",
      label: "Commissions",
      title: "Work with",
      accent: "me.",
      intro: "",
      show: true,
    },
    {
      id: "blog",
      label: "Journal",
      title: "Latest from",
      accent: "the journal.",
      intro: "Articles on 3D, lighting, AI video and running a creative studio.",
      show: true,
    },
    {
      id: "testimonials",
      label: "Client feedback",
      title: "Good work.",
      accent: "In their words.",
      intro: "Feedback from people I have worked with across creative and digital projects.",
      show: true,
    },
    {
      id: "faq",
      label: "FAQ",
      title: "Good",
      accent: "questions.",
      intro: "Quick answers about packages, formats and turnaround. Anything else, send a message.",
      show: true,
    },
    { id: "journey", label: "Journey", title: "", accent: "", intro: "", show: true },
  ],
  ventures: [
    {
      period: "Founder & CEO · Dec 2026 —",
      name: "ORVEX",
      subtitle: "Creative Studio",
      description:
        "Directs work from modeling through final delivery: photorealistic product images, industrial models built to CAD specifications, atmospheric environments, virtual sets and animated brand campaigns.",
      video: "",
      url: "#contact",
      linkLabel: "Start a project with ORVEX",
      logo: "",
      logoPlate: "transparent",
      tone: "dark",
      showFilxyStats: false,
    },
    {
      period: "Founder & operator · 2025 —",
      name: "Filxy Store",
      subtitle: "Digital subscriptions marketplace",
      description:
        "ChatGPT Plus, Canva Pro, CapCut, YouTube Premium and Netflix, with WhatsApp delivery within 15 minutes and a replacement warranty.",
      video: "",
      url: "https://wa.me/94769667684",
      linkLabel: "Order on WhatsApp",
      logo: "",
      logoPlate: "transparent",
      tone: "accent",
      showFilxyStats: true,
    },
  ],
  aboutFacts: [
    {
      label: "Location",
      value: "Sri Lanka · UTC+05:30",
    },
    {
      label: "Specialization",
      value: "3D · CGI · Creative Direction",
    },
    {
      label: "Working globally",
      value: "Remote Collaborations",
    },
  ],
  education: [
    { label: "Education", text: "B.Sc. Agri Business Management, University of Ruhuna (2025—)" },
    { label: "Education", text: "Chartered Accountancy, ICASL Business Level (2025—)" },
    { label: "Training", text: "AWS Cloud Practitioner · AWS Node Runners · Leadership · Excel" },
  ],
 contact: {
  kicker: "Available for collaborations",
  headline1: "Let's bring",
  headlineOutline: "ideas",
  headline2: "to life.",
},
  footerNote: "",
  keywords: [
    "Product Animation",
    "Industrial Models",
    "Virtual Sets",
    "Procedural Art",
    "Commercial CGI",
    "Digital Environments",
  ],

  links: [
    {
      label: "LinkedIn",
      url: "https://www.linkedin.com/in/pethum_kashmira",
    },
    {
      label: "Instagram",
      url: "",
    },
    {
      label: "Behance",
      url: "",
    },
    {
      label: "ArtStation",
      url: "",
    },
    {
      label: "GitHub",
      url: "",
    },
    {
      label: "YouTube",
      url: "",
    },
    {
      label: "Facebook",
      url: "https://www.facebook.com/pathumkashmira1",
    },
    {
      label: "Fiverr",
      url: "https://www.fiverr.com/pathumkashmira1",
    },
    {
      label: "X / Twitter",
      url: "",
    },
    {
      label: "TikTok",
      url: "",
    },
    {
      label: "CGTrader",
      url: "",
    },
    {
      label: "Dribbble",
      url: "",
    },
  ],

  works: [
    {
      title: "Titan Visor MK-IV",
      year: "2026",
      description:
        "A helmet study in machined titanium and worn brass. Rim lighting picks out the joined panels, modeled to subdivide smoothly.",
      polygons: "82,140 polygons",
      renderer: "Cycles",
      image: "/works/1.png",
      visible: true,
      category: "3d-cgi",
      featured: true,
    },
    {
      title: "Sector 04 — Wet Corridor",
      year: "2026",
      description:
        "A subterranean passage lit through steam. Reflections in puddles carry the overhead light along the corridor.",
      polygons: "298,400 polygons",
      renderer: "Eevee Next + Cycles",
      image: "/works/2.png",
      visible: true,
      category: "3d-cgi",
      featured: true,
    },
    {
      title: "Titanium Audio",
      year: "2026",
      description:
        "Audio hardware visualisation. Brushed-metal dials and acoustic mesh show how studio reflections reveal different finishes.",
      polygons: "192,800 polygons",
      renderer: "Cycles",
      image: "/works/3.png",
      visible: true,
      category: "3d-cgi",
      featured: true,
    },
    {
      title: "Liquid Artifact 07",
      year: "2025",
      description:
        "A chrome ribbon generated in Geometry Nodes. Thin-film iridescence shifts the colour across its folds.",
      polygons: "123,900 polygons",
      renderer: "Cycles",
      image: "/works/4.png",
      visible: true,
      category: "3d-cgi",
      featured: true,
    },
    {
      title: "Vault Props Pack",
      year: "2025",
      description:
        "Containers, battery units and field terminals built for games, sharing PBR materials and a limited geometry budget.",
      polygons: "19,250 triangles",
      renderer: "Viewport + Unity",
      image: "/works/5.png",
      visible: true,
      category: "3d-cgi",
      featured: true,
    },
    {
      title: "Warchief Bust",
      year: "2025",
      description:
        "A character sculpt built around facial tension, scar tissue and heavy fabric folds, lit clay-style to keep detail legible.",
      polygons: "4,820,000 polygons",
      renderer: "Cycles",
      image: "/works/6.png",
      visible: true,
      category: "3d-cgi",
      featured: true,
    },
    {
      title: "B.Sc. (Hons) Agri Business Management",
      subtitle: "University of Ruhuna · Faculty of Agriculture",
      year: "May 2025 — present",
      description:
        "Degree in progress. Areas of study include supply chains, agribusiness economics and the use of technology in operations.",
      polygons: "",
      renderer: "",
      image: "",
      visible: true,
      category: "academic",
      featured: false,
      tags: "supply chains, agribusiness economics, operations",
      highlight: "In progress",
    },
    {
      title: "Chartered Accountancy, Business Level",
      subtitle: "Institute of Chartered Accountants of Sri Lanka",
      year: "Jul 2025 — present",
      description:
        "Professional qualification in progress. Areas of study include financial management, auditing and corporate governance.",
      polygons: "",
      renderer: "",
      image: "",
      visible: true,
      category: "academic",
      featured: false,
      tags: "financial management, auditing, governance",
      highlight: "In progress",
    },
    {
      title: "AWS Cloud Practitioner Essentials",
      subtitle: "Amazon Web Services",
      year: "2024",
      description: "Foundational cloud concepts, services and security on AWS.",
      polygons: "",
      renderer: "",
      image: "",
      visible: true,
      category: "academic",
      featured: false,
      tags: "cloud, aws",
    },
    {
      title: "AWS Node Runners for BNB Chain",
      subtitle: "Amazon Web Services",
      year: "2024",
      description: "Running and operating blockchain nodes on AWS infrastructure.",
      polygons: "",
      renderer: "",
      image: "",
      visible: true,
      category: "academic",
      featured: false,
      tags: "blockchain, aws",
    },
    {
      title: "Transformational Leadership",
      subtitle: "Professional development",
      year: "2023",
      description: "Leadership and team-building course.",
      polygons: "",
      renderer: "",
      image: "",
      visible: true,
      category: "academic",
      featured: false,
      tags: "leadership",
    },
    {
      title: "Work Smarter with Microsoft Excel",
      subtitle: "Business analytics",
      year: "2023",
      description: "Spreadsheet analysis and workflow efficiency.",
      polygons: "",
      renderer: "",
      image: "",
      visible: true,
      category: "academic",
      featured: false,
      tags: "excel, analytics",
    },
  ],
  capabilities: [
    {
      title: "Product animation",
      description:
        "360-degree product loops and animated brand campaigns with studio lighting, textured materials and animated cameras.",
    },
    {
      title: "Photorealistic product visualization",
      description:
        "Path-traced stills of hardware, devices and consumer products for e-commerce, packaging and launch pages.",
    },
    {
      title: "Industrial 3D modeling",
      description:
        "Subdivision-ready, CAD-accurate models with 4K/8K texture maps and Blender source files.",
    },
    {
      title: "Virtual sets & environments",
      description:
        "Atmospheric digital environments and virtual sets with volumetric lighting for video, ads and stills.",
    },
    {
      title: "Game-ready assets",
      description:
        "Props and hard-surface packs with shared PBR materials and tight polygon budgets for Unity and real-time engines.",
    },
    {
      title: "Characters & procedural art",
      description:
        "High-resolution sculpts and Geometry Nodes generative visuals for key art, album covers and motion work.",
    },
  ],
  process: [
    {
      title: "Brief & estimate",
      description:
        "Scope, references and a realistic estimate of time and cost before a single vertex is placed.",
    },
    {
      title: "Model",
      description:
        "Mesh detail goes where it matters; repeating or organic shapes are generated procedurally in Geometry Nodes.",
    },
    {
      title: "Light & render",
      description:
        "Lighting is designed to reveal the surface, then path-traced in Cycles or previewed in Eevee Next.",
    },
    {
      title: "Deliver",
      description:
        "Final renders or animation, subdivision-ready meshes, 4K/8K texture maps and Blender source files.",
    },
  ],
  services: [
    { name: "Product animation in Blender", price: "$100", turnaround: "4 days" },
    { name: "3D modeling & texturing", price: "$50", turnaround: "2–3 days" },
    { name: "Commercial CGI & virtual sets", price: "$150", turnaround: "3–5 days" },
  ],
  servicesNote:
    "The basic animation package includes a 15-second 360° product loop in 1080p, studio lighting, textured materials, two revisions and commercial usage rights. Modeling includes subdivision-ready meshes, 4K/8K texture maps and Blender source files. Top Rated on Fiverr (@pathumkashmira1).",
  faqs: [
    {
      question: "What is in the basic animation package?",
      answer:
        "A 15-second, 360-degree product loop in 1080p with studio lighting, textured materials, two revisions and commercial usage rights.",
    },
    {
      question: "Can you deliver above 1080p?",
      answer: "Yes. The wider animation listing advertises output up to 4K at 60 fps.",
    },
    {
      question: "What do I receive with modeling work?",
      answer: "Subdivision-ready meshes, 4K/8K texture maps and the Blender source files.",
    },
    {
      question: "Do you handle motion and sound?",
      answer: "Motion commissions can include animated cameras, virtual sets and sound design.",
    },
    {
      question: "How long does a project take?",
      answer:
        "Listed turnarounds are 2–3 days for modeling and texturing, 4 days for product animation and 3–5 days for commercial CGI and virtual sets.",
    },
  ],
  articles: [
    {
      date: "12 Jan 2026",
      title: "Precision Quad Topology & Sub-D Modeling in Blender",
      readTime: "7 min",
      url: "",
    },
    {
      date: "18 Feb 2026",
      title: "Cinematic Lighting Principles: From Gallery Stills to Virtual Sets",
      readTime: "6 min",
      url: "",
    },
    {
      date: "5 Aug 2026",
      title: "Cursor AI Student Discount: How to Get Cursor Pro Free for 1 Year",
      readTime: "4 min",
      url: "",
    },
  ],
  journey: [
    { period: "Dec 2026 — now", role: "Founder & CEO", org: "ORVEX Creative Studio" },
    { period: "2025 — now", role: "Founder & operator", org: "Filxy Store" },
    { period: "2025 — now", role: "Freelance 3D & visual designer", org: "Fiverr" },
    { period: "2024", role: "Community moderator & visual designer", org: "Movement Labs" },
    { period: "2023 — 2024", role: "Node operator", org: "Vana Foundation" },
    { period: "2021 — 2024", role: "Independent study in visual art & 3D", org: "Self-directed" },
  ],
  tools: [
    { name: "Blender 4.x", level: "Expert", value: 98, use: "Modeling and sculpting" },
    { name: "Cycles", level: "Core", value: 92, use: "Path-traced final renders" },
    { name: "Eevee Next", level: "Core", value: 88, use: "Real-time lighting and previews" },
    {
      name: "Geometry Nodes",
      level: "Advanced",
      value: 84,
      use: "Procedural geometry and splines",
    },
    {
      name: "Substance Painter",
      level: "Advanced",
      value: 82,
      use: "PBR materials and fine surface detail",
    },
    { name: "Photoshop", level: "Advanced", value: 80, use: "Compositing and image finishing" },
    { name: "Figma", level: "Advanced", value: 78, use: "Interface layouts and design systems" },
    {
      name: "ZBrush",
      level: "Proficient",
      value: 70,
      use: "Anatomy and high-resolution sculpting",
    },
    {
      name: "Three.js / WebGL",
      level: "Proficient",
      value: 68,
      use: "Interactive 3D graphics for the web",
    },
    { name: "Illustrator / CorelDRAW", level: "Proficient", value: 66, use: "Vector graphics" },
  ],
  seo: {
    title: "Pethum Kashmira | CGI & Creative Direction",
    description:
      "Pethum Kashmira is a Sri Lankan 3D artist and creative director working across CGI, product animation, creative advertising and digital experiences.",
    keywords:
      "Pethum Kashmira, Pathum Kashmira, pethum.dev, 3D artist Sri Lanka, CGI, product animation, creative direction, creative advertising, digital experiences",
    ogImage: "/works/1.png",
    siteUrl: "https://pethum.dev",
  },
};

/** Reserve saved slugs before assigning names to new and legacy projects. */
const slugifyWork = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export function normalizeWorkSlugs(works: Work[]): Work[] {
  const used = new Set<string>();
  const slugs = works.map(w => {
    const slug = slugifyWork(w.slug || "");
    if (!slug || used.has(slug)) return "";
    used.add(slug); return slug;
  });
  return works.map((w,i) => {
    let slug = slugs[i];
    if (!slug) {
      const base = slugifyWork(w.title) || "project";
      slug = base; let n = 2;
      while (used.has(slug)) slug = `${base}-${n++}`;
      used.add(slug);
    }
    return { ...w, slug, caseStudyEnabled: w.caseStudyEnabled ?? true };
  });
}
export const projectHref = (work: Work) => projectPath(work.slug || slugifyWork(work.title) || "project");
defaultContent.works = normalizeWorkSlugs(defaultContent.works);

/** Merge saved content over defaults so older saves never break newer fields */
function merge(saved: Partial<Content> | null): Content {
  if (!saved) return defaultContent;
  const out = { ...defaultContent, ...saved } as Content;
  out.creative = normalizeCreative(saved.creative);
  out.commercial = normalizeCommercial(saved.commercial);
  out.navigation = normalizeNavigation(saved.navigation);
  out.profile = { ...defaultContent.profile, ...(saved.profile ?? {}), aboutPortrait: normalizeAboutPortrait(saved.profile?.aboutPortrait) };
  const normalizeDocument = (entry: Partial<PortfolioDocument> | undefined, fallback: PortfolioDocument): PortfolioDocument => ({
    enabled: typeof entry?.enabled === "boolean" ? entry.enabled : fallback.enabled,
    url: typeof entry?.url === "string" ? entry.url : fallback.url,
    description: typeof entry?.description === "string" ? entry.description : fallback.description,
    updated: typeof entry?.updated === "string" ? entry.updated : fallback.updated,
  });
  out.resources = {
    cv: normalizeDocument(saved.resources?.cv, defaultContent.resources.cv),
    mediaKit: normalizeDocument(saved.resources?.mediaKit, defaultContent.resources.mediaKit),
    showAbout: saved.resources?.showAbout ?? defaultContent.resources.showAbout,
    showFooter: saved.resources?.showFooter ?? defaultContent.resources.showFooter,
  };
  out.seo = { ...defaultContent.seo, ...(saved.seo ?? {}) };
  if (!saved.categories?.length) out.categories = defaultContent.categories;
  out.categories = out.categories.map((c) => ({ ...c, layout: c.layout ?? "bento" }));
  out.hero = { ...defaultContent.hero, ...(saved.hero ?? {}) };
  out.showreel = { ...defaultContent.showreel, ...(saved.showreel ?? {}) };
  out.collaborations = Array.isArray(saved.collaborations)
    ? saved.collaborations.map((entry) => ({
        name: entry.name ?? "",
        relationship: entry.relationship ?? "",
        description: entry.description ?? "",
        logo: entry.logo ?? "",
        logoBackground: entry.logoBackground ?? "transparent",
        website: entry.website ?? "",
        visible: entry.visible ?? false,
      }))
    : [];
  // Old published content and local drafts may not contain testimonials yet.
  const reviewText = (value: unknown) => typeof value === "string" ? value : "";
  out.testimonials = Array.isArray(saved.testimonials)
    ? saved.testimonials.filter((entry) => entry && typeof entry === "object").map((entry) => ({
        name: reviewText(entry.name),
        role: reviewText(entry.role),
        country: reviewText(entry.country),
        project: reviewText(entry.project),
        projectSlug: reviewText(entry.projectSlug),
        quote: reviewText(entry.quote),
        rating: /^[1-5]$/.test(String(entry.rating)) ? String(entry.rating) : "",
        photo: reviewText(entry.photo),
        sourceLabel: reviewText(entry.sourceLabel),
        sourceUrl: reviewText(entry.sourceUrl),
        visible: entry.visible === true,
      }))
    : [];
  out.labIncludeBundled = saved.labIncludeBundled !== false;
  out.labModels = Array.isArray(saved.labModels)
    ? saved.labModels.filter((m) => m && typeof m === "object").map((m, i) => ({
        id: reviewText(m.id) || `lab-${i}`,
        name: reviewText(m.name),
        category: reviewText(m.category),
        description: reviewText(m.description),
        url: reviewText(m.url),
        poster: reviewText(m.poster),
        visible: m.visible === true,
        assetType: normalizeAssetType(m.assetType),
        disableHero: m.disableHero === true,
        disableMaterials: m.disableMaterials === true,
        configuratorColors: reviewText(m.configuratorColors).slice(0,500),
        disableParts: m.disableParts === true,
        topologyUrl: reviewText(m.topologyUrl),
        tools: reviewText(m.tools).slice(0,240),
        notes: reviewText(m.notes).slice(0,6000),
        gallery: reviewText(m.gallery).slice(0,24000),
        labLayout: m.labLayout === "wide" || m.labLayout === "square" || m.labLayout === "portrait" ? m.labLayout : "auto",
      })) : [];
  out.labMedia = normalizeLabMedia(saved.labMedia);
  out.theme = { ...defaultContent.theme, ...(saved.theme ?? {}) };
  out.contact = { ...defaultContent.contact, ...(saved.contact ?? {}) };
  // Upgrade legacy toolkit entries without replacing saved tools or uploaded logos.
  out.tools = (saved.tools ?? defaultContent.tools).map((tool) => ({
    ...tool,
    category: toolGroup(tool),
    logo: tool.logo ?? "",
    logoBackground: tool.logoBackground ?? "transparent",
  }));
  // keep any section added in a later version, preserving the saved order
  const savedSecs = (saved.sections ?? []).map((x) => ({
    ...(defaultContent.sections.find((d) => d.id === x.id) ?? x),
    ...x,
  }));
  defaultContent.sections.forEach((d, i) => {
    if (!savedSecs.some((x) => x.id === d.id))
      savedSecs.splice(Math.min(i, savedSecs.length), 0, d);
  });
  out.sections = (savedSecs.length ? savedSecs : defaultContent.sections).map(s => s.id === "archive" && s.intro === "Studio renders, university days, everyday moments and academic milestones. Each chapter has its own rhythm. Open any piece for photos, video and the story behind it." ? { ...s, intro: "Studio renders, commercial projects and creative explorations. Open any piece for photos, video and the story behind it." } : s);
  // Refresh the previous toolkit heading without replacing independently edited CMS copy.
  out.sections = out.sections.map(s => {
    if (s.id !== "toolkit" || s.title !== "Powered by technology." || s.accent !== "Driven by creativity.") return s;
    const next = defaultContent.sections.find(x => x.id === "toolkit")!;
    const legacyIntro = [
      "A multidisciplinary toolkit for 3D production, visual design, AI-assisted filmmaking and creative development. I combine creative tools and technical workflows to turn ideas into digital experiences.",
      "A multidisciplinary toolkit combining 3D production, visual design, AI powered filmmaking and creative development. I integrate artistic expertise with emerging technologies to build efficient workflows and meaningful digital experiences.",
    ];
    return { ...s, label: s.label === "Creative toolkit" ? next.label : s.label, title: next.title, accent: next.accent, intro: legacyIntro.includes(s.intro.trim()) ? next.intro : s.intro };
  });
  out.sections = out.sections.map(s => s.id === "playground" ? {...s, label:s.label === "3D Lab" ? "Creative Lab" : s.label, title:s.title === "Explore in 3D." ? "Inside the experiment." : s.title, intro:s.intro === "An interactive look at the geometry behind the final image. Rotate, zoom and switch rendering modes to explore the models in real time." ? defaultContent.sections.find(x=>x.id==="playground")!.intro : s.intro} : s);
  out.films = saved.films ?? [];
  out.filmKinds = saved.filmKinds?.length ? saved.filmKinds : defaultContent.filmKinds;
  out.blog = { ...defaultContent.blog, ...(saved.blog ?? {}) };
  // Match legacy defaults by name, never by array position (ventures are reorderable).
  // Preserve an explicitly empty array so deleting all ventures works correctly.
  const normalizeVenture = (v: Content["ventures"][number]): Content["ventures"][number] => {
    const defaults = defaultContent.ventures.find((d) => d.name.trim().toLowerCase() === v.name.trim().toLowerCase());
    const filxy = /^filxy(?:\s+store)?$/i.test(v.name.trim());
    return {
      ...defaults,
      ...v,
      logo: v.logo ?? "",
      logoPlate: v.logoPlate ?? "transparent",
      tone: v.tone ?? (filxy ? "accent" : "dark"),
      showFilxyStats: v.showFilxyStats ?? filxy,
    };
  };
  out.ventures = Array.isArray(saved.ventures)
    ? saved.ventures.map(normalizeVenture)
    : defaultContent.ventures.map((v, i) => normalizeVenture({
        ...v,
        video: (i ? saved.profile?.filxyVideo : saved.profile?.orvexVideo) ?? v.video,
      }));
  // academic entries and the academic category arrived later: add them to older saves
  if (saved.works && !out.categories.some((c) => c.id === "academic")) {
    out.categories = [
      ...out.categories,
      defaultContent.categories.find((c) => c.id === "academic")!,
    ];
  }
  out.works = normalizeWorkSlugs((saved.works ?? defaultContent.works).map((w) => ({
    ...w,
    category: w.category || out.categories[0].id,
    featured: w.featured ?? true,
  })));
  return out;
}

export async function api<T = any>(
  path: string,
  opts: { method?: string; body?: unknown; token?: string | null; form?: FormData } = {},
): Promise<T> {
  const headers: Record<string, string> = { Authorization: `Bearer ${publicAnonKey}` };
  if (opts.token) headers["X-Admin-Token"] = opts.token;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${API}${path}`, {
    cache: "no-store",
    method: opts.method ?? (opts.body !== undefined || opts.form ? "POST" : "GET"),
    headers,
    body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

const Ctx = createContext<{ content: Content; loaded: boolean; setContent: (c: Content) => void }>({
  content: defaultContent,
  loaded: false,
  setContent: () => {},
});
export const useContent = () => useContext(Ctx).content;
export const useContentCtx = () => useContext(Ctx);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content>(defaultContent);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    api<{ content: Partial<Content> | null }>("/content")
      .then((r) => setContent(merge(r.content)))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);
  return (
    <Ctx.Provider value={{ content, loaded, setContent: (c) => setContent(merge(c)) }}>
      {children}
    </Ctx.Provider>
  );
}

export { merge };

/** Keep title, meta tags and JSON-LD in sync with dashboard content */
export function useSeo(c: Content) {
  useEffect(() => {
    const site = siteOrigin(c.seo.siteUrl, location.origin);
    const abs = (u: string) => absoluteUrl(u, site);
    const setMeta = (sel: string, attr: string, val: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(sel);
      if (!el) {
        el = document.createElement("meta");
        const m = sel.match(/\[(\w+(?::\w+)?)="([^"]+)"\]/);
        if (m) el.setAttribute(m[1], m[2]);
        document.head.appendChild(el);
      }
      el.setAttribute(attr, val);
    };
    document.title = c.seo.title;
    setMeta('meta[name="robots"]', "content", robotsPolicy());
    setMeta('meta[property="og:type"]', "content", "website");
    setMeta('meta[property="og:url"]', "content", site + "/");
    setMeta('meta[name="description"]', "content", c.seo.description);
    document.head.querySelectorAll('meta[name="keywords"]').forEach(node => node.remove());
    setMeta('meta[property="og:title"]', "content", c.seo.title);
    setMeta('meta[property="og:description"]', "content", c.seo.description);
    const shareImage = abs(c.seo.ogImage) || abs("/works/1.png");
    setMeta('meta[property="og:image"]', "content", shareImage);
    setMeta('meta[property="og:image:alt"]', "content", `Selected portfolio work by ${c.hero.first} ${c.hero.last}`);
    setMeta('meta[name="twitter:title"]', "content", c.seo.title);
    setMeta('meta[name="twitter:description"]', "content", c.seo.description);
    setMeta('meta[name="twitter:image"]', "content", shareImage);
    setCanonical(`${site}/`);
    const graph = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": `${site}/#website`,
          url: `${site}/`,
          name: c.seo.title,
          description: c.seo.description,
          inLanguage: "en",
        },
        {
          "@type": "Person",
          "@id": `${site}/#person`,
          name: `${c.hero.first} ${c.hero.last}`,
          alternateName: c.profile.aliases.filter(Boolean),
          url: `${site}/`,
          image: shareImage,
          description: c.profile.bio,
          email: `mailto:${c.profile.email}`,
          jobTitle: c.profile.role,
          sameAs: c.links.filter(l => /^https?:\/\//i.test(l.url)).map(l => abs(l.url)).filter(Boolean),
        },
        ...(c.sections.some(s => (s.id === "archive" || s.id === "featured") && s.show) ? [{
          "@type": "ItemList",
          name: "Portfolio works",
          itemListElement: c.works
            .filter((w) => w.visible && !isAcademicWork(w) && (c.sections.some(s => s.id === "archive" && s.show) || w.featured))
            .map((w, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "CreativeWork",
                name: w.title,
                ...(w.caseStudyEnabled !== false ? { url: abs(projectHref(w)) } : {}),
                description: w.description,
                image: abs(w.image),
                genre: c.categories.find((x) => x.id === w.category)?.name,
                keywords: w.tags,
                locationCreated: w.location || undefined,
                creator: { "@id": `${site}/#person` },
              },
            })),
        }] : []),
        ...(c.sections.some(s => s.id === "faq" && s.show) ? [{
          "@type": "FAQPage",
          mainEntity: c.faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }] : []),
      ],
    };
    const ld = document.head.querySelector('script[type="application/ld+json"]');
    if (ld) ld.textContent = JSON.stringify(graph);
  }, [c]);
}
