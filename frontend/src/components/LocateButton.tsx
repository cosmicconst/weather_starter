import { useState } from 'react';
import { useStore } from '../state/store';
import { LocateIcon, SpinnerIcon } from './icons';

export function LocateButton() {
  const { locations, select, create } = useStore();
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLocate() {
    setError(null);
    setDetecting(true);

    if (!('geolocation' in navigator)) {
      setError('Your browser does not support geolocation');
      setDetecting(false);
      return;
    }

    let position: GeolocationPosition;
    try {
      position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10_000,
          maximumAge: 0,
        });
      });
    } catch (err) {
      const ge = err as GeolocationPositionError;
      if (ge.code === ge.PERMISSION_DENIED)
        setError('Location access denied. Allow it in your browser settings.');
      else if (ge.code === ge.TIMEOUT)
        setError('Location request timed out. Try again.');
      else
        setError('Could not determine your location.');
      setDetecting(false);
      return;
    }

    const lat = position.coords.latitude;
    const lon = position.coords.longitude;

    const existing = locations.find((loc) => {
      const dLat = loc.latitude - lat;
      const dLon = loc.longitude - lon;
      return Math.sqrt(dLat * dLat + dLon * dLon) < 0.02;
    });

    if (existing) {
      select(existing.id);
      setDetecting(false);
      return;
    }

    try {
      await create({ latitude: lat, longitude: lon });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add location');
    } finally {
      setDetecting(false);
    }
  }

  return (
    <div className="grid gap-2">
      <button
        type="button"
        onClick={handleLocate}
        disabled={detecting}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] px-3 py-2.5 text-sm font-medium text-white/85 backdrop-blur-xl hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {detecting ? <SpinnerIcon /> : <LocateIcon />}
        <span>{detecting ? 'Detecting…' : 'Use My Location'}</span>
      </button>
      {error && (
        <p className="rounded-md border border-red-300/30 bg-red-500/15 px-2.5 py-1.5 text-xs text-red-100">
          {error}
        </p>
      )}
    </div>
  );
}
