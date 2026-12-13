/**
 * The public-site content contract.
 *
 * JSONB is deliberately retained for flexible page composition, but every
 * document is constrained to a page template and a small set of known
 * modules. The admin UI should render form controls for these definitions;
 * it must not expose this document as a raw JSON editor.
 */

import type { SectionDef, SectionLayout } from "@/lib/section-layout";
import type { TypeScale } from "@/lib/type-style";

export type LinkField = {
  label: string;
  href: string;
  external?: boolean;
  hidden?: boolean;
};

export function showLink(link?: { label?: string; href?: string; hidden?: boolean } | null): boolean {
  return Boolean(link && !link.hidden && link.label && link.href);
}

export type ImageField = {
  src: string;
  alt: string;
};

export type ContentModule =
  | {
      id: string;
      type: "hero";
      kicker?: string;
      heading: string;
      body?: string;
      image?: ImageField;
      videoSrc?: string;
      scrollLabel?: string;
      hidden?: boolean;
      typeStyle?: TypeScale;
    }
  | {
      id: string;
      type: "rich-text";
      eyebrow?: string;
      heading?: string;
      body: string;
      hidden?: boolean;
      typeStyle?: TypeScale;
    }
  | {
      id: string;
      type: "metrics";
      eyebrow?: string;
      heading?: string;
      /** `hidden` takes one number off the page; the others close the gap. */
      items: Array<{ value: string; label: string; note?: string; hidden?: boolean }>;
      source?: LinkField;
      action?: LinkField;
      hidden?: boolean;
      typeStyle?: TypeScale;
    }
  | {
      id: string;
      type: "feature-grid";
      eyebrow?: string;
      heading: string;
      body?: string;
      items: Array<{
        title: string;
        body?: string;
        image?: ImageField;
        link?: LinkField;
        tags?: string[];
      }>;
      hidden?: boolean;
      typeStyle?: TypeScale;
    }
  | {
      id: string;
      type: "location-grid";
      eyebrow?: string;
      heading: string;
      body?: string;
      locations: Array<{
        label: string;
        city: string;
        address: string;
        image: ImageField;
        mapLink?: LinkField;
      }>;
      hidden?: boolean;
      typeStyle?: TypeScale;
    }
  | {
      /** A media-led card band, used by the Home page's News & Updates section. */
      id: string;
      type: "media-grid";
      eyebrow?: string;
      items: Array<{
        title: string;
        body?: string;
        image?: ImageField;
        videoSrc?: string;
        link?: LinkField;
        tags?: string[];
      }>;
      hidden?: boolean;
      typeStyle?: TypeScale;
    }
  | {
      id: string;
      type: "call-to-action";
      eyebrow?: string;
      heading: string;
      body?: string;
      action: LinkField;
      form?: {
        nameLabel: string;
        emailLabel: string;
        emailPlaceholder: string;
        phoneLabel: string;
        interestLabel: string;
        interests: string[];
        messageLabel: string;
        submitLabel: string;
        consent: string;
        successMessage: string;
        hidden?: boolean;
        recipientEmail?: string;
        emailSubject?: string;
        delivery?: "inbox" | "email" | "both";
        errorMessage?: string;
      };
      hidden?: boolean;
      typeStyle?: TypeScale;
    };

export type ModuleType = ContentModule["type"];

export type ModuleDocument = {
  version: 1;
  template: TemplateKey;
  modules: ContentModule[];
  /** Overrides the site-wide type for this page. Blank roles keep the site setting. */
  type?: TypeScale;
  /** Which modules the page shows, and in what order. Before a document has one, each module's `hidden` decides. */
  layout?: SectionLayout;
};

export type TemplateKey =
  | "home"
  | "about"
  | "business-overview"
  | "business-detail"
  | "news-index"
  | "legal";

export type TemplateDefinition = {
  label: string;
  allowed: readonly ModuleType[];
  required: readonly ModuleType[];
};

export const PAGE_TEMPLATES: Record<TemplateKey, TemplateDefinition> = {
  home: {
    label: "Home",
    allowed: ["hero", "rich-text", "metrics", "feature-grid", "location-grid", "media-grid", "call-to-action"],
    required: ["hero", "feature-grid", "call-to-action"],
  },
  about: {
    label: "About",
    allowed: ["hero", "rich-text", "metrics", "feature-grid", "call-to-action"],
    required: ["hero", "rich-text", "call-to-action"],
  },
  "business-overview": {
    label: "Business overview",
    allowed: ["hero", "rich-text", "feature-grid", "call-to-action"],
    required: ["hero", "feature-grid", "call-to-action"],
  },
  "business-detail": {
    label: "Business detail",
    allowed: ["hero", "rich-text", "metrics", "feature-grid", "call-to-action"],
    required: ["hero", "rich-text", "call-to-action"],
  },
  "news-index": {
    label: "News index",
    allowed: ["hero", "rich-text", "feature-grid", "call-to-action"],
    required: ["hero"],
  },
  legal: {
    label: "Legal",
    allowed: ["rich-text"],
    required: ["rich-text"],
  },
};

export type ModuleDocumentIssue = {
  path: string;
  message: string;
};

/** Lightweight server-side guard used by page APIs before writing JSONB. */
export function validateModuleDocument(value: unknown): ModuleDocumentIssue[] {
  if (!isRecord(value)) return [{ path: "content", message: "Content must be an object." }];
  if (value.version !== 1) return [{ path: "content.version", message: "Unsupported content version." }];
  if (!isTemplateKey(value.template)) return [{ path: "content.template", message: "Unknown page template." }];
  if (!Array.isArray(value.modules)) return [{ path: "content.modules", message: "Modules must be a list." }];

  const definition = PAGE_TEMPLATES[value.template];
  const issues: ModuleDocumentIssue[] = [];
  const seen = new Set<string>();
  const moduleTypes = new Set<ModuleType>();

  value.modules.forEach((module, index) => {
    const path = `content.modules[${index}]`;
    if (!isRecord(module) || typeof module.id !== "string" || !module.id.trim()) {
      issues.push({ path, message: "Every module needs an id." });
      return;
    }
    if (seen.has(module.id)) issues.push({ path: `${path}.id`, message: "Module ids must be unique." });
    seen.add(module.id);
    if (!isModuleType(module.type) || !definition.allowed.includes(module.type)) {
      issues.push({ path: `${path}.type`, message: "This module is not allowed on the selected template." });
      return;
    }
    moduleTypes.add(module.type);
    if (["hero", "feature-grid", "location-grid", "call-to-action"].includes(module.type) && typeof module.heading !== "string") {
      issues.push({ path: `${path}.heading`, message: "A heading is required." });
    }
    if (module.type === "rich-text" && typeof module.body !== "string") {
      issues.push({ path: `${path}.body`, message: "Text content is required." });
    }
    if (module.type === "metrics" && (!Array.isArray(module.items) || module.items.length === 0)) {
      issues.push({ path: `${path}.items`, message: "At least one metric is required." });
    }
    if (["feature-grid", "media-grid"].includes(module.type) && (!Array.isArray(module.items) || module.items.length === 0)) {
      issues.push({ path: `${path}.items`, message: "At least one feature card is required." });
    }
    if (module.type === "location-grid" && (!Array.isArray(module.locations) || module.locations.length === 0)) {
      issues.push({ path: `${path}.locations`, message: "At least one location is required." });
    }
    if (module.type === "call-to-action" && (!isRecord(module.action) || typeof module.action.label !== "string" || typeof module.action.href !== "string")) {
      issues.push({ path: `${path}.action`, message: "A call-to-action label and URL are required." });
    }
  });

  definition.required.forEach((type) => {
    if (!moduleTypes.has(type)) issues.push({ path: "content.modules", message: `The ${type} module is required for ${definition.label}.` });
  });

  return issues;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isModuleType(value: unknown): value is ModuleType {
  return typeof value === "string" && ["hero", "rich-text", "metrics", "feature-grid", "location-grid", "media-grid", "call-to-action"].includes(value);
}

function isTemplateKey(value: unknown): value is TemplateKey {
  return typeof value === "string" && value in PAGE_TEMPLATES;
}
