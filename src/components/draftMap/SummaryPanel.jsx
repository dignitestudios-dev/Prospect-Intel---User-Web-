import { LocateFixed } from "lucide-react";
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
export default function SummaryPanel({ summary, loading, scope, onSelectPlace }) {
  if (loading && !summary) return <SummarySkeleton />;
  if (!summary) return null;

  const topStates = summary.topStates || [];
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
            {topStates.map((s) => (
              <span key={s.state} className="rounded-full bg-white/80 px-2.5 py-1 text-xs text-ink-700 ring-1 ring-inset ring-ink-300/50">
                {s.state} <strong className="tabular-nums">{fmt(s.count)}</strong>
              </span>
            ))}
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
