"use client";

import { useCallback, useState } from "react";
import { reorder } from "@/lib/reorder";

/**
 * Ids for the rows of a list an editor can add to, remove from and reorder. Inputs are named after the
 * row id instead of the row's position, so typed values and picked images travel with the row when it moves.
 * Rows present when the editor opens get their position as id (the same on the server and in the browser,
 * so hydration matches); rows added later get a random one. The rows the editor was opened with are read
 * by position at save time.
 */
export function useRowIds(count: number) {
  const [ids, setIds] = useState(() => Array.from({ length: count }, (_unused, index) => `r${index}`));
  return {
    ids,
    add: useCallback(() => setIds((current) => [...current, newRowId()]), []),
    remove: useCallback((id: string) => setIds((current) => current.filter((item) => item !== id)), []),
    move: useCallback((id: string, delta: -1 | 1) => {
      setIds((current) => reorder(current, current.indexOf(id), current.indexOf(id) + delta));
    }, []),
  };
}

/** The row an editor was opened with, when the id is one of those; undefined for a row added since. */
export function initialRow<T>(id: string, rows: T[]): T | undefined {
  return /^r\d+$/.test(id) ? rows[Number(id.slice(1))] : undefined;
}

let counter = 0;
function newRowId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  counter += 1;
  return `n-${Date.now().toString(36)}-${counter}`;
}
