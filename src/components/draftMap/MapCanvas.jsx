import { useEffect, useMemo, useRef, useState } from "react";
import { Map as GoogleMap, useMap } from "@vis.gl/react-google-maps";
import { GoogleMapsOverlay } from "@deck.gl/google-maps";
import { HeatmapLayer } from "@deck.gl/aggregation-layers";
import { ScatterplotLayer } from "@deck.gl/layers";
import { MILES_TO_METERS, US_CENTER, US_ZOOM } from "../../lib/draftMap/constants";
import { placeName } from "./hooks";
import MapLoader from "./MapLoader";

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

// 64 smooth steps along the ramp.
const HEAT_STEPS = 64;
const COLOR_RANGE = Array.from({ length: HEAT_STEPS }, (_, i) => {
  const x = (i / (HEAT_STEPS - 1)) * (HEAT_STOPS.length - 1);
  const a = Math.min(HEAT_STOPS.length - 2, Math.floor(x));
  const f = x - a;
  return HEAT_STOPS[a].map((c, k) => Math.round(c + (HEAT_STOPS[a + 1][k] - c) * f));
});

// ---- Heat colours that do not depend on the view -------------------------------------------------------
// By default deck.gl stretches the colour ramp to the busiest spot on screen, so the same place is green when
// zoomed out and red once you zoom in on it. A fixed colorDomain stops that: the colour then comes from the
// number of players alone (about 1 = blue, 6 = green, 18 = orange, REF_PLAYERS or more = dark red).
// deck.gl measures a fixed domain per metre of ground, so it has to be re-scaled as the zoom (and, a little,
// the latitude) changes for a place to keep one colour. HEAT_K and the texture size were calibrated against a
// real layer at several zooms and latitudes: the same weight gives the same colour at every zoom.
const REF_PLAYERS = 36;
const HEAT_TEXTURE_SIZE = 512; // HEAT_K is calibrated for this size
const HEAT_K = 2.2154e-5;
const HEAT_FLOOR = 0.01; // below this share of the top value a pixel fades out (the soft edge)
const deckZoomOf = (googleZoom) => googleZoom - 1; // deck.gl counts 512px tiles, Google 256px
const heatDomain = (googleZoom, lat) => {
  const hi = (REF_PLAYERS * HEAT_K * 2 ** deckZoomOf(googleZoom)) / Math.cos((lat * Math.PI) / 180);
  return [hi * HEAT_FLOOR, hi];
};
// Zooming in further than this makes the heat blob wash out, so the map stops here.
const MAX_ZOOM = 16;
const BLUE = [10, 124, 194];

const bubbleRadius = (count) => Math.min(34, 5 + Math.sqrt(count) * 4);

/** Reports the map's zoom and centre latitude (rounded, so tiny pans don't rebuild the layers). */
function ViewTracker({ onView }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return undefined;
    const read = () => {
      const zoom = map.getZoom();
      const lat = map.getCenter()?.lat();
      if (!Number.isFinite(zoom) || !Number.isFinite(lat)) return;
      const next = { zoom: Math.round(zoom * 50) / 50, lat: Math.round(lat * 2) / 2 };
      onView((prev) => (prev && prev.zoom === next.zoom && prev.lat === next.lat ? prev : next));
    };
    read();
    const handles = [map.addListener("zoom_changed", read), map.addListener("idle", read)];
    return () => handles.forEach((h) => h.remove());
  }, [map, onView]);
  return null;
}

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
// The controls sit beside the map (not over it), so the map area is all visible: even padding.
const cameraPadding = () => ({ top: 40, right: 40, bottom: 40, left: 40 });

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

export default function MapCanvas({ points, mode, center, radiusMiles, focus, loading, initialLoad = false, onSelect, onPickArea }) {
  const [hover, setHover] = useState(null);
  const [view, setView] = useState(null); // { zoom, lat } of the Google map
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);
  const onPickAreaRef = useRef(onPickArea);
  useEffect(() => {
    onPickAreaRef.current = onPickArea;
  }, [onPickArea]);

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
          colorRange: COLOR_RANGE,
          colorDomain: heatDomain(view?.zoom ?? US_ZOOM, view?.lat ?? US_CENTER.lat),
          weightsTextureSize: HEAT_TEXTURE_SIZE,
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
  }, [points, mode, center, radiusMiles, view]);

  // Drop a stale tooltip when the data under it changes.
  useEffect(() => setHover(null), [points, mode]);

  return (
    <div className="relative h-full w-full" onMouseLeave={() => setHover(null)}>
      <GoogleMap
        defaultCenter={US_CENTER}
        defaultZoom={US_ZOOM}
        minZoom={3}
        maxZoom={MAX_ZOOM}
        gestureHandling="greedy"
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl={false}
        clickableIcons={false}
        // Double-click drops a pin and explores that area (zoom stays on scroll / +/-).
        disableDoubleClickZoom
        onDblclick={(e) => {
          const ll = e.detail?.latLng;
          if (ll) onPickAreaRef.current?.({ lat: ll.lat, lng: ll.lng });
        }}
        styles={MAP_STYLES}
        style={{ width: "100%", height: "100%" }}
      >
        <ViewTracker onView={setView} />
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

      {loading && <MapLoader first={initialLoad} />}
    </div>
  );
}
