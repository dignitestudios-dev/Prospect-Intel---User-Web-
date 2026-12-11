import { findState } from "./states";

// Place search through Google Places Autocomplete (the "Places API (New)" must be enabled on the key).
const STATE_RADIUS = 250; // widest radius the API allows: closest a circle gets to "the whole state"
// Only these countries have states in our own list; elsewhere a same-named region must not match it.
const OWN_REGIONS = /(USA|United States|Canada|Australia)$/;

/** Suggestions for the text: anything on the planet, from countries to street addresses. */
export async function searchPlaces(lib, input, sessionToken) {
  const { suggestions } = await lib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input,
    sessionToken,
  });

  return (suggestions || [])
    .map((s) => s?.placePrediction)
    .filter(Boolean)
    .map((p) => ({
      id: p.placeId,
      label: p.text?.text || "",
      title: p.mainText?.text || p.text?.text || "",
      sub: p.secondaryText?.text || "",
      prediction: p,
    }));
}

/** The picked suggestion as a search centre. Large areas get the widest radius. */
export async function resolvePlace(item) {
  const types = item?.prediction?.types || [];
  const isState = types.includes("administrative_area_level_1");
  const region = isState && OWN_REGIONS.test(item.sub) ? findState(item.title) : undefined;
  if (region) return { lat: region.lat, lng: region.lng, label: region.name, radius: STATE_RADIUS };

  const place = item.prediction.toPlace();
  await place.fetchFields({ fields: ["location"] });
  const { location } = place;
  if (!location) throw new Error("Place has no location");
  return { lat: location.lat(), lng: location.lng(), label: item.label, ...(isState || types.includes("country") ? { radius: STATE_RADIUS } : {}) };
}

