import { useState } from "react";
import { ChevronDown, Flame, Info, Layers, RotateCcw } from "lucide-react";
import {
  MODES,
  POSITIONS,
  RADII,
  ROUNDS,
  YEARS,
  YEAR_MAX,
  YEAR_MIN,
  YEAR_PRESETS,
} from "../../lib/draftMap/constants";
import { RAW_POSITION_NAMES, positionGroup } from "../../lib/positionGroups";
import Dialog from "../../ui/Dialog";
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

const groupHint = (code) => {
  const g = positionGroup(code);
  return g ? `${g.label}: ${g.includes.map((p) => RAW_POSITION_NAMES[p] || p).join(", ")}` : code;
};

function PositionGuideDialog({ open, onClose }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="center"
      size="lg"
      title="Position groups"
      description="Each filter returns players drafted at any of the positions in its group."
    >
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {POSITIONS.map((code) => {
          const g = positionGroup(code);
          return (
            <li key={code} className="rounded-xl border border-ink-900/[0.07] bg-white/70 p-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 min-w-[2.25rem] items-center justify-center rounded-lg bg-ink px-1.5 text-xs font-semibold text-white">
                  {code}
                </span>
                <span className="text-sm font-semibold text-ink">{g?.label}</span>
              </div>
              <ul className="mt-2.5 space-y-1">
                {g?.includes.map((p) => (
                  <li key={p} className="flex items-baseline gap-2 text-[13px]">
                    <span className="w-12 shrink-0 font-semibold text-ink-700">{p}</span>
                    <span className="min-w-0 text-ink-500">{RAW_POSITION_NAMES[p] || p}</span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 rounded-lg bg-signal/[0.07] px-3 py-2.5 text-xs leading-relaxed text-ink-600">
        Hybrid positions count in both of their groups: <b className="font-semibold text-ink">TE/FB</b> in RB and TE,{" "}
        <b className="font-semibold text-ink">WR/CB</b> in WR and DB, <b className="font-semibold text-ink">WR/KR</b> in WR and ST.
      </p>
    </Dialog>
  );
}

function Label({ children, action }) {
  return (
    <p className="mb-1.5 flex items-center text-xs font-medium text-ink-500">
      {children}
      {action}
    </p>
  );
}

/** Controls stacked inside the floating side panel (same pattern as the V2 talent map). */
export default function FilterBar({ state, showMapStyle = true, collapsed = false, onToggleCollapsed }) {
  const { filters, activeCount, setYears, setPositions, setRounds, setMode, setRadius, setPlace, reset } = state;
  const { yearFrom, yearTo, positions, rounds, mode, center, placeLabel, radiusMiles } = filters;

  const [guideOpen, setGuideOpen] = useState(false);
  const togglePosition = (p) =>
    setPositions(positions.includes(p) ? positions.filter((x) => x !== p) : [...positions, p]);

  const toggleRound = (r) => setRounds(rounds.includes(r) ? rounds.filter((x) => x !== r) : [...rounds, r]);

  // Keep the range valid: moving one end past the other drags the other end along.
  const onFrom = (v) => setYears(v, Math.max(v, yearTo));
  const onTo = (v) => setYears(Math.min(v, yearFrom), v);

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleCollapsed}
          disabled={!onToggleCollapsed}
          aria-expanded={!collapsed}
          aria-controls="map-filters"
          title={collapsed ? "Show filters" : "Hide filters"}
          className="-ml-1.5 flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm font-semibold text-ink transition-colors enabled:hover:bg-ink-900/5"
        >
          Filters
          {activeCount > 0 && (
            <span className="rounded-full bg-signal/15 px-1.5 py-px text-xs font-semibold text-signal-700">{activeCount}</span>
          )}
          {onToggleCollapsed && (
            <ChevronDown className={cn("h-4 w-4 text-ink-400 transition-transform", collapsed && "-rotate-90")} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={activeCount === 0}
          title="Clear all filters and start over"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 text-[13px] font-medium text-ink shadow-card transition-colors hover:border-signal hover:text-signal-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-ink-200 disabled:hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset filters
        </button>
      </div>

      <div id="map-filters" className={cn("space-y-3.5", collapsed && "hidden")}>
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
            <span className="ml-auto flex items-center gap-3">
              {positions.length > 0 && (
                <button type="button" onClick={() => setPositions([])} className="text-signal-700 hover:underline">
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                title="What's in each position group"
                aria-label="What's in each position group"
                className="-m-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-ink-900/5 hover:text-ink"
              >
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          }
        >
          Position
        </Label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Positions (none selected means all)">
          {POSITIONS.map((p) => (
            <button
              key={p}
              type="button"
              title={groupHint(p)}
              aria-label={groupHint(p)}
              aria-pressed={positions.includes(p)}
              onClick={() => togglePosition(p)}
              className={chipCls(positions.includes(p))}
            >
              {p}
            </button>
          ))}
        </div>
        <PositionGuideDialog open={guideOpen} onClose={() => setGuideOpen(false)} />
      </div>

      <div>
        <Label
          action={
            rounds.length > 0 && (
              <button type="button" onClick={() => setRounds([])} className="ml-auto text-signal-700 hover:underline">
                Clear
              </button>
            )
          }
        >
          Round
        </Label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Draft rounds (none selected means all)">
          {ROUNDS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={rounds.includes(r)}
              onClick={() => toggleRound(r)}
              className={chipCls(rounds.includes(r))}
            >
              Rd {r}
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


      <p className="sr-only" aria-live="polite">
        Showing {yearFrom === YEAR_MIN && yearTo === YEAR_MAX ? "all years" : `${yearFrom} to ${yearTo}`}
      </p>
      </div>
    </div>
  );
}
