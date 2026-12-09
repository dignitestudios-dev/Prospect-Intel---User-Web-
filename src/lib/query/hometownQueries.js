import axiosinstance from "../../axios";

/**
 * Hometown demographics + NFL draft context for one hometown, in a single response.
 * Radii are left to the API defaults (30 mi summary, 50 mi position, 30 mi nearby).
 */
export const getHometownBackground = async (
  { hometown, state, position, yearFrom, yearTo, nearbyMode, page, limit },
  signal,
) => {
  const res = await axiosinstance.get("/hometown/football-background", {
    params: { hometown, state, position, yearFrom, yearTo, nearbyMode, page, limit },
    signal,
  });
  return res?.data?.data;
};
