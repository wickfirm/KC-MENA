export const BUSINESS_DETAIL_SLUGS = [
  "real-estate-development",
  "real-estate",
  "f-and-b",
  "global-businesses",
] as const;

export type BusinessDetailSlug = (typeof BUSINESS_DETAIL_SLUGS)[number];

import type { TypeScale } from "@/lib/type-style";
import type { FormDelivery } from "@/lib/form-delivery";
import type { SectionDef, SectionLayout } from "@/lib/section-layout";

export type BusinessCallout = {
  eyebrow: string;
  heading: string;
  body: string;
  href: string;
  label: string;
  hidden?: boolean;
  typeStyle?: TypeScale;
  /** "map" renders the global-location strip, "ir" the two-column IR band. */
  variant?: "generic" | "map" | "ir";
};

export type BusinessDetailContent = {
  version: 1;
  type?: TypeScale;
  /** Which sections the page shows, and in what order. Before a page has one, each section's own `hidden` decides. */
  layout?: SectionLayout;
  /** "side-by-side" (the default) shows the callouts as distinct cards in one band; "stacked" puts each in its own band. */
  calloutsLayout?: "side-by-side" | "stacked";
  hero: { title: string; image: string; hidden?: boolean; typeStyle?: TypeScale };
  overview: { eyebrow: string; heading: string; body?: string };
  /** Detailed track-record layout used by the Global Business reference page. */
  platformMetrics?: {
    primary: Array<{ value: string; label: string }>;
    sectors: Array<{ value: string; label: string; detail: string }>;
    source: { label: string; href: string };
  };
  metrics?: Array<{ value: string; label: string }>;
  metricsSource?: { label: string; href: string };
  /** "Three businesses, one platform." band (global-businesses only). */
  bizBand?: { eyebrow: string; heading: string; body: string };
  /** Location cards inside the "map" callout (global-businesses only). */
  locations?: Array<{ country: string; city: string; line: string; image: string; mapUrl: string; mapLabel?: string }>;
  callouts?: BusinessCallout[];
  /** Trailing contact band. */
  contactSection?: boolean;
  contact?: {
    eyebrow: string;
    heading: string;
    officeLabel: string;
    officeLines: string[];
    mapUrl: string;
    mapLabel: string;
    contactLabel: string;
    body: string;
    phone: string;
    email: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    submitLabel: string;
    successMessage: string;
    nameLabel?: string;
    emailLabel?: string;
    phoneLabel?: string;
    messageLabel?: string;
    hidden?: boolean;
    typeStyle?: TypeScale;
  } & FormDelivery;
  projectsHeading?: string;
  projectsEyebrow?: string;
  sections: Array<{
    eyebrow: string;
    heading: string;
    body: string;
    image: string;
    action?: { label: string; href: string; external?: boolean; hidden?: boolean };
    hidden?: boolean;
    typeStyle?: TypeScale;
  }>;
};

const details: Record<BusinessDetailSlug, BusinessDetailContent> = {
  "real-estate-development": {
    version: 1,
    hero: { title: "Development", image: "/images/reference/real-estate-development-hero.webp" },
    overview: {
      eyebrow: "By The Numbers",
      heading: "A development business that connects land strategy, product creation, capital structuring, and sales execution across Dubai and the wider GCC.",
    },
    metrics: [{ value: "14,000", label: "Sales Experience Center (sq ft)" }, { value: "20–30", label: "Staff Capacity" }, { value: "452,389", label: "Built-Up Area (sq ft)" }, { value: "203,575", label: "Gross Sellable Area (GSA, sq ft)" }],
    metricsSource: { label: "As of February 28, 2026", href: "https://kasumigaseki.co.jp/en/ir/" },
    contactSection: true,
    contact: { eyebrow: "Contact Us", heading: "Let our team get back to you.", officeLabel: "Dubai Office", officeLines: ["Dubai Hills Estate", "Business Park 4, Dubai, UAE", "Office 304-305"], mapUrl: "https://maps.app.goo.gl/xESmJtGHPZvotgkJ6", mapLabel: "Open in Maps ↗", contactLabel: "Get in Touch", body: "Reach the Kasumigaseki MENA team for corporate, investor, and business enquiries.", phone: "+971 43 88 3099", email: "info.dubai@kasumigaseki.co.jp", subjectLabel: "Enquiry Type", subjectPlaceholder: "Development, Investment, F&B...", submitLabel: "Send Enquiry", successMessage: "Thank you — your enquiry has been received. Our team will be in touch shortly." },
    sections: [
      { eyebrow: "Development Strategy", heading: "Development starts with strategy, but commercialization has to be built in from day one.", body: "Kasumigaseki's model starts by creating value before vertical construction begins: sourcing land, refining the product, shaping the planning strategy, and setting the capital roadmap early. That is how margins are protected before the market starts pricing the project.", image: "/images/Reception kpd.webp", action: { label: "Discuss development", href: "/contact-us/" } },
      { eyebrow: "Development Process", heading: "The model moves from land value to development, launch, and stabilized exit with a clear capital roadmap.", body: "The GCC model expands into project-specific SPEs and JVs, including cooperation with Daito Trust Construction, so Kasumigaseki can control product quality, sales, and execution deeper into the cycle.", image: "/images/sales center b2.webp" },
      { eyebrow: "Meydan Horizon", heading: "Sales execution and customer experience are built into the development model.", body: "Meydan Horizon is the first branded residential development, planned as a landmark mixed-use project with 452,389 sq ft of built-up area on a 28,273 sq ft plot and 203,575 sq ft of gross sellable area. The Business Bay sales center adds a dedicated launch layer with 14,000 sq ft of client, meeting, cafe, and backend workspace for 20 to 30 staff.", image: "/images/reference/real-estate-development-hero.webp", action: { label: "Contact the team", href: "/contact-us/" } },
    ],
  },
  "real-estate": {
    version: 1,
    hero: { title: "Investment & Asset Management", image: "/images/reference/real-estate-hero.webp" },
    overview: { eyebrow: "By The Numbers", heading: "A regional investment and asset management business built around disciplined underwriting, selective market access, and long-term value creation." },
    metrics: [
      { value: "4", label: "Key Dubai Districts" },
      { value: "$156.5M", label: "Active Assets" },
      { value: "$304.4M", label: "Total Investment" },
      { value: "60", label: "Units across total investment exposure" },
      { value: "26 + 3", label: "Current Units + Plots" },
    ],
    metricsSource: { label: "As of February 28, 2026", href: "https://kasumigaseki.co.jp/en/ir/" },
    contactSection: true,
    contact: { eyebrow: "Contact Us", heading: "Discuss an investment opportunity.", officeLabel: "Dubai Office", officeLines: ["Dubai Hills Estate", "Business Park 4, Dubai, UAE", "Office 304-305"], mapUrl: "https://maps.app.goo.gl/xESmJtGHPZvotgkJ6", mapLabel: "Open in Maps ↗", contactLabel: "Get in Touch", body: "Reach the Kasumigaseki MENA team for corporate, investor, and business enquiries.", phone: "+971 43 88 3099", email: "info.dubai@kasumigaseki.co.jp", subjectLabel: "Enquiry Type", subjectPlaceholder: "Development, Investment, F&B...", submitLabel: "Send Enquiry", successMessage: "Thank you — your enquiry has been received. Our team will be in touch shortly." },
    sections: [
      { eyebrow: "Investment & Asset Management", heading: "This is not a listings business. It is an investment business.", body: "Kasumigaseki MENA identifies inefficiencies in product, location, pricing, and timing. The current Dubai portfolio spans high-performing districts including Downtown, Dubai Hills, Hartland, and Palm Jumeirah.", image: "/images/stower-furnished.webp", action: { label: "Investment enquiries", href: "/contact-us/" } },
      { eyebrow: "Why Dubai, Why Now", heading: "The thesis is built on growth, liquidity, and international relevance.", body: "The long-term market case is supported by continued population growth, infrastructure expansion, Dubai's 2040 urban master plan, and globally mobile investors seeking security, connectivity, and a tax-efficient base.", image: "/images/imperial avenue view.webp" },
      { eyebrow: "Platform Role", heading: "The proposition is built around access, discipline, and market logic.", body: "The business supports more than acquisition: it covers sourcing, underwriting, financial modeling, transaction support, asset strategy after closing, repositioning, leasing logic, resale preparation, and development planning.", image: "/images/reference/real-estate-highlight.webp", action: { label: "Contact the team", href: "/contact-us/" } },
    ],
  },
  "f-and-b": {
    version: 1,
    hero: { title: "Food & Beverage", image: "/images/reference/fnb-hero.webp" },
    overview: { eyebrow: "Business Snapshot", heading: "A Tokyo-rooted dining concept in Dubai built around Neo-Japanese cuisine, charcoal fire, premium ingredients from Japan, and hospitality designed to leave a mark." },
    metrics: [{ value: "Vida", label: "Emirates Hills" }, { value: "Neo", label: "Japanese Cuisine" }, { value: "Charcoal", label: "Fire-Led Menu" }, { value: "Keigo Abe", label: "Chef-Led Concept" }],
    metricsSource: { label: "As of February 28, 2026", href: "https://kasumigaseki.co.jp/en/ir/" },
    contactSection: true,
    contact: { eyebrow: "Contact Us", heading: "Let our team get back to you.", officeLabel: "Dubai Office", officeLines: ["Dubai Hills Estate", "Business Park 4, Dubai, UAE", "Office 304-305"], mapUrl: "https://maps.app.goo.gl/xESmJtGHPZvotgkJ6", mapLabel: "Open in Maps ↗", contactLabel: "Get in Touch", body: "Reach the Kasumigaseki MENA team for corporate, investor, and business enquiries.", phone: "+971 43 88 3099", email: "info.dubai@kasumigaseki.co.jp", subjectLabel: "Enquiry Type", subjectPlaceholder: "Development, Investment, F&B...", submitLabel: "Send Enquiry", successMessage: "Thank you — your enquiry has been received. Our team will be in touch shortly." },
    sections: [
      { eyebrow: "Food & Beverage", heading: "Authentic Japanese dining, translated for Dubai without diluting the craft.", body: "Kasumigaseki Restaurant is positioned as a Japanese dining experience brought from Tokyo to a global audience. The concept blends disciplined technique with a contemporary expression, giving Dubai a restaurant that feels both premium and current.", image: "/images/f&b.webp", action: { label: "Vida Emirates Hills", href: "https://maps.app.goo.gl/i2oFuHW3icgJj1378?g_st=ac", external: true } },
      { eyebrow: "Chef & Menu", heading: "The kitchen is led by chef Keigo Abe.", body: "With Michelin-selected recognition in Tokyo, the menu moves across seasonal ingredients, charcoal-fired dishes, omakase-inspired moments, and plates designed for both discovery and repeat visits.", image: "/images/reference/fnb-highlight.webp", action: { label: "F&B enquiries", href: "/contact-us/" } },
      { eyebrow: "Dubai Positioning", heading: "The concept wins because food, room, and service are all aligned.", body: "The Food & Beverage business is built around craft, atmosphere, and memorability: credible technique, luxury without noise, and a setting designed for destination dining and repeat business.", image: "/images/reference/fnb-hero.webp", action: { label: "Contact the team", href: "/contact-us/" } },
    ],
  },
  "global-businesses": {
    version: 1,
    hero: { title: "Global Business", image: "/images/logistics_home.webp" },
    overview: {
      eyebrow: "Our global businesses",
      heading: "Creating value through a disciplined global platform.",
      body: "Our project pipeline and assets under management span Logistics, Hotel Business, Healthcare, and overseas markets, each business held to the same standard of discipline and governance as our Tokyo-headquartered parent.",
    },
    platformMetrics: {
      primary: [{ value: "$5.17B", label: "Total Project Value & AUM" }, { value: "129", label: "Projects in Pipeline & Under Management" }],
      sectors: [
        { value: "$2.33B", label: "Logistics", detail: "29 projects" },
        { value: "$2.30B", label: "Hotel Business", detail: "68 projects" },
        { value: "$0.28B", label: "Healthcare", detail: "17 projects" },
        { value: "$0.19B", label: "Overseas / Other", detail: "9 projects" },
      ],
      source: { label: "As of February 28, 2026", href: "https://kasumigaseki.co.jp/en/ir/" },
    },
    metrics: [
      { value: "$5.17B", label: "Total Project Value & AUM" },
      { value: "129", label: "Projects in Pipeline & Under Management" },
    ],
    bizBand: {
      eyebrow: "Our global businesses",
      heading: "Three businesses, one platform.",
      body: "Beyond the region, Kasumigaseki Capital operates established, branded businesses across the following sectors.",
    },
    locations: [
      { country: "Japan", city: "Tokyo", line: "Tokyo, Japan", image: "/images/location-tokyo.webp", mapUrl: "https://www.google.com/maps/search/?api=1&query=Tokyo+Japan", mapLabel: "View on map ↗" },
      { country: "United Arab Emirates", city: "Dubai", line: "Dubai, United Arab Emirates", image: "/images/location-dubai.webp", mapUrl: "https://www.google.com/maps/search/?api=1&query=Dubai+United+Arab+Emirates", mapLabel: "View on map ↗" },
      { country: "Malaysia", city: "Kuala Lumpur", line: "Kuala Lumpur, Malaysia", image: "/images/location-kuala-lumpur.webp", mapUrl: "https://www.google.com/maps/search/?api=1&query=Kuala+Lumpur+Malaysia", mapLabel: "View on map ↗" },
      { country: "United States", city: "Miami", line: "Miami, Florida, USA", image: "/images/location-miami.webp", mapUrl: "https://www.google.com/maps/search/?api=1&query=Miami+Florida", mapLabel: "View on map ↗" },
    ],
    callouts: [
      { eyebrow: "Where We Operate", heading: "Explore our global business map.", body: "View Kasumigaseki Capital's business locations and project network through the interactive map.", href: "https://map.kasumigaseki.ae/", label: "Explore Our Global Businesses", variant: "map" },
      { eyebrow: "Investors & Media", heading: "Investor Relations.", body: "For financial disclosures, IR presentations, and the latest news from Kasumigaseki Capital, visit our parent company's official Investor Relations page.", href: "https://kasumigaseki.co.jp/en/ir/", label: "View Investor Relations", variant: "ir" },
    ],
    sections: [
      { eyebrow: "Logistics", heading: "Cold, dry, and automated — built as one network.", body: "LOGI FLAG and COLD X NETWORK combine dry, chilled, frozen, and automated supply-chain infrastructure across Japan.", image: "/images/logistics_home.webp", action: { label: "Visit website", href: "https://logiflag.com/", external: true } },
      { eyebrow: "Hotel Business", heading: "Five brands, one hospitality platform.", body: "FAV Hospitality Group spans seven x seven, edit x seven, FAV, BASE LAYER HOTEL, and HOTEL FORK & KNIFE.", image: "/images/hotel business.webp", action: { label: "Visit website", href: "https://favhospitalitygroup.com/", external: true } },
      { eyebrow: "Healthcare", heading: "Medically ready environments, built around dignity.", body: "KC Welfare and the CLASWELL model develop medically ready environments with resident dignity at the center.", image: "/images/healthcare-stack-1.webp", action: { label: "Visit website", href: "https://kc-welfare.co.jp/", external: true } },
    ],
  },
};

export const DEFAULT_BUSINESS_DETAILS = details;

/** The sections a business page has, top to bottom. The introduction and the numbers share one band. */
export function businessSections(content: BusinessDetailContent): SectionDef[] {
  const sections: SectionDef[] = [
    { key: "hero", label: "Hero", pinned: true },
    { key: "intro", label: "Introduction (heading and text)", group: "platform" },
    { key: "numbers", label: "Numbers", group: "platform" },
  ];
  if (content.bizBand) sections.push({ key: "biz-band", label: "Businesses heading" });
  if (content.sections.length) sections.push({ key: "content", label: "Business sections" });
  if (content.callouts?.length) sections.push({ key: "callouts", label: "Callouts" });
  sections.push({ key: "projects", label: "Projects" });
  if (content.contact) sections.push({ key: "contact", label: "Contact section" });
  return sections;
}

/** The sections hidden on a business page saved before layouts existed. */
export function businessLegacyHidden(content: BusinessDetailContent, key: string): boolean {
  if (key === "projects") return !content.projectsHeading;
  if (key === "contact") return content.contactSection === false || content.contact?.hidden === true;
  return false;
}

export function isBusinessDetailSlug(value: string): value is BusinessDetailSlug {
  return BUSINESS_DETAIL_SLUGS.includes(value as BusinessDetailSlug);
}

export function isBusinessDetailContent(value: unknown): value is BusinessDetailContent {
  const content = value as Partial<BusinessDetailContent> | null;
  return Boolean(
    content &&
      content.version === 1 &&
      typeof content.hero?.title === "string" &&
      typeof content.hero?.image === "string" &&
      typeof content.overview?.eyebrow === "string" &&
      typeof content.overview?.heading === "string" &&
      (content.metrics === undefined || (Array.isArray(content.metrics) && content.metrics.every((metric) => typeof metric?.value === "string" && typeof metric?.label === "string"))) &&
      (content.metricsSource === undefined || (typeof content.metricsSource.label === "string" && typeof content.metricsSource.href === "string")) &&
      (content.bizBand === undefined || (typeof content.bizBand?.eyebrow === "string" && typeof content.bizBand?.heading === "string" && typeof content.bizBand?.body === "string")) &&
      (content.locations === undefined || (Array.isArray(content.locations) && content.locations.every((location) => typeof location?.country === "string" && typeof location?.city === "string" && typeof location?.line === "string" && typeof location?.image === "string" && typeof location?.mapUrl === "string" && (location?.mapLabel === undefined || typeof location.mapLabel === "string")))) &&
      (content.callouts === undefined || (Array.isArray(content.callouts) && content.callouts.every((callout) => typeof callout?.eyebrow === "string" && typeof callout?.heading === "string" && typeof callout?.body === "string" && typeof callout?.href === "string" && typeof callout?.label === "string" && (callout?.variant === undefined || callout.variant === "generic" || callout.variant === "map" || callout.variant === "ir")))) &&
      (content.contactSection === undefined || typeof content.contactSection === "boolean") &&
      (content.contact === undefined || (typeof content.contact?.eyebrow === "string" && typeof content.contact?.heading === "string" && typeof content.contact?.officeLabel === "string" && Array.isArray(content.contact?.officeLines) && content.contact.officeLines.every((line) => typeof line === "string") && typeof content.contact?.mapUrl === "string" && typeof content.contact?.mapLabel === "string" && typeof content.contact?.contactLabel === "string" && typeof content.contact?.body === "string" && typeof content.contact?.phone === "string" && typeof content.contact?.email === "string" && typeof content.contact?.subjectLabel === "string" && typeof content.contact?.subjectPlaceholder === "string" && typeof content.contact?.submitLabel === "string" && typeof content.contact?.successMessage === "string")) &&
      (content.projectsHeading === undefined || typeof content.projectsHeading === "string") &&
      (content.projectsEyebrow === undefined || typeof content.projectsEyebrow === "string") &&
      Array.isArray(content.sections) &&
      content.sections.length > 0 &&
      content.sections.every((section) =>
        typeof section?.eyebrow === "string" &&
        typeof section?.heading === "string" &&
        typeof section?.body === "string" &&
        typeof section?.image === "string" &&
        (section.action === undefined || (typeof section.action.label === "string" && typeof section.action.href === "string" && (section.action.external === undefined || typeof section.action.external === "boolean")))
      )
  );
}

/** Fill DB-saved content with the delivered defaults for any field the CMS
 *  entry does not provide yet (sections added after the initial save). */
export function withBusinessDefaults(slug: BusinessDetailSlug, content: BusinessDetailContent): BusinessDetailContent {
  const defaults = DEFAULT_BUSINESS_DETAILS[slug];
  return {
    ...defaults,
    ...content,
    hero: { ...defaults.hero, ...content.hero },
    overview: { ...defaults.overview, ...content.overview },
    platformMetrics: content.platformMetrics ?? defaults.platformMetrics,
    contact: content.contact ?? defaults.contact,
    projectsHeading: content.projectsHeading || defaults.projectsHeading || "Selected projects",
    projectsEyebrow: content.projectsEyebrow || defaults.projectsEyebrow || "Our Projects",
    // Saved business pages predate some added metrics. Keep their edited values,
    // while appending any new default metrics so public and CMS views stay aligned.
    metrics: content.metrics ? [...content.metrics, ...(defaults.metrics?.slice(content.metrics.length) ?? [])] : defaults.metrics,
    sections: content.sections.map((section, index) => ({
      ...defaults.sections[index],
      ...section,
      action: section.action ?? defaults.sections[index]?.action,
    })),
  };
}
