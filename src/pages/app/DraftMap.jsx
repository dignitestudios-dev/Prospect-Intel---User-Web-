import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { APIProvider } from "@vis.gl/react-google-maps";
import { AlertTriangle, MapPin, MapPinOff, Maximize2, Minimize2, SlidersHorizontal } from "lucide-react";
import FilterBar from "../../components/draftMap/FilterBar";
import MapCanvas from "../../components/draftMap/MapCanvas";
import PlayersDialog from "../../components/draftMap/PlayersDialog";
import PlayersList from "../../components/draftMap/PlayersList";
import SummaryPanel from "../../components/draftMap/SummaryPanel";
import useDraftMapFilters from "../../components/draftMap/useDraftMapFilters";
import {
  apiMessage,
  placeName,
  useDraftMap,
} from "../../components/draftMap/hooks";
import { FALLBACK_ATTRIBUTION, HEAT_BANDS, RADII } from "../../lib/draftMap/constants";
import Button from "../../ui/Button";
import EmptyState from "../../ui/EmptyState";
import Segmented from "../../ui/Segmented";
import { cn } from "../../ui/cn";

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
// Label prefix for an area picked by double-clicking the map.
const PIN_PREFIX = "Dropped pin";

const hasWebGL = () => {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

function MapNotice({ title, children }) {
  return (
    <div className="flex h-full items-center justify-center bg-ink-50/60">
      <EmptyState icon={AlertTriangle} title={title}>
        {children}
      </EmptyState>
    </div>
  );
}

export default function DraftMap() {
  const state = useDraftMapFilters();
  const { filters, activeCount } = state;
  const isList = filters.view === "list";

  const {
    points,
    summary,
    attribution,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useDraftMap(filters);

  // Colour bands switched off in the heat map legend.
  const [hiddenBands, setHiddenBands] = useState([]);
  const toggleBand = (key) =>
    setHiddenBands((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  const mapPoints = useMemo(() => {
    if (filters.mode !== "heatmap" || !hiddenBands.length) return points;
    const hidden = HEAT_BANDS.filter((b) => hiddenBands.includes(b.key));
    return points.filter((p) => !hidden.some((b) => p.count >= b.min && p.count <= b.max));
  }, [points, hiddenBands, filters.mode]);

  const [filtersOpen, setFiltersOpen] = useState(false);
  // Filters start open; the heading folds them away to give the stats more room.
  const [filtersFolded, setFiltersFolded] = useState(false);
  const [place, setPlace] = useState(null); // { locationKey, title } for the players dialog
  const [focus, setFocus] = useState(null); // asks the map to pan to a place
  const [authFailed, setAuthFailed] = useState(false);
  const [webgl] = useState(hasWebGL);
  // "Expanded": the map workspace fills the whole browser window (app header hidden). Not browser fullscreen.
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      // Esc first closes an open players dialog; only then leaves the expanded view.
      if (e.key === "Escape" && !document.querySelector('[role="dialog"]')) setExpanded(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  // Google calls this global when the key is rejected (wrong key, referrer not allowed, billing off).
  useEffect(() => {
    window.gm_authFailure = () => setAuthFailed(true);
    return () => {
      delete window.gm_authFailure;
    };
  }, []);

  const openPoint = useCallback((p) => {
    setPlace({ locationKey: p.locationKey, title: placeName(p) || "Players" });
  }, []);

  // Double-click on the map: centre the existing place filter on that spot (the API already takes any lat/lng).
  const pickArea = useCallback(
    ({ lat, lng }) => {
      const ns = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"}`;
      const ew = `${Math.abs(lng).toFixed(2)}°${lng >= 0 ? "E" : "W"}`;
      state.setPlace({ lat, lng, label: `${PIN_PREFIX} · ${ns}, ${ew}` });
    },
    [state],
  );

  // A state pill does what searching for that state does: centre on it with the widest radius the API allows.
  const pickState = useCallback(
    (st) => {
      if (st) state.setPlace({ lat: st.lat, lng: st.lng, label: st.name, radius: Math.max(...RADII) });
    },
    [state],
  );

  const openSummaryPlace = (h) => {
    const point = points.find((p) => p.locationKey === h.locationKey);
    if (point)
      setFocus({
        lat: point.coordinates[1],
        lng: point.coordinates[0],
        key: Date.now(),
      });
    setPlace({
      locationKey: h.locationKey,
      title: placeName({ city: h.city, state: h.stateOrProvince }) || "Players",
    });
  };

  const noData = !isLoading && !isError && points.length === 0;
  const sources = attribution?.length ? attribution : FALLBACK_ATTRIBUTION;

  const scope = filters.center
    ? `Within ${filters.radiusMiles} mi of ${filters.placeLabel || "the selected place"}`
    : "Whole country";

  const page = (
    <div
      className={cn(
        expanded
          ? "fixed inset-0 z-[90] flex flex-col gap-2.5 bg-[#eef2f8] p-2.5 sm:p-3"
          : "mx-auto max-w-[1400px] px-4 py-5 sm:px-6",
      )}
    >
      <div
        className={cn(
          "flex flex-wrap justify-between gap-3",
          expanded ? "shrink-0 items-center" : "mb-4 items-end",
        )}
      >
        <div>
          <h1 className={cn("text-ink", expanded ? "text-base font-semibold" : "text-xl")}>Map</h1>
          {!expanded && (
            <p className="mt-0.5 text-[13px] text-ink-500">
              See where NFL draft picks come from. Search a place to focus on it,
              then click any hotspot to see its players.
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Segmented
            label="View"
            value={filters.view}
            onChange={state.setView}
            options={[
              { value: "map", label: "Map" },
              { value: "list", label: "List" },
            ]}
          />
          <Button
            className="lg:hidden"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters{activeCount > 0 ? ` (${activeCount})` : ""}
          </Button>
          <Button
            variant="secondary"
            onClick={() => setExpanded((v) => !v)}
            aria-pressed={expanded}
            title={expanded ? "Exit full screen (Esc)" : "Full screen"}
          >
            {expanded ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{expanded ? "Exit full screen" : "Full screen"}</span>
          </Button>
        </div>
      </div>

      <APIProvider
        apiKey={API_KEY || ""}
        language="en"
        region="US"
        onError={() => setAuthFailed(true)}
      >
        <div
          className={cn(
            "isolate flex flex-col gap-3",
            expanded && "min-h-0 flex-1",
            // Controls and map/list are two separate columns, so the map's centre is the visible centre.
            "lg:grid lg:grid-cols-[380px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]",
            expanded ? "lg:h-full" : "lg:h-[calc(100vh-190px)] lg:min-h-[600px]",
          )}
        >
          {/* control panel: filters on top, stats below (sits beside the map or the list) */}
          <aside
            aria-label="Map controls"
            className={cn(
              "glass-strong relative z-[1000] w-full rounded-2xl p-3.5 lg:flex lg:flex-col lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]",
              expanded && "max-h-[45vh] shrink-0 overflow-y-auto lg:max-h-none",
              "lg:min-h-0",
            )}
            aria-busy={isFetching}
          >
            {isFetching && (
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden"
                aria-hidden="true"
              >
                <div className="h-full w-1/3 animate-[draftbar_1.1s_ease-in-out_infinite] rounded-full bg-signal" />
              </div>
            )}
            <div
              className={cn(
                "shrink-0",
                filtersOpen ? "block" : "hidden lg:block",
              )}
            >
              <FilterBar
                state={state}
                showMapStyle={!isList}
                collapsed={filtersFolded}
                onToggleCollapsed={() => setFiltersFolded((v) => !v)}
              />
              <div className="my-3.5 border-t border-ink-900/10" />
            </div>

            {/* one scroll for the whole panel (the aside); fold the filters to see more stats at once */}
            <div className="lg:shrink-0">
              {isError && !summary ? (
                <EmptyState
                  icon={AlertTriangle}
                  title="Couldn't load the map data"
                  className="py-6"
                  action={
                    <Button variant="dark" onClick={() => refetch()}>
                      Try again
                    </Button>
                  }
                >
                  {apiMessage(error)}
                </EmptyState>
              ) : (
                <>
                  {isError && (
                    <p
                      className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700"
                      role="alert"
                    >
                      {apiMessage(error)}{" "}
                      <button
                        type="button"
                        onClick={() => refetch()}
                        className="font-semibold underline"
                      >
                        Retry
                      </button>
                    </p>
                  )}
                  <div
                    className={
                      isFetching && !isLoading
                        ? "opacity-50 transition-opacity"
                        : "transition-opacity"
                    }
                  >
                    <SummaryPanel
                      summary={summary}
                      loading={isLoading}
                      scope={scope}
                      onSelectPlace={openSummaryPlace}
                      onSelectState={pickState}
                      activePlace={filters.center ? filters.placeLabel : ""}
                    />
                  </div>
                  <p className="sr-only" aria-live="polite">
                    {summary
                      ? `${summary.players} players across ${summary.hometowns} locations`
                      : ""}
                  </p>
                </>
              )}
            </div>
          </aside>

          {isList && (
            <section
              aria-label="Players list"
              className={cn(
                "card no-enter flex flex-col overflow-hidden !p-0 lg:min-h-0",
                expanded ? "min-h-0 flex-1" : "min-h-[420px]",
              )}
            >
              <PlayersList state={state} />
            </section>
          )}

          <section
            aria-label="Map"
            // Stays mounted while the list is shown, so switching back doesn't reload Google Maps.
            className={cn(
              "card no-enter relative isolate overflow-hidden !p-0",
              expanded
                ? "min-h-[280px] flex-1 lg:h-full lg:min-h-0"
                : "h-[62vh] min-h-[420px] lg:h-full lg:min-h-0",
              isList && "!hidden",
            )}
          >
            {!API_KEY ? (
              <MapNotice title="Map is not configured">
                Add VITE_GOOGLE_MAPS_API_KEY to the environment and restart the
                app.
              </MapNotice>
            ) : authFailed ? (
              <MapNotice title="Map couldn't load">
                Google rejected the map key. Check the key, its allowed websites
                and that billing is on.
              </MapNotice>
            ) : (
              <>
                <MapCanvas
                  points={mapPoints}
                  mode={filters.mode}
                  center={filters.center}
                  radiusMiles={filters.radiusMiles}
                  focus={focus}
                  loading={isFetching}
                  initialLoad={isLoading}
                  onSelect={openPoint}
                  onPickArea={pickArea}
                />
                {!webgl && (
                  <p
                    className="glass-strong absolute right-3 top-3 z-10 max-w-xs rounded-lg px-3 py-2 text-xs text-ink-600"
                    role="status"
                  >
                    This browser can&apos;t draw the heat layer. The totals and
                    lists still work.
                  </p>
                )}
                {noData && (
                  <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                    <div className="glass-strong rounded-xl">
                      <EmptyState
                        icon={MapPinOff}
                        title="No players match"
                        className="py-8"
                      >
                        Try a wider range of years, another position, or a
                        larger radius.
                      </EmptyState>
                    </div>
                  </div>
                )}
                {filters.center && filters.placeLabel.startsWith(PIN_PREFIX) && (
                  <div className="glass-strong absolute bottom-4 left-4 z-10 flex max-w-[calc(100%-2rem)] animate-rise-in flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-3.5 py-2.5 shadow-lift">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                        <MapPin className="h-3.5 w-3.5 text-signal-700" aria-hidden="true" />
                        {filters.placeLabel.replace(`${PIN_PREFIX} · `, "")}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-500">
                        {isFetching || summary?.players == null
                          ? "Counting players…"
                          : `${summary?.players?.toLocaleString()} ${summary?.players === 1 ? "player" : "players"} within ${filters.radiusMiles} mi`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="dark" onClick={() => state.setView("list")}>
                        View players
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => state.setPlace(null)}>
                        Clear
                      </Button>
                    </div>
                  </div>
                )}
                {!filters.center && !isFetching && (
                  <p className="pointer-events-none absolute bottom-4 left-4 z-10 hidden rounded-lg bg-white/85 px-2.5 py-1.5 text-[11px] text-ink-500 shadow-sm lg:block">
                    Tip: double-click the map to explore players around that spot
                  </p>
                )}
                {filters.mode === "heatmap" && (
                  <div className="absolute left-3 top-3 z-10 rounded-xl bg-white/90 px-3 py-2 shadow-sm lg:bottom-4 lg:left-auto lg:right-16 lg:top-auto">
                    <p className="text-[11px] font-medium text-ink-600">Players per place</p>
                    <div className="mt-1.5 flex gap-1.5" role="group" aria-label="Show or hide heat map colours">
                      {HEAT_BANDS.map((b) => {
                        const on = !hiddenBands.includes(b.key);
                        return (
                          <button
                            key={b.key}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggleBand(b.key)}
                            title={`${on ? "Hide" : "Show"} places with ${b.label} players`}
                            className={cn(
                              "flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition",
                              on ? "border-ink-200 bg-white text-ink" : "border-transparent text-ink-400 opacity-60",
                            )}
                          >
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? b.color : "#cbd5e1" }} />
                            {b.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        <p
          className={cn(
            "text-xs leading-relaxed text-ink-500",
            expanded ? "shrink-0 truncate text-[11px]" : "mt-3",
            isList && "hidden",
          )}
        >
          Points are city-level, not a player&apos;s exact address. Coordinates:{" "}
          {sources.map((s, i) => (
            <span key={s.name}>
              {i > 0 && " · "}
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-ink"
              >
                {s.name}
              </a>{" "}
              ({s.license})
            </span>
          ))}
          .
        </p>
      </APIProvider>

      <PlayersDialog
        place={place}
        filters={filters}
        onClose={() => setPlace(null)}
      />
    </div>
  );

  // A transformed ancestor (the page-enter animation) would trap a fixed element inside the page,
  // so the expanded view is moved to <body> where it can cover the whole window.
  return expanded ? createPortal(page, document.body) : page;
}
