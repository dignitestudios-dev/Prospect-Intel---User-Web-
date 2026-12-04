import { Flame, Layers } from "lucide-react";
import {
  MODES,
  POSITIONS,
  RADII,
  YEARS,
  YEAR_MAX,
  YEAR_MIN,
  YEAR_PRESETS,
} from "../../lib/draftMap/constants";
import { cn } from "../../ui/cn";
import PlaceSearch from "./PlaceSearch";

const MODE_ICON = { heatmap: Flame, cities: Layers };

const selectCls =
  "h-9 min-w-0 flex-1 rounded-xl border border-ink-200 bg-white/90 px-2.5 text-sm font-medium text-ink focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/20";

const chipCls = (on) =>
  cn(
    "rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition",
    on ? "bg-ink text-white ring-ink" : "bg-white/80 text-ink-700 ring-ink-300/50 hover:bg-white",
  );

const trackCls = "grid gap-1 rounded-xl bg-ink-900/5 p-1";
const segCls = (on) =>
  cn(
    "inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition",
    on ? "bg-white text-ink shadow-sm" : "text-ink-600 hover:text-ink",
  );

function Label({ children, action }) {
  return (
    <p className="mb-1.5 flex items-center text-xs font-medium text-ink-500">
      {children}
      {action}
    </p>
  );
}

/** Controls stacked inside the floating side panel (same pattern as the V2 talent map). */
export default function FilterBar({ state, showMapStyle = true }) {
  const { filters, activeCount, setYears, setPositions, setMode, setRadius, setPlace, reset } = state;
  const { yearFrom, yearTo, positions, mode, center, placeLabel, radiusMiles } = filters;

  const togglePosition = (p) =>
    setPositions(positions.includes(p) ? positions.filter((x) => x !== p) : [...positions, p]);

  // Keep the range valid: moving one end past the other drags the other end along.
  const onFrom = (v) => setYears(v, Math.max(v, yearTo));
  const onTo = (v) => setYears(Math.min(v, yearFrom), v);

  return (
    <div className="space-y-3.5">
      <PlaceSearch
        selectedLabel={center ? placeLabel : ""}
        onSelect={setPlace}
        onClear={() => setPlace(null)}
      />

      <div>
        <Label>Search radius</Label>
        <div className={cn(trackCls, "grid-cols-4", !center && "opacity-50")} role="group" aria-label="Search radius in miles">
          {RADII.map((r) => (
            <button
              key={r}
              type="button"
              disabled={!center}
              aria-pressed={radiusMiles === r}
              onClick={() => setRadius(r)}
              className={segCls(center && radiusMiles === r)}
            >
              {r} mi
            </button>
          ))}
        </div>
        {!center && <p className="mt-1 text-[11px] text-ink-400">Pick a place to search around it.</p>}
      </div>

      <div>
        <Label>Draft years</Label>
        <div className="flex items-center gap-2">
          <select aria-label="From year" value={yearFrom} onChange={(e) => onFrom(Number(e.target.value))} className={selectCls}>
            {[...YEARS].reverse().map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <span className="text-xs text-ink-400" aria-hidden="true">
            to
          </span>
          <select aria-label="To year" value={yearTo} onChange={(e) => onTo(Number(e.target.value))} className={selectCls}>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {YEAR_PRESETS.map((p) => {
            const on = yearFrom === p.from && yearTo === p.to;
            return (
              <button key={p.label} type="button" aria-pressed={on} onClick={() => setYears(p.from, p.to)} className={chipCls(on)}>
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <Label
          action={
            positions.length > 0 && (
              <button type="button" onClick={() => setPositions([])} className="ml-1 text-signal-700 hover:underline">
                Clear
              </button>
            )
          }
        >
          Position
        </Label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Positions (none selected means all)">
          {POSITIONS.map((p) => (
            <button key={p} type="button" aria-pressed={positions.includes(p)} onClick={() => togglePosition(p)} className={chipCls(positions.includes(p))}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {showMapStyle && (
        <div className={cn(trackCls, "grid-cols-2")} role="group" aria-label="Map style">
          {MODES.map(({ value, label }) => {
            const Icon = MODE_ICON[value];
            return (
              <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className={segCls(mode === value)}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>
      )}

      {activeCount > 0 && (
        <button type="button" onClick={reset} className="text-xs font-medium text-signal-700 hover:underline">
          Reset all filters
        </button>
      )}

      <p className="sr-only" aria-live="polite">
        Showing {yearFrom === YEAR_MIN && yearTo === YEAR_MAX ? "all years" : `${yearFrom} to ${yearTo}`}
      </p>
    </div>
  );
}
