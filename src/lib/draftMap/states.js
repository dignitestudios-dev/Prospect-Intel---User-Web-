// States, provinces and territories (United States, Canada, Australia), each with the centre point of the region.
// The API doesn't geocode text, so searching a region sends its centre (and the widest radius) to the API.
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
  { code: "TX", name: "Texas", lat: 31.35, lng: -99.23 },
  { code: "UT", name: "Utah", lat: 40.15, lng: -111.862 },
  { code: "VT", name: "Vermont", lat: 44.045, lng: -72.71 },
  { code: "VA", name: "Virginia", lat: 37.769, lng: -78.17 },
  { code: "WA", name: "Washington", lat: 47.4, lng: -121.49 },
  { code: "WV", name: "West Virginia", lat: 38.491, lng: -80.954 },
  { code: "WI", name: "Wisconsin", lat: 44.269, lng: -89.616 },
  { code: "WY", name: "Wyoming", lat: 42.756, lng: -107.302 },
];

export const CANADIAN_PROVINCES = [
  { code: "AB", name: "Alberta", lat: 55.001, lng: -115.002 },
  { code: "BC", name: "British Columbia", lat: 55.001, lng: -125.002 },
  { code: "MB", name: "Manitoba", lat: 55.001, lng: -97.001 },
  { code: "NB", name: "New Brunswick", lat: 46.5, lng: -66.75 },
  { code: "NL", name: "Newfoundland and Labrador", lat: 53.822, lng: -61.23 },
  { code: "NT", name: "Northwest Territories", lat: 65.0, lng: -118.0, type: "Territory" },
  { code: "NS", name: "Nova Scotia", lat: 45.196, lng: -63.165 },
  { code: "NU", name: "Nunavut", lat: 65.038, lng: -92.554, type: "Territory" },
  { code: "ON", name: "Ontario", lat: 50.001, lng: -86.001 },
  { code: "PE", name: "Prince Edward Island", lat: 46.504, lng: -63.595 },
  { code: "QC", name: "Quebec", lat: 52.476, lng: -71.826 },
  { code: "SK", name: "Saskatchewan", lat: 55.532, lng: -106.141 },
  { code: "YT", name: "Yukon", lat: 63.0, lng: -136.003, type: "Territory" },
];

export const AUSTRALIAN_STATES = [
  { code: "ACT", name: "Australian Capital Territory", lat: -35.488, lng: 149.003, type: "Territory" },
  { code: "NSW", name: "New South Wales", lat: -31.876, lng: 147.287 },
  { code: "NT", name: "Northern Territory", lat: -19.852, lng: 133.23, type: "Territory" },
  { code: "QLD", name: "Queensland", lat: -22.165, lng: 144.584 },
  { code: "SA", name: "South Australia", lat: -30.534, lng: 135.63 },
  { code: "TAS", name: "Tasmania", lat: -42.035, lng: 146.637 },
  { code: "VIC", name: "Victoria", lat: -36.599, lng: 144.678 },
  { code: "WA", name: "Western Australia", lat: -25.23, lng: 121.019 },
];

const tag = (list, country, type) => list.map((r) => ({ type, ...r, country }));

/** Every searchable region. The United States come first, so a shared code ("WA", "NT") resolves there first. */
export const REGIONS = [
  ...tag(US_STATES, "United States", "State"),
  ...tag(CANADIAN_PROVINCES, "Canada", "Province"),
  ...tag(AUSTRALIAN_STATES, "Australia", "State"),
];

/** Regions whose name starts with the text, or whose code equals it ("tx", "on", "nsw"). */
export const matchStates = (text) => {
  const t = text.trim().toLowerCase();
  if (!t) return [];
  return REGIONS.filter((s) => s.name.toLowerCase().startsWith(t) || s.code.toLowerCase() === t);
};

/** A region by its code ("TX", "ON") or full name ("Texas"). Codes shared by two countries resolve to the first. */
export const findState = (value) => {
  const t = String(value || "").trim().toLowerCase();
  if (!t) return undefined;
  return REGIONS.find((s) => s.code.toLowerCase() === t || s.name.toLowerCase() === t);
};
