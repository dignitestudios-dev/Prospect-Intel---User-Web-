import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { findState } from "../../lib/draftMap/states";
import { cn } from "../../ui/cn";
import { placeName } from "./hooks";

const fmt = (n) => (Number(n) || 0).toLocaleString();

function SummarySkeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-hidden="true">
      <div className="h-4 w-1/2 rounded bg-ink-100" />
      <div className="h-9 w-3/4 rounded bg-ink-100" />
      <div className="h-6 w-full rounded bg-ink-100" />
      <div className="h-28 rounded bg-ink-100" />
    </div>
  );
}

/** Totals, top states and biggest places: all from the same response that drew the map. */
export default function SummaryPanel({ summary, loading, scope, activePlace, onSelectPlace, onSelectState }) {
  // Picking a state re-centres the map, and the API then ranks states for that new circle. Keep the row
  // the user clicked from, so they can hop between its states, until the area changes some other way.
  const [kept, setKept] = useState(null);
  if (loading && !summary) return <SummarySkeleton />;
  if (!summary) return null;

  const keptValid = kept && kept.some((s) => findState(s.state)?.name === activePlace);
  const topStates = keptValid ? kept : summary.topStates || [];
  const biggest = summary.biggestHometowns || [];

  return (
    <div key={scope} className="animate-tab-in">
      <p className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
        {scope !== "Whole country" && <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />}
        {scope}
      </p>
      <p className="mt-1 text-3xl font-semibold tabular-nums text-ink">
        {fmt(summary.players)}
        <span className="ml-1.5 text-[13px] font-normal text-ink-500">
          players from {fmt(summary.hometowns)} {summary.hometowns === 1 ? "place" : "places"}
        </span>
      </p>
      {summary.unmappedPlayers > 0 && (
        <p className="mt-1 text-[11px] text-ink-400">
          {fmt(summary.mappedPlayers)} shown on the map · {fmt(summary.unmappedPlayers)} without coordinates
        </p>
      )}

      {topStates.length > 0 && (
        <>
          <p className="mb-1.5 mt-4 text-xs font-medium text-ink-500">Top states</p>
          <div className="flex flex-wrap gap-1.5">
            {topStates.map((s) => {
              const info = findState(s.state);
              // The pill that matches the area currently shown is marked as the active one.
              const active = Boolean(info) && activePlace === info.name;
              return (
                <button
                  key={s.state}
                  type="button"
                  disabled={!info}
                  aria-pressed={active}
                  onClick={() => {
                    setKept(topStates);
                    onSelectState?.(info);
                  }}
                  title={info ? `Focus the map on ${info.name}` : undefined}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs ring-1 ring-inset transition-colors enabled:cursor-pointer",
                    active
                      ? "bg-ink text-white ring-ink"
                      : "bg-white/80 text-ink-700 ring-ink-300/50 enabled:hover:bg-white enabled:hover:ring-signal enabled:hover:text-signal-700",
                  )}
                >
                  {s.state} <strong className="tabular-nums">{fmt(s.count)}</strong>
                </button>
              );
            })}
          </div>
        </>
      )}

      {biggest.length > 0 && (
        <>
          <p className="mb-1.5 mt-4 text-xs font-medium text-ink-500">Biggest places</p>
          <ul className="space-y-1">
            {biggest.map((h) => (
              <li key={h.locationKey}>
                <button
                  type="button"
                  onClick={() => onSelectPlace(h)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] text-ink-700 hover:bg-white"
                >
                  <span className="truncate">
                    {placeName({ city: h.city, state: h.stateOrProvince })}
                    {h.country && h.country !== "USA" && `, ${h.country}`}
                  </span>
                  <span className="ml-2 shrink-0 rounded-full bg-ink-900/[0.08] px-2 py-0.5 text-xs font-medium tabular-nums">
                    {fmt(h.players)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
