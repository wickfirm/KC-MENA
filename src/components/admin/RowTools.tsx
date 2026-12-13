"use client";

/**
 * ↑ ↓ and Remove for one row of a list an editor can add to and reorder. The buttons only change the
 * editor's rows; nothing is saved until the form is submitted.
 */
export function MoveButtons({ label, onMove, canUp, canDown }: { label: string; onMove: (delta: -1 | 1) => void; canUp: boolean; canDown: boolean }) {
  return (
    <span className="cms-rowtools">
      <button type="button" className="btn" disabled={!canUp} onClick={() => onMove(-1)} aria-label={`Move ${label} up`} title="Move up">↑</button>
      <button type="button" className="btn" disabled={!canDown} onClick={() => onMove(1)} aria-label={`Move ${label} down`} title="Move down">↓</button>
    </span>
  );
}

export function RemoveButton({ label, onRemove, disabled = false }: { label: string; onRemove: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="btn" disabled={disabled} onClick={onRemove} aria-label={`Remove ${label}`} title={disabled ? "A page keeps at least one" : "Remove"}>Remove</button>
  );
}

/** A row heading with its move and remove buttons on the right. */
export function RowHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <h3 style={{ fontSize: "1rem", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ flex: 1 }}>{title}</span>
      {children}
    </h3>
  );
}
