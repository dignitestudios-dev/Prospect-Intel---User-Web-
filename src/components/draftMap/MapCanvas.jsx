import { useEffect, useMemo, useRef, useState } from "react";
import { Map as GoogleMap, useMap } from "@vis.gl/react-google-maps";
import { GoogleMapsOverlay } from "@deck.gl/google-maps";
import { HeatmapLayer } from "@deck.gl/aggregation-layers";
import { ScatterplotLayer } from "@deck.gl/layers";
import { MILES_TO_METERS, US_CENTER, US_ZOOM } from "../../lib/draftMap/constants";
import { placeName } from "./hooks";

// Keep the base map quiet so the data is what you read.
// Light grey base (same look as the V2 map) so the colours carry all the meaning.
const MAP_STYLES = [
  { elementType: "geometry", stylers: [{ color: "#eceff3" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8a94a3" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }, { weight: 3 }] },
  { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#c9d0d9" }] },
  { featureType: "administrative.land_parcel", stylers: [{ visibility: "off" }] },
  { featureType: "administrative.neighborhood", stylers: [{ visibility: "off" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#f8f9fb" }] },
  { featureType: "road", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#d3e0ec" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#9fb3c8" }] },
];

// Cool to hot, the same blue > green > amber > orange > red ramp as V2.
const HEAT_STOPS = [
  [96, 165, 250],
  [52, 211, 153],
  [251, 191, 36],
  [249, 115, 22],
  [220, 38, 38],
  [153, 27, 27],
];

// Colours for a heat layer whose hottest spot has `maxCount` players. deck.gl always stretches the colour
// range to the busiest spot in view, which makes a lone player red. So the range is cut short: the hot end
// is only reached by places with about REF_PLAYERS players or more. Many small steps keep it smooth.
const HEAT_STEPS = 32;
const REF_PLAYERS = 36;
const heatRange = (maxCount) => {
  const top = Math.min(1, Math.sqrt(Math.max(1, maxCount) / REF_PLAYERS));
  return Array.from({ length: HEAT_STEPS }, (_, i) => {
    const x = ((i / (HEAT_STEPS - 1)) * top) * (HEAT_STOPS.length - 1);
    const a = Math.min(HEAT_STOPS.length - 2, Math.floor(x));
    const f = x - a;
    return HEAT_STOPS[a].map((c, k) => Math.round(c + (HEAT_STOPS[a + 1][k] - c) * f));
  });
};
const BLUE = [10, 124, 194];

const bubbleRadius = (count) => Math.min(34, 5 + Math.sqrt(count) * 4);

/** Hosts one deck.gl overlay on the Google map and keeps its layers in sync. */
function DeckOverlay({ layers }) {
  const map = useMap();
  // A separate canvas on top of the map: works with any Google map style and needs no cloud Map ID.
  const overlay = useMemo(() => new GoogleMapsOverlay({ interleaved: false }), []);

  useEffect(() => {
    if (!map) return undefined;
    overlay.setMap(map);
    return () => overlay.setMap(null);
  }, [map, overlay]);

  useEffect(() => () => overlay.finalize(), [overlay]);
  useEffect(() => overlay.setProps({ layers }), [overlay, layers]);
  return null;
}

const US_BOUNDS = { north: 49.5, south: 24.5, west: -125, east: -66.5 };
// On wide screens the floating panel covers the left 340px, so keep data clear of it.
const cameraPadding = () => ({
  top: 40,
  right: 40,
  bottom: 40,
  left: window.matchMedia("(min-width: 1024px)").matches ? 420 : 40,
});

/** Moves the camera when the place changes or the user picks a place from the summary. */
function CameraController({ center, radiusMiles, focus }) {
  const map = useMap();
  const hadCenter = useRef(false);

  useEffect(() => {
    if (!map) return;
    if (center) {
      const dLat = radiusMiles / 69;
      const dLng = radiusMiles / (69 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)));
      map.fitBounds(
        {
          north: center.lat + dLat,
          south: center.lat - dLat,
          east: center.lng + dLng,
          west: center.lng - dLng,
        },
        cameraPadding(),
      );
      hadCenter.current = true;
    } else {
      map.fitBounds(US_BOUNDS, cameraPadding());
      hadCenter.current = false;
    }
  }, [map, center, radiusMiles]);

  useEffect(() => {
    if (!map || !focus) return;
    map.panTo({ lat: focus.lat, lng: focus.lng });
    if ((map.getZoom() || 0) < 8) map.setZoom(9);
  }, [map, focus]);

  return null;
}

export default function MapCanvas({ points, mode, center, radiusMiles, focus, loading, onSelect }) {
  const [hover, setHover] = useState(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  const layers = useMemo(() => {
    const handlers = {
      pickable: true,
      onHover: (info) =>
        setHover(() => {
          if (!info.object) return null;
          return { point: info.object, x: info.x, y: info.y };
        }),
      onClick: (info) => info.object && onSelectRef.current?.(info.object),
    };

    const list = [];
    const maxCount = points.reduce((m, p) => Math.max(m, p.count), 0);

    if (center) {
      list.push(
        new ScatterplotLayer({
          id: "draft-radius",
          data: [center],
          getPosition: (d) => [d.lng, d.lat],
          radiusUnits: "meters",
          getRadius: radiusMiles * MILES_TO_METERS,
          getFillColor: [...BLUE, 22],
          getLineColor: [...BLUE, 220],
          stroked: true,
          lineWidthMinPixels: 2,
        }),
      );
    }

    if (mode === "cities") {
      list.push(
        new ScatterplotLayer({
          id: "draft-cities",
          data: points,
          getPosition: (d) => d.coordinates,
          getRadius: (d) => bubbleRadius(d.count),
          radiusUnits: "pixels",
          getFillColor: [...BLUE, 175],
          getLineColor: [255, 255, 255, 235],
          stroked: true,
          lineWidthMinPixels: 1.5,
          ...handlers,
        }),
      );
    } else {
      list.push(
        new HeatmapLayer({
          id: "draft-heat",
          data: points,
          getPosition: (d) => d.coordinates,
          getWeight: (d) => d.count,
          aggregation: "SUM",
          radiusPixels: 42,
          intensity: 1.2,
          threshold: 0.04,
          colorRange: heatRange(maxCount),
        }),
        // Small dark dots mark each hometown (as in V2) and are the click targets.
        new ScatterplotLayer({
          id: "draft-hit",
          data: points,
          getPosition: (d) => d.coordinates,
          getRadius: 4,
          radiusMinPixels: 3,
          radiusMaxPixels: 6,
          radiusUnits: "pixels",
          getFillColor: [15, 23, 42, 150],
          getLineColor: [255, 255, 255, 220],
          stroked: true,
          lineWidthMinPixels: 1,
          ...handlers,
        }),
      );
    }
    return list;
  }, [points, mode, center, radiusMiles]);

  // Drop a stale tooltip when the data under it changes.
  useEffect(() => setHover(null), [points, mode]);

  return (
    <div className="relative h-full w-full" onMouseLeave={() => setHover(null)}>
      <GoogleMap
        defaultCenter={US_CENTER}
        defaultZoom={US_ZOOM}
        minZoom={3}
        gestureHandling="greedy"
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl={false}
        clickableIcons={false}
        styles={MAP_STYLES}
        style={{ width: "100%", height: "100%" }}
      >
        <DeckOverlay layers={layers} />
        <CameraController center={center} radiusMiles={radiusMiles} focus={focus} />
      </GoogleMap>

      {hover && (
        <div
          role="tooltip"
          className="glass-strong pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg px-3 py-2 text-[13px]"
          style={{ left: hover.x, top: hover.y - 12 }}
        >
          <p className="font-semibold text-ink">{placeName(hover.point) || "Unknown place"}</p>
          <p className="text-ink-500">
            {hover.point.count.toLocaleString()} {hover.point.count === 1 ? "player" : "players"}
          </p>
        </div>
      )}

      {loading && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center bg-white/35 pt-4 backdrop-blur-[1px]">
          <span
            role="status"
            className="glass-strong inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-700 shadow-lift"
          >
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-signal border-t-transparent" />
            Applying filters…
          </span>
        </div>
      )}
    </div>
  );
}
