"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Locate, MapPin, Search, X } from "lucide-react";

/**
 * Map-based location picker (Leaflet + OpenStreetMap + Nominatim — no API key).
 *
 * Lets the user:
 *  - Search for a place (Nominatim search)
 *  - Click the map to drop a pin (reverse geocoded to city/area/region/country)
 *  - Use their device GPS via the "Use my location" button
 *
 * Emits `onChange` with the shape the backend expects for both
 * /tutor-requests and /tutor-applications:
 *   { gps_latitude, gps_longitude, country, region, city, area, address }
 */

export interface LocationValue {
  gps_latitude?: number | null;
  gps_longitude?: number | null;
  country?: string;
  region?: string;
  city?: string;
  area?: string;
  address?: string;
}

interface PlaceResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface NominatimAddress {
  road?: string;
  suburb?: string;
  city_district?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  state?: string;
  country?: string;
  neighbourhood?: string;
  [key: string]: string | undefined;
}

const DEFAULT_CENTER: [number, number] = [9.02, 38.75]; // Addis Ababa
const DEFAULT_ZOOM = 7;

/** Extract a human-friendly address summary from a Nominatim address object. */
function summarizeAddress(a?: NominatimAddress): { country?: string; region?: string; city?: string; area?: string } {
  if (!a) return {};
  const city = a.city || a.town || a.village || a.municipality || a.city_district;
  const area = a.suburb || a.neighbourhood || a.city_district || a.road;
  return {
    country: a.country,
    region: a.state,
    city,
    area,
  };
}

export default function LocationPicker({
  value,
  onChange,
}: {
  value?: LocationValue;
  onChange: (v: LocationValue) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").Marker | null>(null);
  const leafletModRef = useRef<typeof import("leaflet") | null>(null);
  const clickHandlerRef = useRef<((e: import("leaflet").LeafletMouseEvent) => void) | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  // Suppresses the debounced search right after a result is picked, so the
  // dropdown doesn't pop back open with a duplicate of the chosen place.
  const suppressNextSearchRef = useRef(false);

  /** Drop/refresh the marker at the given coordinates. */
  const placeMarker = useCallback((lat: number, lng: number) => {
    const map = mapRef.current;
    const L = leafletModRef.current;
    if (!map || !L) return;
    if (!markerRef.current) {
      const icon = L.divIcon({
        className: "",
        html: `<div style="width:26px;height:26px;background:#594fb6;border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 3px 10px rgba(0,0,0,.35);position:relative"><div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(45deg);width:8px;height:8px;background:#fff;border-radius:50%"></div></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 26],
      });
      markerRef.current = L.marker([lat, lng], { icon }).addTo(map);
    } else {
      markerRef.current.setLatLng([lat, lng]);
    }
    map.setView([lat, lng], Math.max(map.getZoom(), 13), { animate: true });
  }, []);

  /** Reverse-geocode a coordinate into city/area/region/country and emit. */
  const reverseGeocode = useCallback(
    async (lat: number, lng: number) => {
      setGeocoding(true);
      setMapError(null);
      try {
        // No custom headers: a non-simple header would force a CORS preflight
        // that Nominatim's server may reject, breaking the request. The browser
        // already sends the User-Agent/Referer Nominatim asks clients for.
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`,
        );
        if (!res.ok) throw new Error("Geocoding failed");
        const data = (await res.json()) as { address?: NominatimAddress; display_name?: string };
        const { country, region, city, area } = summarizeAddress(data.address);
        onChange({
          gps_latitude: Number(lat.toFixed(6)),
          gps_longitude: Number(lng.toFixed(6)),
          country,
          region,
          city,
          area,
          address: data.display_name,
        });
      } catch {
        // Still record the coordinates even if reverse geocoding fails, and
      // clear any address fields from a previous selection so the summary
      // never shows a stale place with the new pin.
        onChange({
          gps_latitude: Number(lat.toFixed(6)),
          gps_longitude: Number(lng.toFixed(6)),
          country: undefined,
          region: undefined,
          city: undefined,
          area: undefined,
          address: undefined,
        });
        setMapError("Could not resolve the address — coordinates were saved.");
      } finally {
        setGeocoding(false);
      }
    },
    [onChange],
  );

  /** Search places via Nominatim. */
  const searchPlaces = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&q=${encodeURIComponent(q)}`,
      );
      if (!res.ok) throw new Error("Search failed");
      const data = (await res.json()) as PlaceResult[];
      setResults(data);
      setSearchOpen(true);
    } catch {
      setSearchError("Could not search places. Try clicking the map instead.");
    } finally {
      setSearching(false);
    }
  }, []);

  // Debounced search while typing.
  useEffect(() => {
    if (suppressNextSearchRef.current) {
      suppressNextSearchRef.current = false;
      return;
    }
    if (!query.trim()) {
      setResults([]);
      setSearchOpen(false);
      return;
    }
    const t = setTimeout(() => searchPlaces(query), 450);
    return () => clearTimeout(t);
  }, [query, searchPlaces]);

  // Initialize the map once (client-only dynamic import keeps SSR safe).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mod = await import("leaflet");
        // CJS/UMD bundles expose the L object under `.default` after webpack
        // interop; ESM builds expose the named exports directly. Handle both.
        const L = (mod.default ?? mod) as typeof import("leaflet");
        await import("leaflet/dist/leaflet.css");
        if (cancelled || !containerRef.current) return;
        leafletModRef.current = L;

        const map = L.map(containerRef.current, {
          center: DEFAULT_CENTER,
          zoom: DEFAULT_ZOOM,
          scrollWheelZoom: false,
        });
        mapRef.current = map;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);

        const onClick = (e: import("leaflet").LeafletMouseEvent) => {
          placeMarker(e.latlng.lat, e.latlng.lng);
          void reverseGeocode(e.latlng.lat, e.latlng.lng);
        };
        clickHandlerRef.current = onClick;
        map.on("click", onClick);

        // If a value already exists (e.g. reopening the modal), show its pin.
        if (value?.gps_latitude != null && value?.gps_longitude != null) {
          placeMarker(value.gps_latitude, value.gps_longitude);
        }
      } catch {
        if (!cancelled) setMapError("Could not load the map. Please try the search field instead.");
      }
    })();
    return () => {
      cancelled = true;
      if (clickHandlerRef.current && mapRef.current) {
        mapRef.current.off("click", clickHandlerRef.current);
      }
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      leafletModRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Use the device's GPS. */
  const locateMe = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setMapError("Geolocation is not supported on this device.");
      return;
    }
    setLocating(true);
    setMapError(null);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocating(false);
        placeMarker(pos.coords.latitude, pos.coords.longitude);
        void reverseGeocode(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setLocating(false);
        setMapError("Could not access your location. Check permissions or click the map.");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }, [placeMarker, reverseGeocode]);

  const selectPlace = useCallback(
    (p: PlaceResult) => {
      const lat = Number(p.lat);
      const lng = Number(p.lon);
      // Only arm the suppression when the query actually changes — otherwise
      // the flag would linger and silently swallow the next real keystroke.
      setQuery(prev => {
        if (prev !== p.display_name) suppressNextSearchRef.current = true;
        return p.display_name;
      });
      setResults([]);
      setSearchOpen(false);
      placeMarker(lat, lng);
      void reverseGeocode(lat, lng);
    },
    [placeMarker, reverseGeocode],
  );

  const summary = value
    ? [value.area, value.city, value.region, value.country].filter(Boolean).join(", ")
    : "";

  const hasCoords = value?.gps_latitude != null && value?.gps_longitude != null;

  return (
    <div className="space-y-2">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setSearchOpen(true)}
          placeholder="Search your city, area, or address..."
          className="w-full pl-9 pr-9 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
        />
        {query && (
          <button
            onClick={() => { setQuery(""); setResults([]); setSearchOpen(false); }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-gray-100 text-gray-400"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {searching && <Loader2 className="absolute right-9 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" />}

        {searchOpen && results.length > 0 && (
          <div className="absolute z-[500] mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
            {results.map(r => (
              <button
                key={r.place_id}
                onClick={() => selectPlace(r)}
                className="w-full text-left px-3.5 py-2.5 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary transition flex items-start gap-2"
              >
                <MapPin className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span className="line-clamp-2">{r.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map — `z-0` isolates Leaflet's internal high z-indexes (controls can
          reach 1000) so they never paint over the search dropdown above. */}
      <div className="relative z-0 rounded-xl overflow-hidden border border-gray-200">
        <div ref={containerRef} className="h-48 w-full bg-gray-100" style={{ minHeight: 192 }} />
        {/* Use-my-location overlay */}
        <button
          onClick={locateMe}
          disabled={locating}
          className="absolute top-2 right-2 z-[500] px-3 py-2 bg-white/95 hover:bg-white border border-gray-200 rounded-xl shadow-md text-xs font-semibold text-gray-700 hover:text-primary transition-all flex items-center gap-1.5 disabled:opacity-60"
        >
          {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Locate className="w-3.5 h-3.5 text-primary" />}
          {locating ? "Locating..." : "Use my location"}
        </button>
        {geocoding && (
          <div className="absolute bottom-2 left-2 z-[500] px-2.5 py-1.5 bg-white/95 border border-gray-200 rounded-lg text-[11px] text-gray-500 flex items-center gap-1.5 shadow-sm">
            <Loader2 className="w-3 h-3 animate-spin" /> Resolving address…
          </div>
        )}
      </div>

      {/* Result summary */}
      <div className="text-xs text-gray-500 flex items-start gap-1.5 px-0.5">
        {hasCoords ? (
          <>
            <MapPin className="w-3.5 h-3.5 text-primary mt-px flex-shrink-0" />
            <span>
              {summary ? <span className="text-gray-700 font-medium">{summary}</span> : "Location selected."}
              {" "}
              <span className="text-gray-400">
                ({Number(value?.gps_latitude).toFixed(5)}, {Number(value?.gps_longitude).toFixed(5)})
              </span>
            </span>
          </>
        ) : (
          <span>Click the map, search, or use GPS to set your exact location.</span>
        )}
      </div>

      {(mapError || searchError) && (
        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">{mapError || searchError}</p>
      )}
    </div>
  );
}
