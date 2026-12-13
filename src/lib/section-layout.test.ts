import { describe, expect, it } from "vitest";
import {
  isSectionHidden,
  initialSectionLayout,
  moveSection,
  orderedSectionKeys,
  readSectionLayout,
  removeSection,
  setSectionHidden,
  showSection,
  visibleSections,
  type SectionDef,
} from "./section-layout";

// The Home page's shape: the text and the numbers share one band, the rest stand alone.
const home: SectionDef[] = [
  { key: "hero", label: "Hero", pinned: true },
  { key: "about", label: "About", group: "about" },
  { key: "numbers", label: "Numbers", group: "about" },
  { key: "what-we-do", label: "What we do" },
  { key: "reach", label: "Our reach" },
  { key: "contact", label: "Contact" },
];
const keys = (groups: SectionDef[][]) => groups.map((group) => group.map((def) => def.key));

describe("readSectionLayout", () => {
  it("keeps well-formed keys and drops everything else", () => {
    expect(readSectionLayout({ order: ["b", "a", "b", "not a key", 4], hidden: ["a"] })).toEqual({ order: ["b", "a"], hidden: ["a"] });
  });
  it("returns nothing for an absent or empty layout, so the page falls back to its own hidden flags", () => {
    expect(readSectionLayout(undefined)).toBeUndefined();
    expect(readSectionLayout("x")).toBeUndefined();
    expect(readSectionLayout({ order: [], hidden: [] })).toBeUndefined();
    expect(readSectionLayout({ order: ["bad key"] })).toBeUndefined();
  });
});

describe("orderedSectionKeys", () => {
  it("puts the saved order first and appends sections it does not mention in their default place", () => {
    expect(orderedSectionKeys(home, { order: ["contact", "reach"] })).toEqual(["contact", "reach", "hero", "about", "numbers", "what-we-do"]);
  });
  it("ignores keys the page no longer has", () => {
    expect(orderedSectionKeys(home, { order: ["gone", "reach"] })).toEqual(["reach", "hero", "about", "numbers", "what-we-do", "contact"]);
  });
  it("is the default order without a layout", () => {
    expect(orderedSectionKeys(home)).toEqual(["hero", "about", "numbers", "what-we-do", "reach", "contact"]);
  });
});

describe("isSectionHidden", () => {
  it("lets a saved layout decide alone", () => {
    expect(isSectionHidden("reach", { hidden: ["reach"] }, false)).toBe(true);
    expect(isSectionHidden("reach", {}, true)).toBe(false);
  });
  it("falls back to the section's own flag on a page saved before layouts existed", () => {
    expect(isSectionHidden("reach", undefined, true)).toBe(true);
    expect(isSectionHidden("reach", undefined, false)).toBe(false);
  });
});

describe("visibleSections", () => {
  it("keeps sections that share a wrapper together and in order", () => {
    expect(keys(visibleSections(home, undefined))).toEqual([["hero"], ["about", "numbers"], ["what-we-do"], ["reach"], ["contact"]]);
  });
  it("swaps the numbers and text inside their shared band", () => {
    expect(keys(visibleSections(home, { order: ["hero", "numbers", "about", "what-we-do", "reach", "contact"] }))).toEqual([
      ["hero"],
      ["numbers", "about"],
      ["what-we-do"],
      ["reach"],
      ["contact"],
    ]);
  });
  it("gives a divided band two wrappers", () => {
    expect(keys(visibleSections(home, { order: ["hero", "numbers", "reach", "about", "what-we-do", "contact"] }))).toEqual([
      ["hero"],
      ["numbers"],
      ["reach"],
      ["about"],
      ["what-we-do"],
      ["contact"],
    ]);
  });
  it("drops hidden sections and the wrapper when its last section goes", () => {
    expect(keys(visibleSections(home, { hidden: ["hero", "about", "reach"] }))).toEqual([["numbers"], ["what-we-do"], ["contact"]]);
  });
  it("uses the legacy flags only when there is no layout", () => {
    expect(keys(visibleSections(home, undefined, (key) => key === "numbers" || key === "contact"))).toEqual([["hero"], ["about"], ["what-we-do"], ["reach"]]);
  });
});

describe("initialSectionLayout", () => {
  it("starts from the section flags of a page that has no layout yet", () => {
    expect(initialSectionLayout(home, undefined, (key) => key === "numbers")).toEqual({ order: ["hero", "about", "numbers", "what-we-do", "reach", "contact"], hidden: ["numbers"] });
    expect(initialSectionLayout(home, undefined)).toEqual({});
  });
  it("uses the saved layout once there is one, whatever the old flags say", () => {
    expect(initialSectionLayout(home, { hidden: ["reach"] }, () => true)).toEqual({ order: ["hero", "about", "numbers", "what-we-do", "reach", "contact"], hidden: ["reach"] });
  });
});

describe("editing the layout", () => {
  it("moves a section up and down", () => {
    const down = moveSection(home, undefined, "about", 1);
    expect(down.order).toEqual(["hero", "numbers", "about", "what-we-do", "reach", "contact"]);
    expect(moveSection(home, down, "about", -1).order).toEqual(["hero", "about", "numbers", "what-we-do", "reach", "contact"]);
  });
  it("moves a section in and out of the band before it", () => {
    expect(moveSection(home, undefined, "what-we-do", -1).order).toEqual(["hero", "about", "what-we-do", "numbers", "reach", "contact"]);
    expect(moveSection(home, { order: ["hero", "about", "what-we-do", "numbers", "reach", "contact"] }, "what-we-do", 1).order).toEqual([
      "hero",
      "about",
      "numbers",
      "what-we-do",
      "reach",
      "contact",
    ]);
  });
  it("never moves the opening section or anything above it", () => {
    const layout = { hidden: ["reach"] };
    expect(moveSection(home, layout, "hero", 1)).toBe(layout);
    expect(moveSection(home, layout, "about", -1)).toBe(layout);
    expect(moveSection(home, layout, "contact", 1)).toBe(layout);
  });
  it("shows and hides without touching the order", () => {
    const hidden = setSectionHidden({ order: ["hero", "reach"] }, "reach", true);
    expect(hidden).toEqual({ order: ["hero", "reach"], hidden: ["reach"] });
    expect(setSectionHidden(hidden, "reach", false)).toEqual({ order: ["hero", "reach"] });
  });
  it("shows a section where it sits, or straight after a given section", () => {
    expect(showSection(home, { hidden: ["reach"] }, "reach")).toEqual({ order: ["hero", "about", "numbers", "what-we-do", "reach", "contact"] });
    expect(showSection(home, { order: ["hero", "reach", "contact"], hidden: ["what-we-do"] }, "what-we-do", "hero")).toEqual({
      order: ["hero", "what-we-do", "reach", "contact", "about", "numbers"],
    });
    expect(showSection(home, { order: ["hero", "reach"], hidden: ["contact"] }, "contact", "no-longer-on-the-page")).toEqual({
      order: ["hero", "reach", "about", "numbers", "what-we-do", "contact"],
    });
  });
  it("removes a section from the order and the hidden list", () => {
    expect(removeSection({ order: ["hero", "reach", "contact"], hidden: ["reach"] }, "reach")).toEqual({ order: ["hero", "contact"] });
  });
});
