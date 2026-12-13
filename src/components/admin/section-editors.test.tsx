// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }), usePathname: () => "/admin" }));

import HomeEditor from "@/app/(admin)/admin/site/home/HomeEditor";
import AboutEditor from "@/app/(admin)/admin/site/about/AboutEditor";
import BusinessDetailEditor from "@/app/(admin)/admin/site/business/[slug]/BusinessDetailEditor";
import LocalBusinessEditor from "@/app/(admin)/admin/site/local-business/LocalBusinessEditor";
import SettingsEditor from "@/app/(admin)/admin/settings/SettingsEditor";
import { DEFAULT_HOME_CONTENT } from "@/lib/home-content";
import { DEFAULT_ABOUT_CONTENT } from "@/lib/about-content";
import { DEFAULT_BUSINESS_DETAILS } from "@/lib/business-detail-content";
import { DEFAULT_LOCAL_BUSINESS } from "@/lib/local-business-content";
import { normalizeSiteSettings } from "@/lib/settings";

/**
 * The admin controls cannot be exercised without a CMS account, so each editor is mounted here and driven
 * the way an editor would use it: switches flipped, rows moved, added and removed, then saved to a mocked
 * API. What matters is the request each editor builds — that is what the page views read.
 */
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Saved = { url: string; method: string | undefined; body: Record<string, any> };

const realFetch = globalThis.fetch;
let saved: Saved[] = [];
let open: { root: Root; host: HTMLElement } | undefined;

function need<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`The editor has no ${what}`);
  return value;
}

const field = (name: string) => need(open?.host.querySelector<HTMLElement>(`[name="${name}"]`), `field named ${name}`);
const control = (label: string) => need(open?.host.querySelector<HTMLElement>(`[aria-label="${label}"]`), `control "${label}"`);
const buttonText = (text: string) => need([...(open?.host.querySelectorAll<HTMLButtonElement>("button") ?? [])].find((button) => button.textContent?.trim() === text), `"${text}" button`);

async function mount(element: ReactElement) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => root.render(element));
  open = { root, host };
}

/** Clicks a switch or a button the way a pointer does. */
async function press(target: HTMLElement) {
  await act(async () => target.click());
}

/** Types into a field. The editors read the form when it is saved, so the value only has to be there. */
function type(target: HTMLElement, value: string) {
  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)) throw new Error("not a field");
  target.value = value;
}

async function save() {
  saved = [];
  await act(async () => {
    open?.host.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  // The save is a request and then a state update; give both a turn to finish.
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
}

beforeEach(() => {
  refresh.mockReset();
  saved = [];
  globalThis.fetch = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    saved.push({ url: String(url), method: init?.method, body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as unknown as typeof fetch;
});

afterEach(async () => {
  await act(async () => open?.root.unmount());
  open = undefined;
  globalThis.fetch = realFetch;
  document.body.innerHTML = "";
});

/** The names of the inputs of a kind, in the order the editor lists them. */
function rowNames(prefix: string, suffix: string): string[] {
  return [...(open?.host.querySelectorAll(`[name^="${prefix}"]`) ?? [])]
    .map((input) => (input as HTMLInputElement).name)
    .filter((name) => name.endsWith(suffix))
    .map((name) => name.slice(prefix.length, name.length - suffix.length));
}

const before = (order: string[], first: string, second: string) => {
  expect(order).toContain(first);
  expect(order).toContain(second);
  expect(order.indexOf(first)).toBeLessThan(order.indexOf(second));
};

describe("Home editor", () => {
  it("saves the sections panel, the numbers and the card order", async () => {
    await mount(<HomeEditor content={structuredClone(DEFAULT_HOME_CONTENT)} status="draft" seo={{}} />);
    const host = open!.host;
    const metrics = DEFAULT_HOME_CONTENT.modules.find((module) => module.id === "group-metrics");
    const local = DEFAULT_HOME_CONTENT.modules.find((module) => module.id === "local-businesses");
    if (metrics?.type !== "metrics" || local?.type !== "feature-grid") throw new Error("the default Home content changed");

    // Sections: switch "Our reach" off and move "News & updates" up two places.
    await press(control("Show Our reach on the page"));
    await press(control("Move News & updates up"));
    await press(control("Move News & updates up"));
    // Numbers: switch the second off, remove the third, add one and fill it in.
    expect(rowNames("metric-value-", "")).toEqual(["r0", "r1", "r2", "r3", "r4"]);
    await press(field("metric-show-r1"));
    await press(control("Remove number 3"));
    await press(buttonText("Add a number"));
    expect(rowNames("metric-value-", "")).toEqual(["r0", "r1", "r3", "r4", rowNames("metric-value-", "")[4]]);
    const added = rowNames("metric-value-", "")[4];
    expect(added).not.toMatch(/^r\d+$/);
    type(field(`metric-value-${added}`), "9");
    type(field(`metric-label-${added}`), "New figure");
    // Cards: the third becomes the first; what was typed into it travels with it. The buttons are named
    // by position, so the card that was third is "card 2" after one move.
    type(field("local-title-r2"), "Moved card");
    await press(control("Move card 3 up"));
    await press(control("Move card 2 up"));
    expect(rowNames("local-title-", "")).toEqual(["r2", "r0", "r1"]);
    expect(field("local-title-r2")).toBe(host.querySelector('[name="local-title-r2"]'));
    await save();

    expect(saved).toHaveLength(1);
    expect(saved[0].url).toBe("/api/site-pages/home");
    expect(saved[0].method).toBe("PUT");
    const content = saved[0].body.content;
    expect(content.layout.hidden).toEqual(["locations"]);
    before(content.layout.order, "news-updates", "locations");
    const byId = (id: string) => content.modules.find((module: Record<string, unknown>) => module.id === id);
    expect(byId("locations").hidden).toBe(true);
    expect(byId("local-businesses").hidden).toBe(false);

    expect(content.modules.find((module: Record<string, unknown>) => module.id === "group-metrics").items).toEqual([
      { ...metrics.items[0], hidden: false },
      { ...metrics.items[1], hidden: true },
      { ...metrics.items[3], hidden: false },
      { ...metrics.items[4], hidden: false },
      { value: "9", label: "New figure", hidden: false },
    ]);
    expect(content.modules.find((module: Record<string, unknown>) => module.id === "local-businesses").items.map((item: { title: string }) => item.title))
      .toEqual(["Moved card", local.items[0].title, local.items[1].title]);
    expect(host.textContent).toContain("Saved as a DRAFT");
  });

  it("saves an untouched page without inventing a layout, keeping any section an older save hid", async () => {
    const content = structuredClone(DEFAULT_HOME_CONTENT);
    const locations = content.modules.find((module) => module.id === "locations");
    if (!locations) throw new Error("the default Home content changed");
    locations.hidden = true;

    await mount(<HomeEditor content={structuredClone(DEFAULT_HOME_CONTENT)} status="draft" seo={{}} />);
    await save();
    expect(saved[0].body.content.layout).toBeUndefined();

    await act(async () => open!.root.unmount());
    await mount(<HomeEditor content={content} status="draft" seo={{}} />);
    await save();
    // The old flag is shown as it was, and is saved as a layout (with the order the panel lists).
    expect(open!.host.querySelector<HTMLInputElement>('[aria-label="Show Our reach on the page"]')!.checked).toBe(false);
    expect(saved[0].body.content.layout.hidden).toEqual(["locations"]);
    before(saved[0].body.content.layout.order, "hero", "about");
  });
});

describe("About editor", () => {
  it("saves the section order, the quotation-mark switch and an added business line", async () => {
    await mount(<AboutEditor content={structuredClone(DEFAULT_ABOUT_CONTENT)} status="draft" seo={{}} />);
    await press(control("Move Numbers up"));
    await press(control("Show Chairman message on the page"));
    await press(field("chair-quotes"));
    await press(buttonText("Add a business line"));
    expect(rowNames("line-t-", "")).toEqual(["r0", "r1", "r2", rowNames("line-t-", "")[3]]);
    type(field(`line-t-${rowNames("line-t-", "")[3]}`), "New line");
    await save();

    expect(saved[0].url).toBe("/api/site-pages/about");
    const content = saved[0].body.content;
    before(content.layout.order, "numbers", "intro");
    expect(content.layout.hidden).toEqual(["chairman"]);
    expect(content.overview.hidden).toBe(false);
    expect(content.overview.businessLines.map((line: { title: string }) => line.title)).toEqual([
      ...DEFAULT_ABOUT_CONTENT.overview.businessLines.map((line) => line.title),
      "New line",
    ]);
    expect(content.chairman.quotes).toBe(false);
    expect(content.chairman.quote).toBe(DEFAULT_ABOUT_CONTENT.chairman.quote);
  });

  it("saves an untouched page without inventing a layout", async () => {
    await mount(<AboutEditor content={structuredClone(DEFAULT_ABOUT_CONTENT)} status="draft" seo={{}} />);
    expect(need(open!.host.querySelector<HTMLInputElement>('[name="chair-quotes"]'), "quote switch").checked).toBe(true);
    await save();
    expect(saved[0].body.content.layout).toBeUndefined();
    expect(saved[0].body.content.chairman.quotes).toBe(true);
  });
});

describe("Business page editor", () => {
  const globalPage = () => structuredClone(DEFAULT_BUSINESS_DETAILS["global-businesses"]);
  const mountGlobal = () => mount(<BusinessDetailEditor slug="global-businesses" content={globalPage()} status="draft" seo={{}} />);

  it("saves the callout order and layout, hidden and moved sections, and an added section", async () => {
    await mountGlobal();
    const source = globalPage();
    // Callouts: the second becomes the first (the dark card) and is switched off; the layout becomes one above the other.
    await press(control("Move callout 2 up"));
    expect(rowNames("callout-", "-heading")).toEqual(["r1", "r0"]);
    await press(field("callout-r1-hidden"));
    type(field("calloutsLayout"), "stacked");
    // Sections: the callouts move above the business sections, the numbers go off.
    await press(control("Move Callouts up"));
    await press(control("Move Callouts up"));
    await press(control("Show Numbers on the page"));
    // Content sections: the second becomes the first, and a new one is added at the end.
    await press(control("Move content section 2 up"));
    expect(rowNames("section-", "-heading")).toEqual(["r1", "r0", "r2"]);
    await press(buttonText("Add a content section"));
    expect(rowNames("section-", "-heading")).toEqual(["r1", "r0", "r2", rowNames("section-", "-heading")[3]]);
    type(field(`section-${rowNames("section-", "-heading")[3]}-heading`), "Added section");
    await save();

    expect(saved[0].url).toBe("/api/site-pages/business/global-businesses");
    const content = saved[0].body.content;
    expect(content.calloutsLayout).toBe("stacked");
    expect(content.callouts.map((callout: { heading: string; hidden: boolean }) => [callout.heading, callout.hidden])).toEqual([
      [source.callouts![1].heading, true],
      [source.callouts![0].heading, false],
    ]);
    // The default page has no projects heading, so its Projects band opens switched off and stays so.
    expect(content.layout.hidden).toEqual(["projects", "numbers"]);
    before(content.layout.order, "callouts", "content");
    expect(content.sections.map((section: { heading: string }) => section.heading)).toEqual([
      source.sections[1].heading,
      source.sections[0].heading,
      source.sections[2].heading,
      "Added section",
    ]);
    expect(content.sections[3]).toMatchObject({ eyebrow: "", body: "", hidden: false });
    expect(content.sections[0].image).toBe(source.sections[1].image);
  });

  it("keeps a projects band that was switched off switched off, even with an empty heading", async () => {
    const content = globalPage();
    content.projectsHeading = "Selected projects";
    await mount(<BusinessDetailEditor slug="global-businesses" content={content} status="draft" seo={{}} />);
    await press(control("Show Projects on the page"));
    type(field("projectsHeading"), "");
    await save();
    expect(saved[0].body.content.layout.hidden).toEqual(["projects"]);
    expect(saved[0].body.content.projectsHeading).toBeUndefined();
  });

  it("saves an untouched page without inventing a layout", async () => {
    const content = globalPage();
    content.projectsHeading = "Selected projects";
    await mount(<BusinessDetailEditor slug="global-businesses" content={content} status="draft" seo={{}} />);
    await save();
    expect(saved[0].body.content.layout).toBeUndefined();
    expect(saved[0].body.content.calloutsLayout).toBe("side-by-side");
    expect(saved[0].body.content.projectsHeading).toBe("Selected projects");
  });
});

describe("Local Business editor", () => {
  it("saves hidden and moved business lines and the numbers switched off", async () => {
    const source = structuredClone(DEFAULT_LOCAL_BUSINESS);
    await mount(<LocalBusinessEditor content={structuredClone(DEFAULT_LOCAL_BUSINESS)} status="draft" seo={{}} />);
    await press(field("panel-r0-hidden"));
    await press(control("Move business line 3 up"));
    expect(rowNames("panel-", "-heading")).toEqual(["r0", "r2", "r1"]);
    await press(control("Show Numbers on the page"));
    await save();

    expect(saved[0].url).toBe("/api/site-pages/local-business");
    const content = saved[0].body.content;
    // As on the business pages, the default content has no projects heading, so Projects opens switched off.
    expect(content.layout.hidden).toEqual(["projects", "numbers"]);
    before(content.layout.order, "intro", "panels");
    expect(content.panels.map((panel: { heading: string; hidden: boolean }) => [panel.heading, panel.hidden])).toEqual([
      [source.panels[0].heading, true],
      [source.panels[2].heading, false],
      [source.panels[1].heading, false],
    ]);
    expect(content.panels[1]).toMatchObject({ href: source.panels[2].href, image: source.panels[2].image });
  });

  it("can remove every business line and bring one back", async () => {
    await mount(<LocalBusinessEditor content={structuredClone(DEFAULT_LOCAL_BUSINESS)} status="draft" seo={{}} />);
    for (const label of ["business line 3", "business line 2", "business line 1"]) await press(control(`Remove ${label}`));
    expect(rowNames("panel-", "-heading")).toEqual([]);
    await press(buttonText("Add a business line"));
    type(field(`panel-${rowNames("panel-", "-heading")[0]}-heading`), "Back again");
    await save();
    expect(saved[0].body.content.panels).toHaveLength(1);
    expect(saved[0].body.content.panels[0].heading).toBe("Back again");
  });
});

describe("Site settings editor", () => {
  it("saves the second address, the text under the logo switched off and the phone label", async () => {
    await mount(<SettingsEditor settings={normalizeSiteSettings({})} />);
    type(field("address2Lines"), "Tokyo Office\n3-2-1 Kasumigaseki");
    await press(field("footerCopyShow"));
    type(field("drawerPhone"), "Mobile number");
    await save();

    expect(saved[0].url).toBe("/api/settings");
    const settings = saved[0].body.settings;
    expect(settings.secondAddress.lines).toEqual(["Tokyo Office", "3-2-1 Kasumigaseki"]);
    expect(settings.brand.footerCopyHidden).toBe(true);
    expect(settings.drawerCopy.phoneLabel).toBe("Mobile number");
  });
});
