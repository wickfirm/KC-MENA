"use client";

import { moveSection, orderedSectionKeys, setSectionHidden, type SectionDef, type SectionLayout } from "@/lib/section-layout";

/**
 * "Sections" panel of a page editor: every section of the page, top to bottom, each with a Show switch
 * and ↑ ↓ buttons. It is controlled by the editor, which keeps the layout in state and saves it with the page.
 */
export default function SectionLayoutFields({
  sections,
  value,
  onChange,
}: {
  sections: SectionDef[];
  value: SectionLayout;
  onChange: (next: SectionLayout) => void;
}) {
  const order = orderedSectionKeys(sections, value);
  const byKey = new Map(sections.map((section) => [section.key, section]));
  const hidden = new Set(value.hidden ?? []);
  const pinned = (key: string) => byKey.get(key)?.pinned === true;
  const canMove = (index: number, delta: -1 | 1) => {
    const target = order[index + delta];
    return !pinned(order[index]) && target !== undefined && !pinned(target);
  };

  return (
    <div className="cms-sections">
      <p className="cms-sections__hint">
        Top to bottom is the order on the page. Switch a section off to take it off the site; its content stays here for when you switch it back on.
      </p>
      <ol className="cms-sections__list">
        {order.map((key, index) => {
          const section = byKey.get(key);
          if (!section) return null;
          const off = hidden.has(key);
          return (
            <li key={key} className={off ? "is-off" : undefined}>
              <span className="cms-sections__pos">{index + 1}</span>
              <span className="cms-sections__name">{section.label}</span>
              <label className="cms-sections__show">
                <input
                  type="checkbox"
                  checked={!off}
                  onChange={(event) => onChange(setSectionHidden(value, key, !event.target.checked))}
                  aria-label={`Show ${section.label} on the page`}
                />
                Show
              </label>
              <span className="cms-sections__move">
                <button type="button" className="btn" disabled={!canMove(index, -1)} onClick={() => onChange(moveSection(sections, value, key, -1))} aria-label={`Move ${section.label} up`} title="Move up">↑</button>
                <button type="button" className="btn" disabled={!canMove(index, 1)} onClick={() => onChange(moveSection(sections, value, key, 1))} aria-label={`Move ${section.label} down`} title="Move down">↓</button>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
