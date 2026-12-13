import { describe, expect, it } from "vitest";
import { type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import HomePageView from "./HomePageView";
import AboutPageView, { quoted } from "./AboutPageView";
import BusinessDetailPageView from "./BusinessDetailPageView";
import LocalBusinessPageView from "./LocalBusinessPageView";
import type { ContentModule, ModuleDocument } from "@/lib/content-modules";
import { DEFAULT_HOME_CONTENT } from "@/lib/home-content";
import { DEFAULT_ABOUT_CONTENT, type AboutContent } from "@/lib/about-content";
import { DEFAULT_BUSINESS_DETAILS, type BusinessDetailContent } from "@/lib/business-detail-content";
import { DEFAULT_LOCAL_BUSINESS, type LocalBusinessContent } from "@/lib/local-business-content";
import type { PublicProject } from "@/lib/projects";

/**
 * Each page view reads the section layout the editor saves (`layout.order` / `layout.hidden` inside the
 * page content) and decides what to show. These assertions pin the public result of the CMS's
 * Sections panel, page by page, without a database: hiding leaves no empty band, moving keeps every
 * section, and a page saved before layouts existed still follows its old `hidden` flags.
 */
function clone<T>(value: T): T {
  return structuredClone(value);
}

/** The page's markup from <main> on. The <style> tags before it name the same classes in CSS. */
function renderPage(element: ReactElement): string {
  const html = renderToStaticMarkup(element);
  const start = html.indexOf("<main");
  if (start < 0) throw new Error("the page rendered no <main>");
  return html.slice(start);
}

/** The class list of each section directly under <main>, in the order the page shows them. */
function topLevelSections(html: string): string[] {
  const classes: string[] = [];
  let depth = 0;
  for (const match of html.matchAll(/<section\b([^>]*)>|<\/section>/g)) {
    if (match[0] === "</section>") depth -= 1;
    else if (++depth === 1) classes.push(/class="([^"]*)"/.exec(match[1])?.[1] ?? "");
  }
  return classes;
}

/** The id of each section that has one, top to bottom. */
function anchorOrder(html: string): string[] {
  return [...html.matchAll(/<section[^>]*\bid="([^"]+)"/g)].map((match) => match[1]);
}

function occurrences(html: string, pattern: RegExp): number {
  return (html.match(pattern) ?? []).length;
}

describe("HomePageView — sections", () => {
  const home = (change: (document: ModuleDocument) => void = () => {}) => {
    const copy = clone(DEFAULT_HOME_CONTENT);
    change(copy);
    return copy;
  };
  const render = (document: ModuleDocument) => renderPage(<HomePageView document={document} />);

  it("shows the seven sections top to bottom", () => {
    expect(topLevelSections(render(home()))).toEqual([
      "hero",
      "about",
      "section",
      "section locations",
      "section global-band dark-before-dark",
      "section global-band dark-after-dark",
      "section lead",
    ]);
  });

  it("hides the switched-off sections and closes the gap", () => {
    const html = render(home((document) => { document.layout = { hidden: ["locations", "news-updates"] }; }));
    expect(anchorOrder(html)).toEqual(["about", "local", "global", "lead"]);
  });

  it("shows the sections in the saved order", () => {
    const html = render(home((document) => {
      document.layout = { order: ["news-updates", "hero", "locations", "local-businesses", "contact", "about", "group-metrics", "global-businesses"] };
    }));
    expect(anchorOrder(html)).toEqual(["news-updates", "locations", "local", "lead", "about", "global"]);
  });

  it("keeps the sections a saved order does not mention, in their usual places", () => {
    const html = render(home((document) => { document.layout = { order: ["hero", "news-updates"] }; }));
    expect(anchorOrder(html)).toEqual(["news-updates", "about", "local", "locations", "global", "lead"]);
  });

  it("keeps the text and the numbers in one band wherever it moves", () => {
    const html = render(home((document) => {
      document.layout = { order: ["hero", "local-businesses", "group-metrics", "about", "locations", "global-businesses", "news-updates", "contact"] };
    }));
    expect(anchorOrder(html)).toEqual(["local", "about", "locations", "global", "news-updates", "lead"]);
    expect(occurrences(html, /class="about-platform/g)).toBe(1);
  });

  it("puts whichever of the text and the numbers comes first on the left", () => {
    const defaultHtml = render(home());
    expect(defaultHtml.indexOf('class="about-left"')).toBeLessThan(defaultHtml.indexOf('class="about-right"'));
    const html = render(home((document) => { document.layout = { order: ["hero", "group-metrics", "about"] }; }));
    expect(html.indexOf('class="about-right"')).toBeLessThan(html.indexOf('class="about-left"'));
  });
});

describe("HomePageView — divider between dark bands", () => {
  const render = (layout?: ModuleDocument["layout"]) => {
    const document = clone(DEFAULT_HOME_CONTENT);
    if (layout) document.layout = layout;
    return renderPage(<HomePageView document={document} />);
  };

  it("closes the first of two dark bands early and rules off the second", () => {
    const html = render();
    expect(html).toContain('class="section global-band dark-before-dark" id="global"');
    expect(html).toContain('class="section global-band dark-after-dark" id="news-updates"');
  });

  it("leaves the light section between dark bands alone", () => {
    expect(render()).toContain('class="section locations" id="locations"');
  });

  it("moves with the sections", () => {
    const html = render({ hidden: ["locations"] });
    expect(html).toContain('class="section global-band dark-after-dark dark-before-dark" id="global"');
    const moved = render({ order: ["hero", "news-updates", "local-businesses", "about", "group-metrics", "locations", "global-businesses", "contact"] });
    expect(moved).toContain('class="section global-band dark-before-dark" id="news-updates"');
    expect(moved).toContain('class="section dark-after-dark" id="local"');
    expect(moved).toContain('class="section locations" id="locations"');
  });
});

describe("HomePageView — pages saved before layouts existed", () => {
  const render = (document: ModuleDocument) => renderPage(<HomePageView document={document} />);
  const hideModule = (document: ModuleDocument, id: string) => {
    const module = document.modules.find((candidate) => candidate.id === id);
    if (!module) throw new Error(`no module ${id}`);
    module.hidden = true;
  };

  it("follow each module's own hidden flag", () => {
    const document = clone(DEFAULT_HOME_CONTENT);
    hideModule(document, "locations");
    expect(render(document)).not.toContain('id="locations"');
  });

  it("are overruled once a layout is saved", () => {
    const document = clone(DEFAULT_HOME_CONTENT);
    hideModule(document, "locations");
    document.layout = { order: ["hero", "locations"] };
    expect(anchorOrder(render(document))).toEqual(["locations", "about", "local", "global", "news-updates", "lead"]);
  });
});

describe("HomePageView — numbers", () => {
  const render = (change?: (document: ModuleDocument, items: Extract<ContentModule, { type: "metrics" }>["items"]) => void) => {
    const document = clone(DEFAULT_HOME_CONTENT);
    const metrics = document.modules.find((candidate) => candidate.id === "group-metrics");
    if (metrics?.type !== "metrics") throw new Error("no metrics module");
    change?.(document, metrics.items);
    return renderPage(<HomePageView document={document} />);
  };
  const rows = (html: string) => html.match(/<div class="stat-row(?: stat-row-lead)?">/g) ?? [];

  it("lays the numbers out as a table, the first row the largest", () => {
    const html = render();
    expect(rows(html)).toHaveLength(5);
    expect(rows(html)[0]).toBe('<div class="stat-row stat-row-lead">');
    // the name sits on the left, the value on the right
    expect(html.indexOf("Global AUM")).toBeLessThan(html.indexOf("$5.17B"));
  });

  it("take a switched-off number off the page", () => {
    const html = render((_document, items) => { items[1].hidden = true; });
    expect(rows(html)).toHaveLength(4);
    expect(html).not.toContain("$2.33B");
    expect(html).toContain("$5.17B");
  });

  it("make the next one the lead row when the first is off", () => {
    const html = render((_document, items) => { items[0].hidden = true; });
    expect(rows(html)[0]).toBe('<div class="stat-row stat-row-lead">');
    expect(html).not.toContain("$5.17B");
    expect(html.indexOf("stat-row-lead")).toBeLessThan(html.indexOf("$2.33B"));
    expect(html.indexOf("$2.33B")).toBeLessThan(html.indexOf("$2.30B"));
  });

  it("leave the text on its own when the numbers are switched off", () => {
    const html = render((document) => { document.layout = { hidden: ["group-metrics"] }; });
    expect(html).toContain("about-platform-single");
    expect(html).not.toContain("stat-table");
    expect(html).not.toContain("stat-know-more");
  });

  it("leave the numbers on their own when the text is switched off", () => {
    const html = render((document) => { document.layout = { hidden: ["about"] }; });
    expect(html).toContain("about-platform-single");
    expect(html).toContain("stat-table");
    expect(html).toContain("stat-know-more");
  });
});

describe("HomePageView — cards", () => {
  it("number the cards in their saved order", () => {
    const document = clone(DEFAULT_HOME_CONTENT);
    const local = document.modules.find((candidate) => candidate.id === "local-businesses");
    if (local?.type !== "feature-grid") throw new Error("no local businesses module");
    local.items = [local.items[2], local.items[0], local.items[1]];
    const html = renderPage(<HomePageView document={document} />);
    const card = (title: string) => html.search(new RegExp(`<h3[^>]*>${title}</h3>`));
    expect(card("Food &amp; Beverage")).toBeGreaterThan(-1);
    expect(card("Food &amp; Beverage")).toBeLessThan(card("Development"));
    expect(card("Development")).toBeLessThan(card("Investment &amp; Asset Management"));
  });
});

describe("AboutPageView — sections", () => {
  const about = (change: (content: AboutContent) => void = () => {}) => {
    const copy = clone(DEFAULT_ABOUT_CONTENT);
    change(copy);
    return copy;
  };
  const render = (content: AboutContent) => renderPage(<AboutPageView content={content} />);

  it("shows the five sections top to bottom", () => {
    expect(topLevelSections(render(about()))).toEqual(["hero", "section", "section ceo-section", "vm-dark", "phil-section"]);
  });

  it("hides the switched-off sections without leaving an empty band", () => {
    const html = render(about((content) => { content.layout = { hidden: ["lines", "chairman"] }; }));
    expect(topLevelSections(html)).toEqual(["hero", "section", "vm-dark", "phil-section"]);
    expect(html).not.toContain("about-lines");
    expect(html).toContain("about-stats");
  });

  it("moves the numbers above the overview text", () => {
    const html = render(about((content) => { content.layout = { order: ["hero", "numbers", "intro", "lines", "chairman", "vision", "philosophy"] }; }));
    expect(html.indexOf('class="about-stats"')).toBeLessThan(html.indexOf('class="intro-bold"'));
  });

  it("puts the business lines first", () => {
    const html = render(about((content) => { content.layout = { order: ["hero", "lines", "intro", "numbers", "chairman", "vision", "philosophy"] }; }));
    expect(html.indexOf('class="about-biz"')).toBeLessThan(html.indexOf('class="intro-bold"'));
    expect(html.indexOf('class="intro-bold"')).toBeLessThan(html.indexOf('class="about-stats"'));
  });

  it("moves a whole band", () => {
    const html = render(about((content) => { content.layout = { order: ["hero", "intro", "numbers", "lines", "vision", "chairman", "philosophy"] }; }));
    expect(topLevelSections(html)).toEqual(["hero", "section", "vm-dark", "section ceo-section", "phil-section"]);
  });

  it("hides the business lines alone", () => {
    const html = render(about((content) => { content.layout = { hidden: ["lines"] }; }));
    expect(html).not.toContain("about-lines");
    expect(html).toContain("about-stats");
    expect(html).toContain("intro-bold");
  });

  it("follows the old hidden flag when the page has no layout", () => {
    const html = render(about((content) => { content.overview.hidden = true; }));
    expect(topLevelSections(html)).toEqual(["hero", "section ceo-section", "vm-dark", "phil-section"]);
  });
});

describe("AboutPageView — quotation marks", () => {
  const render = (change: (content: AboutContent) => void = () => {}) => {
    const copy = clone(DEFAULT_ABOUT_CONTENT);
    change(copy);
    return renderPage(<AboutPageView content={copy} />);
  };

  it("prints the bare words once they are switched off, only where they are", () => {
    const html = render((content) => { content.chairman.quotes = false; content.visionMission[0].quotes = false; });
    expect(html).toContain(">Our direction is clear");
    expect(html).toContain(">To be the most trusted");
    expect(html).toContain("“We are driven");
    expect(occurrences(html, /“/g)).toBe(1);
  });

  it("shows them by default", () => {
    expect(occurrences(render(), /“/g)).toBe(3);
  });

  it("quoted()", () => {
    expect(quoted("a", undefined)).toBe("“a”");
    expect(quoted("a", true)).toBe("“a”");
    expect(quoted("a", false)).toBe("a");
  });
});

const CONTACT: NonNullable<BusinessDetailContent["contact"]> = {
  eyebrow: "Contact Us",
  heading: "Let our team get back to you.",
  officeLabel: "Dubai Office",
  officeLines: ["Dubai Hills Estate", "Office 304-305"],
  mapUrl: "https://maps.example.com/",
  mapLabel: "Open in Maps",
  contactLabel: "Get in Touch",
  body: "",
  phone: "+971 4 000 0000",
  email: "info@example.com",
  subjectLabel: "Enquiry Type",
  subjectPlaceholder: "",
  submitLabel: "Send Enquiry",
  successMessage: "Thank you.",
};

describe("BusinessDetailPageView — sections", () => {
  const globalPage = (change: (content: BusinessDetailContent) => void = () => {}) => {
    const copy = clone(DEFAULT_BUSINESS_DETAILS["global-businesses"]);
    change(copy);
    return copy;
  };
  const withContact = (change: (content: BusinessDetailContent) => void = () => {}) => globalPage((content) => { content.contact = clone(CONTACT); change(content); });
  const render = (content: BusinessDetailContent, projects: PublicProject[] = []) =>
    renderPage(<BusinessDetailPageView page="global-businesses" content={content} projects={projects} />);
  const project = { id: 1, slug: "test", name: "Test project", sector: "global", location: null, summary: null, images: [] } as PublicProject;

  it("shows the sections top to bottom", () => {
    expect(topLevelSections(render(withContact()))).toEqual([
      "hero-band",
      "section biz-platform",
      "biz-band",
      "biz-split cms-biz-0",
      "biz-split rev cms-biz-1",
      "biz-split cms-biz-2",
      "section callout-band",
      "section",
    ]);
    expect(anchorOrder(render(withContact()))).toEqual(["contact"]);
  });

  it("moves the numbers above the introduction", () => {
    const html = render(withContact((content) => { content.layout = { order: ["hero", "numbers", "intro", "biz-band", "content", "callouts", "projects", "contact"] }; }));
    expect(html.indexOf('class="numbers-platform"')).toBeLessThan(html.indexOf("Creating value through"));
  });

  it("hides the numbers", () => {
    const html = render(withContact((content) => { content.layout = { hidden: ["numbers"] }; }));
    expect(html).not.toContain("numbers-platform");
    expect(html).toContain("Creating value through");
  });

  it("moves the callouts above the business sections", () => {
    const html = render(withContact((content) => { content.layout = { order: ["hero", "intro", "numbers", "biz-band", "callouts", "content", "projects", "contact"] }; }));
    expect(html.indexOf("callout-band")).toBeLessThan(html.indexOf("biz-split"));
  });

  it("moves the business sections above the numbers", () => {
    const html = render(withContact((content) => { content.layout = { order: ["hero", "intro", "biz-band", "content", "numbers", "callouts", "projects", "contact"] }; }));
    expect(topLevelSections(html)).toEqual([
      "hero-band",
      "section biz-platform",
      "biz-band",
      "biz-split cms-biz-0",
      "biz-split rev cms-biz-1",
      "biz-split cms-biz-2",
      "section biz-platform",
      "section callout-band",
      "section",
    ]);
    expect(html.indexOf("biz-split cms-biz-2")).toBeLessThan(html.indexOf('class="numbers-platform"'));
  });

  it("moves the contact section", () => {
    const html = render(withContact((content) => { content.layout = { order: ["hero", "intro", "numbers", "contact", "biz-band", "content", "callouts", "projects"] }; }));
    expect(anchorOrder(html)).toEqual(["contact"]);
    expect(html.indexOf('id="contact"')).toBeLessThan(html.indexOf("biz-split"));
  });

  it("shows projects only where a heading is saved, in the saved place", () => {
    expect(render(withContact(), [project])).not.toContain("Test project");
    const shown = render(withContact((content) => { content.projectsHeading = "Selected projects"; }), [project]);
    expect(topLevelSections(shown)).toEqual([
      "hero-band", "section biz-platform", "biz-band", "biz-split cms-biz-0", "biz-split rev cms-biz-1", "biz-split cms-biz-2", "section callout-band", "section", "section",
    ]);
    const moved = render(withContact((content) => {
      content.projectsHeading = "Selected projects";
      content.layout = { order: ["hero", "intro", "numbers", "biz-band", "content", "projects", "callouts", "contact"] };
    }), [project]);
    expect(moved.indexOf("Test project")).toBeLessThan(moved.indexOf("callout-band"));
  });

  it("hides a switched-off business section and keeps the image sides alternating", () => {
    const html = render(globalPage((content) => { content.sections[0].hidden = true; }));
    expect(topLevelSections(html).filter((classes) => classes.startsWith("biz-split"))).toEqual(["biz-split cms-biz-1", "biz-split rev cms-biz-2"]);
  });

  it("follows the old flags when the page has no layout", () => {
    expect(render(withContact((content) => { content.contact!.hidden = true; }))).not.toContain('id="contact"');
    expect(render(withContact((content) => { content.contactSection = false; }))).not.toContain('id="contact"');
    expect(render(globalPage((content) => { content.contact = clone(CONTACT); }), [project])).not.toContain("Test project");
  });

  it("keeps the delivered heading block on the pages without the platform figures", () => {
    const html = renderPage(<BusinessDetailPageView page="real-estate" content={clone(DEFAULT_BUSINESS_DETAILS["real-estate"])} />);
    expect(topLevelSections(html)).toContain("section biz-platform");
    expect(html).toContain('class="head"');
    expect(html).toContain('class="stat-grid"');
  });
});

describe("BusinessDetailPageView — businesses heading", () => {
  const render = (layout: BusinessDetailContent["layout"]) =>
    renderPage(<BusinessDetailPageView page="global-businesses" content={{ ...clone(DEFAULT_BUSINESS_DETAILS["global-businesses"]), layout }} />);
  const ownSpacing = ".biz-band{padding-bottom:var(--section-md) !important}";

  it("has none of its own while it sits directly on the business sections", () => {
    expect(render(undefined)).not.toContain(ownSpacing);
  });

  it("gets its own spacing when it is moved away from them", () => {
    const html = render({ order: ["hero", "intro", "numbers", "content", "biz-band", "callouts", "projects"] });
    expect(html).toContain(ownSpacing);
    expect(html.indexOf("biz-split cms-biz-2")).toBeLessThan(html.indexOf('class="biz-band"'));
  });
});

describe("BusinessDetailPageView — callouts", () => {
  const render = (change: (content: BusinessDetailContent) => void = () => {}) => {
    const copy = clone(DEFAULT_BUSINESS_DETAILS["global-businesses"]);
    change(copy);
    return renderPage(<BusinessDetailPageView page="global-businesses" content={copy} />);
  };

  it("show them side by side as two different cards", () => {
    const html = render();
    expect(html).toContain('class="callout-grid"');
    expect(html).toContain('class="callout-card callout-card-dark"');
    expect(occurrences(html, /<article class="callout-card/g)).toBe(2);
  });

  it("stack them in the delivered layout when the page asks for it", () => {
    const html = render((content) => { content.calloutsLayout = "stacked"; });
    expect(html).not.toContain("callout-grid");
    expect(html.indexOf("Explore our global business map.")).toBeGreaterThan(-1);
    expect(html.indexOf("Investor Relations.")).toBeGreaterThan(html.indexOf("Explore our global business map."));
  });

  it("drop a switched-off callout and centre the one that is left", () => {
    const html = render((content) => { content.callouts![0].hidden = true; });
    expect(html).not.toContain("Explore our global business map.");
    expect(html).toContain("Investor Relations.");
    expect(html).toContain("callout-grid-single");
  });

  it("follow the saved order", () => {
    const html = render((content) => { content.callouts!.reverse(); });
    expect(html.indexOf("Investor Relations.")).toBeLessThan(html.indexOf("Explore our global business map."));
  });

  it("are hidden together from the layout", () => {
    const html = render((content) => { content.layout = { hidden: ["callouts"] }; });
    expect(topLevelSections(html)).not.toContain("section callout-band");
  });
});

describe("LocalBusinessPageView — sections", () => {
  const local = (change: (content: LocalBusinessContent) => void = () => {}) => {
    const copy = clone(DEFAULT_LOCAL_BUSINESS);
    change(copy);
    return copy;
  };
  const render = (content: LocalBusinessContent) => renderPage(<LocalBusinessPageView content={content} />);
  const splits = (html: string) => topLevelSections(html).filter((classes) => classes.startsWith("biz-split"));

  it("shows the sections top to bottom", () => {
    expect(topLevelSections(render(local()))).toEqual(["hero-band", "section", "biz-split", "biz-split rev", "biz-split", "section"]);
  });

  it("hides the numbers", () => {
    const html = render(local((content) => { content.layout = { hidden: ["numbers"] }; }));
    expect(html).not.toContain("stat-grid");
    expect(topLevelSections(html)).toContain("section");
  });

  // The default page has no introduction paragraph, so the eyebrow "By The Numbers" marks where the text starts.
  it("moves the numbers above the introduction", () => {
    const html = render(local((content) => { content.layout = { order: ["hero", "numbers", "intro", "panels", "projects", "contact"] }; }));
    expect(html.indexOf('class="stat-grid"')).toBeLessThan(html.indexOf("By The Numbers"));
  });

  it("drops a hidden panel and keeps the image sides alternating", () => {
    const html = render(local((content) => { content.panels[0].hidden = true; }));
    expect(splits(html)).toEqual(["biz-split", "biz-split rev"]);
  });

  it("moves the business lines above the introduction", () => {
    const html = render(local((content) => { content.layout = { order: ["hero", "panels", "intro", "numbers", "projects", "contact"] }; }));
    expect(topLevelSections(html).slice(0, 4)).toEqual(["hero-band", "biz-split", "biz-split rev", "biz-split"]);
    expect(html.indexOf("biz-split")).toBeLessThan(html.indexOf("By The Numbers"));
  });

  it("hides the contact section from the layout", () => {
    expect(anchorOrder(render(local((content) => { content.layout = { hidden: ["contact"] }; })))).toEqual([]);
  });
});
