import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import SiteFooter from "./SiteFooter";
import { normalizeSiteSettings } from "@/lib/settings";

/**
 * What the Site settings editor saves goes through normalizeSiteSettings() before it is stored, and the
 * footer renders the stored copy. These assertions follow that whole path for the footer options.
 */
const footer = (input: Record<string, unknown>) => renderToStaticMarkup(<SiteFooter settings={normalizeSiteSettings(input)} />);
const addressCount = (html: string) => (html.match(/<div class="foot-address">/g) ?? []).length;

describe("SiteFooter — addresses and the text under the logo", () => {
  it("shows one address unless a second one is saved", () => {
    expect(addressCount(footer({}))).toBe(1);
    const html = footer({ secondAddress: { lines: ["Tokyo Office", " ", "3-2-1 Kasumigaseki"] } });
    expect(addressCount(html)).toBe(2);
    expect(html).toContain("3-2-1 Kasumigaseki");
    const firstLine = normalizeSiteSettings({}).address.lines[0];
    expect(html.indexOf(firstLine)).toBeLessThan(html.indexOf("Tokyo Office"));
  });

  it("treats a second address left blank as no second address", () => {
    expect(addressCount(footer({ secondAddress: { lines: ["", "  "] } }))).toBe(1);
    expect(normalizeSiteSettings({ secondAddress: { lines: [] } }).secondAddress).toBeUndefined();
  });

  it("hides the text under the logo only when it is switched off", () => {
    expect(footer({})).toContain('class="foot-brand-copy"');
    expect(footer({ brand: { footerCopyHidden: false } })).toContain('class="foot-brand-copy"');
    expect(footer({ brand: { footerCopyHidden: true } })).not.toContain('class="foot-brand-copy"');
  });

  it("reads back what was stored without changing it", () => {
    const saved = normalizeSiteSettings({
      secondAddress: { lines: ["Tokyo Office", "3-2-1 Kasumigaseki"] },
      brand: { footerCopyHidden: true },
      drawerCopy: { phoneLabel: "Mobile number" },
    });
    const stored = JSON.parse(JSON.stringify(saved));
    expect(normalizeSiteSettings(stored)).toEqual(stored);
    expect(stored.secondAddress.lines).toEqual(["Tokyo Office", "3-2-1 Kasumigaseki"]);
    expect(stored.brand.footerCopyHidden).toBe(true);
    expect(stored.drawerCopy.phoneLabel).toBe("Mobile number");
    const html = renderToStaticMarkup(<SiteFooter settings={stored} />);
    expect(addressCount(html)).toBe(2);
    expect(html).not.toContain('class="foot-brand-copy"');
  });
});
