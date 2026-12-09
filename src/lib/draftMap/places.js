import { matchStates } from "./states";

const STATE_RADIUS = 250; // widest radius the API allows: closest a circle gets to "the whole state"
const MAX_RESULTS = 8;

let loading = null;

/** Hometown list ([city, state, country, lat, lng, picks]) is bundled but loaded on first search only. */
const loadPlaces = () => {
  if (!loading) {
    loading = import("./places.json").then((m) =>
      m.default.map(([city, state, country, lat, lng, picks]) => ({
        city,
        state,
        country,
        lat,
        lng,
        picks,
        key: `${city} ${state}`.toLowerCase(),
        cityKey: city.toLowerCase(),
        stateKey: state.toLowerCase(),
      })),
    );
    loading.catch(() => {
      loading = null; // allow a retry after a failed chunk load
    });
  }
  return loading;
};

export const preloadPlaces = () => {
  loadPlaces().catch(() => {});
};

/** States first, then cities whose name starts with (or contains) the text, most draft picks first. */
export async function searchPlaces(text) {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  const oneLetter = q.length === 1; // keep a single letter tidy: prefix matches only, fewer states

  const states = matchStates(q).slice(0, oneLetter ? 3 : undefined).map((s) => ({
    id: `state-${s.country}-${s.code}`,
    label: s.name,
    sub: `${s.type} · ${s.country} · searches around its centre`,
    lat: s.lat,
    lng: s.lng,
    radius: STATE_RADIUS,
  }));

  const places = await loadPlaces();
  const starts = [];
  const contains = [];
  for (const p of places) {
    if (p.cityKey.startsWith(q) || p.key.startsWith(q)) starts.push(p);
    else if (!oneLetter && p.key.includes(q)) contains.push(p);
    if (starts.length >= MAX_RESULTS) break; // list is already sorted by picks
  }

  const cities = [...starts, ...contains].slice(0, MAX_RESULTS).map((p) => ({
    id: `${p.city}|${p.state}|${p.country}`,
    label: p.country && p.country !== "USA" ? `${p.city}, ${p.state}, ${p.country}` : `${p.city}, ${p.state}`,
    sub: `${p.picks} draft ${p.picks === 1 ? "pick" : "picks"}`,
    lat: p.lat,
    lng: p.lng,
  }));

  return [...states, ...cities];
}
