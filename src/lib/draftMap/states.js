// US states and DC with a representative centre point (lat, lng).
// The API doesn't geocode text, so a state search sends one of these as the centre.
export const US_STATES = [
  { code: "AL", name: "Alabama", lat: 32.806, lng: -86.791 },
  { code: "AK", name: "Alaska", lat: 61.385, lng: -152.268 },
  { code: "AZ", name: "Arizona", lat: 33.729, lng: -111.431 },
  { code: "AR", name: "Arkansas", lat: 34.97, lng: -92.373 },
  { code: "CA", name: "California", lat: 36.116, lng: -119.682 },
  { code: "CO", name: "Colorado", lat: 39.06, lng: -105.311 },
  { code: "CT", name: "Connecticut", lat: 41.597, lng: -72.755 },
  { code: "DE", name: "Delaware", lat: 39.318, lng: -75.507 },
  { code: "DC", name: "District of Columbia", lat: 38.897, lng: -77.026 },
  { code: "FL", name: "Florida", lat: 27.766, lng: -81.686 },
  { code: "GA", name: "Georgia", lat: 33.041, lng: -83.643 },
  { code: "HI", name: "Hawaii", lat: 21.094, lng: -157.498 },
  { code: "ID", name: "Idaho", lat: 44.241, lng: -114.479 },
  { code: "IL", name: "Illinois", lat: 40.349, lng: -88.986 },
  { code: "IN", name: "Indiana", lat: 39.849, lng: -86.258 },
  { code: "IA", name: "Iowa", lat: 42.011, lng: -93.21 },
  { code: "KS", name: "Kansas", lat: 38.527, lng: -96.727 },
  { code: "KY", name: "Kentucky", lat: 37.668, lng: -84.67 },
  { code: "LA", name: "Louisiana", lat: 31.169, lng: -91.867 },
  { code: "ME", name: "Maine", lat: 44.693, lng: -69.382 },
  { code: "MD", name: "Maryland", lat: 39.064, lng: -76.802 },
  { code: "MA", name: "Massachusetts", lat: 42.23, lng: -71.53 },
  { code: "MI", name: "Michigan", lat: 43.327, lng: -84.536 },
  { code: "MN", name: "Minnesota", lat: 45.694, lng: -93.9 },
  { code: "MS", name: "Mississippi", lat: 32.74, lng: -89.668 },
  { code: "MO", name: "Missouri", lat: 38.456, lng: -92.288 },
  { code: "MT", name: "Montana", lat: 46.921, lng: -110.454 },
  { code: "NE", name: "Nebraska", lat: 41.125, lng: -98.268 },
  { code: "NV", name: "Nevada", lat: 38.313, lng: -117.055 },
  { code: "NH", name: "New Hampshire", lat: 43.452, lng: -71.563 },
  { code: "NJ", name: "New Jersey", lat: 40.298, lng: -74.521 },
  { code: "NM", name: "New Mexico", lat: 34.841, lng: -106.249 },
  { code: "NY", name: "New York", lat: 42.165, lng: -74.948 },
  { code: "NC", name: "North Carolina", lat: 35.63, lng: -79.806 },
  { code: "ND", name: "North Dakota", lat: 47.528, lng: -99.784 },
  { code: "OH", name: "Ohio", lat: 40.388, lng: -82.765 },
  { code: "OK", name: "Oklahoma", lat: 35.565, lng: -96.929 },
  { code: "OR", name: "Oregon", lat: 44.572, lng: -122.071 },
  { code: "PA", name: "Pennsylvania", lat: 40.59, lng: -77.21 },
  { code: "RI", name: "Rhode Island", lat: 41.68, lng: -71.51 },
  { code: "SC", name: "South Carolina", lat: 33.857, lng: -80.945 },
  { code: "SD", name: "South Dakota", lat: 44.299, lng: -99.438 },
  { code: "TN", name: "Tennessee", lat: 35.747, lng: -86.692 },
  { code: "TX", name: "Texas", lat: 31.054, lng: -97.563 },
  { code: "UT", name: "Utah", lat: 40.15, lng: -111.862 },
  { code: "VT", name: "Vermont", lat: 44.045, lng: -72.71 },
  { code: "VA", name: "Virginia", lat: 37.769, lng: -78.17 },
  { code: "WA", name: "Washington", lat: 47.4, lng: -121.49 },
  { code: "WV", name: "West Virginia", lat: 38.491, lng: -80.954 },
  { code: "WI", name: "Wisconsin", lat: 44.269, lng: -89.616 },
  { code: "WY", name: "Wyoming", lat: 42.756, lng: -107.302 },
];

/** States whose name starts with the text, or whose code equals it ("tx"). */
export const matchStates = (text) => {
  const t = text.trim().toLowerCase();
  if (!t) return [];
  return US_STATES.filter((s) => s.name.toLowerCase().startsWith(t) || s.code.toLowerCase() === t);
};

/** A state by its code ("TX") or full name ("Texas"). */
export const findState = (value) => {
  const t = String(value || "").trim().toLowerCase();
  if (!t) return undefined;
  return US_STATES.find((s) => s.code.toLowerCase() === t || s.name.toLowerCase() === t);
};
