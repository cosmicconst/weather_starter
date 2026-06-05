import { useState, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useStore } from '../state/store';

function FitBounds({ bounds }: { bounds: L.LatLngExpression[] | null }) {
  const map = useMap();
  useEffect(() => {
    if (!bounds || bounds.length === 0) return;
    try {
      const b = L.latLngBounds(bounds as any);
      map.fitBounds(b, { padding: [40, 40] });
    } catch {
      // ignore
    }
  }, [map, bounds]);
  return null;
}

function InvalidateSize() {
  const map = useMap();
  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 100);
    return () => window.clearTimeout(timer);
  }, [map]);
  return null;
}

export function MapCard() {
  const { locations } = useStore();
  const [fullscreen, setFullscreen] = useState(false);

  const points = useMemo(
    () => locations.map((l) => [l.latitude, l.longitude] as [number, number]),
    [locations],
  );

  const bounds = points.length > 0 ? points : null;
  const center = points.length > 0 ? points[0] : ([1.3521, 103.8198] as [number, number]);

  const smallStyle: React.CSSProperties = { height: 220, width: '100%' };
  const fullStyle: React.CSSProperties = { height: '100vh', width: '100vw' };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setFullscreen(false);
    }
    if (fullscreen) document.addEventListener('keydown', onKey as any);
    return () => document.removeEventListener('keydown', onKey as any);
  }, [fullscreen]);

  return (
    <>
      <section className="relative col-span-1 lg:col-span-1">
        <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-0 backdrop-blur-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
              Map
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="rounded-md bg-white/[0.06] px-2 py-1 text-xs text-white/85 hover:bg-white/[0.12]"
              >
                Expand
              </button>
            </div>
          </div>
          <div className="px-0">
            <MapContainer
              center={center}
              zoom={12}
              style={smallStyle}
              scrollWheelZoom={false}
              attributionControl={false}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {bounds && <FitBounds bounds={bounds} />}
              {locations.map((loc) => (
                <CircleMarker
                  key={loc.id}
                  center={[loc.latitude, loc.longitude]}
                  radius={8}
                  pathOptions={{ color: '#fff', fillColor: '#0ea5e9', fillOpacity: 0.9 }}
                >
                  <Tooltip direction="top" offset={[0, -10]} permanent className="text-xs">
                    <div className="whitespace-nowrap px-2 py-0.5 rounded bg-black/60 text-white">
                      <div className="font-medium">
                        {loc.weather.area ??
                          `${loc.latitude.toFixed(3)}, ${loc.longitude.toFixed(3)}`}
                      </div>
                      <div className="text-[11px]">{loc.weather.condition}</div>
                    </div>
                  </Tooltip>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
        </div>
      </section>

      {fullscreen && (
        <div
          className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/70"
          onClick={() => setFullscreen(false)}
        >
          <div className="relative h-full w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              aria-label="Back to app"
              className="absolute left-4 top-4 z-60 rounded-full bg-white/10 px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/20"
            >
              ← Back
            </button>
            <MapContainer
              center={center}
              zoom={12}
              style={fullStyle}
              scrollWheelZoom={true}
              attributionControl={false}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {bounds && <FitBounds bounds={bounds} />}
              <InvalidateSize />
              {locations.map((loc) => (
                <CircleMarker
                  key={loc.id}
                  center={[loc.latitude, loc.longitude]}
                  radius={10}
                  pathOptions={{ color: '#fff', fillColor: '#0ea5e9', fillOpacity: 0.95 }}
                >
                  <Tooltip direction="top" offset={[0, -12]} permanent>
                    <div className="whitespace-nowrap px-2 py-0.5 rounded bg-black/70 text-white">
                      <div className="font-medium">
                        {loc.weather.area ??
                          `${loc.latitude.toFixed(3)}, ${loc.longitude.toFixed(3)}`}
                      </div>
                      <div className="text-[13px]">{loc.weather.condition}</div>
                    </div>
                  </Tooltip>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
        </div>
      )}
    </>
  );
}
