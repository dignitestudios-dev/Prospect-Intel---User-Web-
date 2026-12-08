import { createContext, useContext, useMemo } from "react";
import { cn } from "./cn";

/** Lets a list set the search text once; every <Highlight> inside it picks it up. */
const HighlightContext = createContext("");
export const HighlightProvider = HighlightContext.Provider;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** One case-insensitive regex for every word in the query, longest first so "san an" marks "San An" whole. */
const buildPattern = (query) => {
  const words = [...new Set(String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean))];
  if (!words.length) return null;
  words.sort((a, b) => b.length - a.length);
  return new RegExp(`(${words.map(escape).join("|")})`, "gi");
};

/**
 * Marks the parts of `text` that match the search.
 * Pass `query`, or let it come from the nearest <HighlightProvider>.
 * Renders plain text when there is nothing to mark, so it is safe to use everywhere.
 */
export default function Highlight({ text, query, className }) {
  const fromContext = useContext(HighlightContext);
  const q = query ?? fromContext;
  const pattern = useMemo(() => buildPattern(q), [q]);

  if (text === null || text === undefined || text === "") return text ?? null;
  const value = String(text);
  if (!pattern) return value;

  const parts = value.split(pattern);
  if (parts.length === 1) return value;

  // split() with a capture group puts the matches at odd indexes.
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className={cn("rounded-[3px] bg-amber-200/80 px-px text-inherit", className)}>
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
