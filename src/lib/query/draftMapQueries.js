import axiosinstance from "../../axios";

/**
 * Query params shared by the map and player endpoints.
 * - Positions and rounds are sent as one comma list each; none selected means "all", so nothing is sent.
 * - A centre and a radius always travel together; the radius means nothing without a centre.
 */
const buildParams = ({ yearFrom, yearTo, positions, rounds, center, radiusMiles }) => {
  const params = { yearFrom, yearTo };
  if (positions?.length) params.positions = positions.join(",");
  if (rounds?.length) params.rounds = rounds.join(",");
  if (center) {
    params.centerLat = center.lat;
    params.centerLng = center.lng;
    params.radiusMiles = radiusMiles;
  }
  return params;
};

/**
 * Points and summary for the current filters.
 * Always asks for `heatmap`: its per-place weight is the same player count the
 * `cities` mode returns, so switching views never needs a second request.
 */
export const getDraftMap = async (filters, signal) => {
  const res = await axiosinstance.get("/nfl-draft/map", {
    params: { ...buildParams(filters), mode: "heatmap" },
    signal,
  });
  return res?.data?.data;
};

/** Sort params go out only when a column is chosen; otherwise the API's default order (newest year, first pick) applies. */
const sortParams = ({ sortBy, sortDir }) => (sortBy ? { sortBy, sortDir: sortDir || "asc" } : {});

/** All draft picks matching the map filters, sorted and paginated (the List view). */
export const getDraftPlayers = async ({ page = 1, limit = 25, sortBy, sortDir, ...filters }, signal) => {
  const res = await axiosinstance.get("/nfl-draft/map/players", {
    params: { ...buildParams(filters), ...sortParams({ sortBy, sortDir }), page, limit },
    signal,
  });
  return res?.data;
};

/** Error text from a failed blob request (the API's JSON error arrives as a Blob). */
const blobErrorMessage = async (error) => {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      return JSON.parse(await data.text())?.message;
    } catch {
      return undefined;
    }
  }
  return data?.message;
};

/** Downloads every matching row as .xlsx, using the same filters and sort as the list. */
export const exportDraftPlayers = async ({ sortBy, sortDir, ...filters }) => {
  try {
    const res = await axiosinstance.get("/nfl-draft/map/players/export", {
      params: { ...buildParams(filters), ...sortParams({ sortBy, sortDir }) },
      responseType: "blob",
      timeout: 120000,
    });
    const match = (res.headers?.["content-disposition"] || "").match(/filename="?([^";]+)"?/i);
    const filename = match?.[1] || `nfl-draft-players-${new Date().toISOString().slice(0, 10)}.xlsx`;

    const url = URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return filename;
  } catch (error) {
    const message = await blobErrorMessage(error);
    if (message) error.message = message;
    error.apiMessage = message;
    throw error;
  }
};

/** Paginated draft picks for one place. `locationKey` is opaque: it comes from the API and is only encoded here. */
export const getDraftLocationPlayers = async ({ locationKey, page = 1, limit = 25, ...filters }, signal) => {
  const { yearFrom, yearTo, positions, rounds } = buildParams({ ...filters, center: null });
  const res = await axiosinstance.get(
    `/nfl-draft/map/locations/${encodeURIComponent(locationKey)}/players`,
    { params: { yearFrom, yearTo, positions, rounds, page, limit }, signal },
  );
  return res?.data;
};
