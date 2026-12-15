// Contract values for the NFL draft map (see the backend's FE-INTEGRATION guide).

/** Columns the API can sort the List view by (`sortBy` values). */
export const SORT_FIELDS = [
  "player",
  "position",
  "year",
  "round",
  "overallPick",
  "college",
  "highSchool",
  "city",
  "stateOrProvince",
];

export const YEAR_MIN = 2000;
export const YEAR_MAX = 2026;

/** The nine position chips the API understands, in display order. */
export const POSITIONS = ["QB", "RB", "WR", "TE", "OL", "DL", "LB", "DB", "ST"];

/** Draft rounds the map can filter by. */
export const ROUNDS = [1, 2, 3, 4, 5, 6, 7];

/** The only radii the API accepts (miles). */
export const RADII = [25, 50, 100, 250];
export const DEFAULT_RADIUS = 25;

export const MODES = [
  { value: "heatmap", label: "Heat map" },
  { value: "cities", label: "Cities" },
];

export const YEAR_PRESETS = [
  { label: "All years", from: YEAR_MIN, to: YEAR_MAX },
  { label: "Last 5", from: YEAR_MAX - 4, to: YEAR_MAX },
  { label: String(YEAR_MAX), from: YEAR_MAX, to: YEAR_MAX },
];

export const YEARS = Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => YEAR_MAX - i);

/** Shown when the API response omits its own attribution list. */
export const FALLBACK_ATTRIBUTION = [
  { name: "GeoNames", url: "https://www.geonames.org/", license: "CC BY 4.0" },
  {
    name: "U.S. Census Bureau 2025 Gazetteer",
    url: "https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2025.html",
    license: "Public domain",
  },
];

/** Continental US view used before any place is picked. */
export const US_CENTER = { lat: 39.5, lng: -98.35 };
export const US_ZOOM = 4;

export const MILES_TO_METERS = 1609.344;

// Heat map colours by the number of players in a place, matching the ramp in MapCanvas.
export const HEAT_BANDS = [
  { key: "blue", label: "1-3", color: "#60a5fa", min: 0, max: 3 },
  { key: "green", label: "4-10", color: "#34d399", min: 4, max: 10 },
  { key: "orange", label: "11-25", color: "#f97316", min: 11, max: 25 },
  { key: "red", label: "26+", color: "#dc2626", min: 26, max: Infinity },
];
