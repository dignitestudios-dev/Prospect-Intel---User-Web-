import { useMemo } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getDraftLocationPlayers, getDraftMap, getDraftPlayers } from "../../lib/query/draftMapQueries";

const FIVE_MIN = 1000 * 60 * 5;

/** Readable message from an axios error (the API sends `{ success:false, message }`). */
export const apiMessage = (error, fallback = "Something went wrong. Please try again.") =>
  error?.apiMessage || error?.response?.data?.message || fallback;

export const LIST_PAGE_SIZE = 25;

/** The List view: every pick matching the map filters, one sorted page at a time. */
export function useDraftPlayers({ filters, sortBy, sortDir, page, enabled }) {
  const { yearFrom, yearTo, positions, rounds, center, radiusMiles } = filters;
  return useQuery({
    queryKey: [
      "draftPlayers",
      yearFrom,
      yearTo,
      positions.join(","),
      rounds.join(","),
      center?.lat,
      center?.lng,
      center ? radiusMiles : null,
      sortBy,
      sortDir,
      page,
    ],
    queryFn: ({ signal }) =>
      getDraftPlayers(
        { yearFrom, yearTo, positions, rounds, center, radiusMiles, sortBy, sortDir, page, limit: LIST_PAGE_SIZE },
        signal,
      ),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: FIVE_MIN,
    retry: (count, err) => err?.response?.status >= 500 && count < 1,
    refetchOnWindowFocus: false,
  });
}

/**
 * Map points + summary. One request feeds both the map and the side panel,
 * so the numbers shown always match what is drawn.
 */
export function useDraftMap(filters) {
  const { yearFrom, yearTo, positions, rounds, center, radiusMiles } = filters;
  const posKey = positions.join(",");
  const rdKey = rounds.join(",");
  const query = useQuery({
    queryKey: ["draftMap", yearFrom, yearTo, posKey, rdKey, center?.lat, center?.lng, center ? radiusMiles : null],
    queryFn: ({ signal }) => getDraftMap({ yearFrom, yearTo, positions, rounds, center, radiusMiles }, signal),
    placeholderData: keepPreviousData,
    staleTime: FIVE_MIN,
    retry: (count, err) => err?.response?.status >= 500 && count < 1,
    refetchOnWindowFocus: false,
  });

  // One shape for both views: `count` is the weight (heat map) or the player total (cities).
  const points = useMemo(
    () =>
      (query.data?.points || [])
        .filter((p) => Array.isArray(p.coordinates) && p.coordinates.length === 2)
        .map((p) => ({
          locationKey: p.locationKey,
          city: p.city,
          state: p.stateOrProvince,
          country: p.country,
          coordinates: p.coordinates, // [lng, lat]
          count: Number(p.weight ?? p.players) || 0,
        })),
    [query.data],
  );

  return { ...query, points, summary: query.data?.summary, attribution: query.data?.coordinateAttribution?.sources };
}

/** One page of draft picks for a clicked place, with the same year/position filters as the map. */
export function useLocationPlayers({ locationKey, filters, page, limit = 25 }) {
  const { yearFrom, yearTo, positions, rounds } = filters;
  return useQuery({
    queryKey: ["draftMapPlayers", locationKey, yearFrom, yearTo, positions.join(","), rounds.join(","), page, limit],
    queryFn: ({ signal }) =>
      getDraftLocationPlayers({ locationKey, yearFrom, yearTo, positions, rounds, page, limit }, signal),
    enabled: Boolean(locationKey),
    // Keep the old rows while paging inside one place, but never show another place's players while loading.
    placeholderData: (prev, prevQuery) => (prevQuery?.queryKey?.[1] === locationKey ? prev : undefined),
    staleTime: FIVE_MIN,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export const placeName = (p) => [p.city, p.state].filter(Boolean).join(", ");
