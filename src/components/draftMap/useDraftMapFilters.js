import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";
import {
  DEFAULT_RADIUS,
  POSITIONS,
  RADII,
  ROUNDS,
  SORT_FIELDS,
  YEAR_MAX,
  YEAR_MIN,
} from "../../lib/draftMap/constants";

const toYear = (v, fallback) => {
  const n = Number.parseInt(v, 10);
  return Number.isInteger(n) && n >= YEAR_MIN && n <= YEAR_MAX ? n : fallback;
};

const toCoord = (v, limit) => {
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
};

/**
 * Map filters live in the URL: a view can be shared, and Back/Forward behave.
 * Anything malformed in the URL falls back to a safe default instead of reaching the API.
 */
export default function useDraftMapFilters() {
  const [params, setParams] = useSearchParams();
  const raw = params.toString();

  const filters = useMemo(() => {
    const p = new URLSearchParams(raw);
    let yearFrom = toYear(p.get("from"), YEAR_MIN);
    let yearTo = toYear(p.get("to"), YEAR_MAX);
    if (yearFrom > yearTo) [yearFrom, yearTo] = [yearTo, yearFrom];

    const positions = POSITIONS.filter((x) => (p.get("pos") || "").split(",").includes(x));

    const rounds = ROUNDS.filter((x) => (p.get("rd") || "").split(",").includes(String(x)));

    const lat = toCoord(p.get("lat"), 90);
    const lng = toCoord(p.get("lng"), 180);
    const center = lat !== null && lng !== null ? { lat, lng } : null;
    const radius = Number(p.get("r"));

    const sortBy = SORT_FIELDS.includes(p.get("sort")) ? p.get("sort") : null;
    const page = Number.parseInt(p.get("pg"), 10);

    return {
      view: p.get("view") === "list" ? "list" : "map",
      sortBy,
      sortDir: sortBy && p.get("dir") === "desc" ? "desc" : "asc",
      page: Number.isInteger(page) && page > 0 ? page : 1,
      yearFrom,
      yearTo,
      positions,
      rounds,
      mode: p.get("mode") === "cities" ? "cities" : "heatmap",
      center,
      placeLabel: center ? (p.get("place") || "").slice(0, 120) : "",
      radiusMiles: RADII.includes(radius) ? radius : DEFAULT_RADIUS,
    };
  }, [raw]);

  /** Merge a patch into the URL. `null`/`""` removes a key; filter changes replace history so Back stays useful. */
  const update = useCallback(
    (patch, { push = false } = {}) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          // Any change except paging itself sends the list back to page 1.
          if (!("pg" in patch)) next.delete("pg");
          Object.entries(patch).forEach(([k, v]) => {
            if (v === null || v === undefined || v === "") next.delete(k);
            else next.set(k, String(v));
          });
          return next;
        },
        { replace: !push },
      );
    },
    [setParams],
  );

  const setYears = useCallback(
    (from, to) =>
      update({
        from: from === YEAR_MIN ? null : from,
        to: to === YEAR_MAX ? null : to,
      }),
    [update],
  );

  const setPositions = useCallback((list) => update({ pos: list.join(",") }), [update]);
  const setRounds = useCallback((list) => update({ rd: list.join(",") }), [update]);
  const setMode = useCallback((mode) => update({ mode: mode === "heatmap" ? null : mode }), [update]);
  const setRadius = useCallback(
    (r) => update({ r: r === DEFAULT_RADIUS ? null : r }),
    [update],
  );
  const setPlace = useCallback(
    (place) =>
      update(
        place
          ? {
              lat: place.lat.toFixed(5),
              lng: place.lng.toFixed(5),
              place: place.label,
              // A state search asks for a wide circle; a city keeps whatever radius is already chosen.
              ...(place.radius ? { r: place.radius === DEFAULT_RADIUS ? null : place.radius } : {}),
            }
          : { lat: null, lng: null, place: null, r: null },
        { push: true },
      ),
    [update],
  );
  // Switching view keeps every filter and the sort, so the map and list always describe the same set.
  const setView = useCallback((view) => update({ view: view === "list" ? "list" : null }, { push: true }), [update]);
  // Same column: flip direction. A new column starts ascending. A third click clears the sort.
  const toggleSort = useCallback(
    (field) =>
      update(
        filters.sortBy !== field
          ? { sort: field, dir: null }
          : filters.sortDir === "asc"
            ? { sort: field, dir: "desc" }
            : { sort: null, dir: null },
      ),
    [update, filters.sortBy, filters.sortDir],
  );
  const setPage = useCallback((n) => update({ pg: n > 1 ? n : null }, { push: true }), [update]);
  // Keep the view and sort when clearing filters.
  const reset = useCallback(
    () =>
      setParams(
        (prev) => {
          const next = new URLSearchParams();
          ["view", "sort", "dir"].forEach((k) => prev.get(k) && next.set(k, prev.get(k)));
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  const activeCount =
    (filters.yearFrom !== YEAR_MIN || filters.yearTo !== YEAR_MAX ? 1 : 0) +
    (filters.positions.length ? 1 : 0) +
    (filters.rounds.length ? 1 : 0) +
    (filters.center ? 1 : 0);

  return {
    filters,
    activeCount,
    setYears,
    setPositions,
    setRounds,
    setMode,
    setRadius,
    setPlace,
    setView,
    toggleSort,
    setPage,
    reset,
  };
}
