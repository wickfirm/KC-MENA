/**
 * Which sections a page shows, and in what order. It is saved inside the page's content as `layout`,
 * so it is versioned and restored together with the page. Until a page has a layout, each section's
 * own `hidden` flag decides whether it is shown.
 */
export type SectionLayout = {
  /** Section keys in display order. A key the list does not mention follows in the page's default order. */
  order?: string[];
  /** Section keys that are kept in the CMS but not shown on the site. */
  hidden?: string[];
};

export type SectionDef = {
  key: string;
  /** Name shown in the editor's Sections panel. */
  label: string;
  /** Sections with the same group share one wrapper on the page while they are next to each other. */
  group?: string;
  /** The page always opens with this section, so its position is fixed. */
  pinned?: boolean;
};

const KEY = /^[a-z0-9][a-z0-9:_-]*$/i;

function cleanList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const keys = [...new Set(value.filter((key): key is string => typeof key === "string" && KEY.test(key)))];
  return keys.length ? keys : undefined;
}

/** The layout as stored, ignoring anything malformed. */
export function readSectionLayout(value: unknown): SectionLayout | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const { order, hidden } = value as Partial<SectionLayout>;
  const clean: SectionLayout = { order: cleanList(order), hidden: cleanList(hidden) };
  return clean.order || clean.hidden ? clean : undefined;
}

/** Every key in display order: the saved order first, then any section it does not mention, in its default place. */
export function orderedSectionKeys(defs: SectionDef[], layout?: SectionLayout): string[] {
  const known = new Set(defs.map((def) => def.key));
  const order = (layout?.order ?? []).filter((key) => known.has(key));
  for (const def of defs) if (!order.includes(def.key)) order.push(def.key);
  return order;
}

/** A page with a layout is decided by it alone; an older page falls back to its section's own `hidden` flag. */
export function isSectionHidden(key: string, layout: SectionLayout | undefined, legacyHidden = false): boolean {
  return layout ? Boolean(layout.hidden?.includes(key)) : legacyHidden;
}

/** Where an editor starts: the saved layout, or the section flags of a page saved before layouts existed. */
export function initialSectionLayout(defs: SectionDef[], layout: unknown, legacyHidden: (key: string) => boolean = () => false): SectionLayout {
  const saved = readSectionLayout(layout);
  if (saved) return { ...saved, order: orderedSectionKeys(defs, saved) };
  const hidden = defs.filter((def) => legacyHidden(def.key)).map((def) => def.key);
  return hidden.length ? { order: orderedSectionKeys(defs), hidden } : {};
}

const wrapperOf = (def: SectionDef) => def.group ?? def.key;

/**
 * The sections the page shows, grouped the way it renders them: sections that share a group sit in one
 * wrapper as long as they are next to each other. A group that another section divides simply forms
 * two wrappers.
 */
export function visibleSections(
  defs: SectionDef[],
  layout: SectionLayout | undefined,
  legacyHidden: (key: string) => boolean = () => false
): SectionDef[][] {
  const byKey = new Map(defs.map((def) => [def.key, def]));
  const groups: SectionDef[][] = [];
  for (const key of orderedSectionKeys(defs, layout)) {
    const def = byKey.get(key);
    if (!def || isSectionHidden(key, layout, legacyHidden(key))) continue;
    const last = groups[groups.length - 1];
    if (last && wrapperOf(last[0]) === wrapperOf(def)) last.push(def);
    else groups.push([def]);
  }
  return groups;
}

/** Move a section one place up or down. Returns the same object when it cannot move. */
export function moveSection(defs: SectionDef[], layout: SectionLayout | undefined, key: string, delta: -1 | 1): SectionLayout {
  const order = orderedSectionKeys(defs, layout);
  const from = order.indexOf(key);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= order.length) return layout ?? {};
  const pinned = new Set(defs.filter((def) => def.pinned).map((def) => def.key));
  if (pinned.has(key) || pinned.has(order[to])) return layout ?? {};
  const next = [...order];
  next.splice(from, 1);
  next.splice(to, 0, key);
  return { ...layout, order: next };
}

export function setSectionHidden(layout: SectionLayout | undefined, key: string, hidden: boolean): SectionLayout {
  const rest = (layout?.hidden ?? []).filter((item) => item !== key);
  const next: SectionLayout = { ...layout, hidden: hidden ? [...rest, key] : rest };
  if (!next.hidden?.length) delete next.hidden;
  return next;
}

/** Show a section: where it already sits, or straight after another section. */
export function showSection(defs: SectionDef[], layout: SectionLayout | undefined, key: string, after?: string): SectionLayout {
  const order = orderedSectionKeys(defs, layout);
  if (after && order.includes(after)) {
    const rest = order.filter((item) => item !== key);
    const at = rest.indexOf(after) + 1;
    order.splice(0, order.length, ...rest.slice(0, at), key, ...rest.slice(at));
  }
  return setSectionHidden({ ...layout, order }, key, false);
}

/** Take a section off the page, order and all. */
export function removeSection(layout: SectionLayout | undefined, key: string): SectionLayout {
  const next: SectionLayout = setSectionHidden(layout, key, false);
  next.order = (next.order ?? []).filter((item) => item !== key);
  if (!next.order?.length) delete next.order;
  return next;
}
