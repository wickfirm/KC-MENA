import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

/**
 * The CMS previews of Home and About (/preview/home, /preview/about) render the same views as the public
 * pages. The views do not load the page stylesheet themselves, so each preview has to load it, or an
 * editor who reorders or hides a section and clicks Preview sees the page without its design.
 * Sign-in, the page lookup and the saved draft are stubbed: this is about what the route emits.
 */
const SITE_TYPE = { title: { weight: "700" as const } };

vi.mock("next/navigation", () => ({ redirect: vi.fn(), notFound: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getSession: async () => ({ id: 1, role: "admin", name: "Tester" }) }));
vi.mock("@/lib/preview-drafts", () => ({ loadDraft: async () => null }));
vi.mock("@/lib/pages", async () => {
  const { DEFAULT_HOME_CONTENT } = await import("@/lib/home-content");
  const { DEFAULT_ABOUT_CONTENT } = await import("@/lib/about-content");
  const pages: Record<string, { content: unknown }> = { home: { content: DEFAULT_HOME_CONTENT }, "about-us": { content: DEFAULT_ABOUT_CONTENT } };
  return { getPageBySlug: async (slug: string) => pages[slug] ?? null };
});
vi.mock("@/lib/settings", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/settings")>();
  return { ...actual, getSiteSettings: async () => ({ ...actual.normalizeSiteSettings({}), type: SITE_TYPE }) };
});

import HomePreviewPage from "./home/page";
import AboutDraftPreview from "./about/page";

const render = async (page: Promise<React.JSX.Element>) => renderToStaticMarkup(await page);

describe("CMS previews of Home and About", () => {
  it("Home: loads the page stylesheet and applies the site-wide type, like the public page", async () => {
    const html = await render(HomePreviewPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain('data-client-css="home"');
    expect(html).toContain('data-client-css="site"');
    expect(html).toMatch(/<h1 style="font-weight:700"/);
    expect(html).toContain('id="about"');
  });

  it("About: loads the page stylesheet and applies the site-wide type, like the public page", async () => {
    const html = await render(AboutDraftPreview({ searchParams: Promise.resolve({}) }));
    expect(html).toContain('data-client-css="about-us"');
    expect(html).toContain('data-client-css="site"');
    expect(html).toMatch(/<h1 style="font-weight:700"/);
    expect(html).toContain("ceo-section");
  });
});
