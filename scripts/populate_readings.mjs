import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';

const API_BASE = 'https://api-open.data.gov.sg/v2/real-time/api';

function nearestRegion(regions, lat, lon) {
  if (!Array.isArray(regions) || regions.length === 0) return null;
  let best = null;
  for (const r of regions) {
    const loc = r.label_location ?? r.labelLocation ?? r.labelLocation ?? r.label_location;
    const lat0 = Number(loc?.latitude);
    const lon0 = Number(loc?.longitude);
    if (Number.isNaN(lat0) || Number.isNaN(lon0)) continue;
    const d = (lat0 - lat) ** 2 + (lon0 - lon) ** 2;
    if (!best || d < best.d) best = { name: r.name, d };
  }
  return best?.name ?? null;
}

function nearestStationValue(stations, readingsMap, lat, lon) {
  if (!Array.isArray(stations) || stations.length === 0) return null;
  let best = null;
  for (const s of stations) {
    const loc = s.location ?? s.label_location ?? s.location;
    const lat0 = Number(loc?.latitude);
    const lon0 = Number(loc?.longitude);
    if (Number.isNaN(lat0) || Number.isNaN(lon0)) continue;
    const id = s.id ?? s.device_id ?? s.station_id;
    const val = readingsMap.get(String(id));
    if (val === undefined) continue;
    const d = (lat0 - lat) ** 2 + (lon0 - lon) ** 2;
    if (!best || d < best.d) best = { id, val, d };
  }
  return best ? best.val : null;
}

async function fetchJson(path) {
  const res = await fetch(path, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${path}`);
  return await res.json();
}

async function run() {
  const dbPath = join(process.cwd(), 'backend', 'weather.db');
  const db = new DatabaseSync(dbPath);
  const rows = db.prepare('SELECT id, latitude, longitude FROM locations').all();
  if (!rows || rows.length === 0) {
    console.log('No locations');
    return;
  }

  // Fetch psi + pm25
  const [psiPayload, pm25Payload] = await Promise.all([
    fetchJson(`${API_BASE}/psi`),
    fetchJson(`${API_BASE}/pm25`),
  ]).catch((e) => {
    console.error('AQ fetch error', e);
    return [null, null];
  });

  const regions =
    psiPayload?.data?.region_metadata ??
    psiPayload?.region_metadata ??
    psiPayload?.data?.regionMetadata ??
    [];
  const psiValues =
    psiPayload?.data?.items?.[0]?.readings?.psi_twenty_four_hourly ??
    psiPayload?.items?.[0]?.readings?.psi_twenty_four_hourly ??
    null;
  const pm25Values =
    pm25Payload?.data?.items?.[0]?.readings?.pm25_one_hourly ??
    pm25Payload?.items?.[0]?.readings?.pm25_one_hourly ??
    null;

  // Fetch station-based endpoints once each
  const endpoints = [
    'air-temperature',
    'relative-humidity',
    'rainfall',
    'wind-speed',
    'wind-direction',
    'uv',
  ];
  const endpointPayloads = {};
  for (const ep of endpoints) {
    try {
      endpointPayloads[ep] = await fetchJson(`${API_BASE}/${ep}`);
    } catch (e) {
      console.warn('Failed to fetch', ep, e.message || e);
      endpointPayloads[ep] = null;
    }
  }

  for (const loc of rows) {
    const lat = Number(loc.latitude);
    const lon = Number(loc.longitude);

    // air quality
    const region = nearestRegion(regions, lat, lon);
    const psi = psiValues ? Number(psiValues[region]) : null;
    const pm25 = pm25Values ? Number(pm25Values[region]) : null;

    // station-based
    const tempPayload = endpointPayloads['air-temperature'];
    const humPayload = endpointPayloads['relative-humidity'];
    const rainPayload = endpointPayloads['rainfall'];
    const windSpeedPayload = endpointPayloads['wind-speed'];
    const windDirPayload = endpointPayloads['wind-direction'];
    const uvPayload = endpointPayloads['uv'];

    const tempVal = (() => {
      const stations = tempPayload?.data?.stations ?? tempPayload?.metadata?.stations ?? [];
      const readings =
        tempPayload?.data?.readings?.[0]?.data ?? tempPayload?.items?.[0]?.readings ?? [];
      const map = new Map();
      for (const r of readings)
        map.set(String(r.stationId ?? r.station_id), Number(r.value ?? r.reading ?? NaN));
      return nearestStationValue(stations, map, lat, lon);
    })();

    const humVal = (() => {
      const stations = humPayload?.data?.stations ?? humPayload?.metadata?.stations ?? [];
      const readings =
        humPayload?.data?.readings?.[0]?.data ?? humPayload?.items?.[0]?.readings ?? [];
      const map = new Map();
      for (const r of readings)
        map.set(String(r.stationId ?? r.station_id), Number(r.value ?? r.reading ?? NaN));
      return nearestStationValue(stations, map, lat, lon);
    })();

    const rainVal = (() => {
      const stations = rainPayload?.data?.stations ?? rainPayload?.metadata?.stations ?? [];
      const readings =
        rainPayload?.data?.readings?.[0]?.data ?? rainPayload?.items?.[0]?.readings ?? [];
      const map = new Map();
      for (const r of readings)
        map.set(String(r.stationId ?? r.station_id), Number(r.value ?? r.reading ?? NaN));
      return nearestStationValue(stations, map, lat, lon);
    })();

    const windSpeedVal = (() => {
      const stations =
        windSpeedPayload?.data?.stations ?? windSpeedPayload?.metadata?.stations ?? [];
      const readings =
        windSpeedPayload?.data?.readings?.[0]?.data ?? windSpeedPayload?.items?.[0]?.readings ?? [];
      const map = new Map();
      for (const r of readings)
        map.set(String(r.stationId ?? r.station_id), Number(r.value ?? r.reading ?? NaN));
      return nearestStationValue(stations, map, lat, lon);
    })();

    const windDirVal = (() => {
      const stations = windDirPayload?.data?.stations ?? windDirPayload?.metadata?.stations ?? [];
      const readings =
        windDirPayload?.data?.readings?.[0]?.data ?? windDirPayload?.items?.[0]?.readings ?? [];
      const map = new Map();
      for (const r of readings)
        map.set(String(r.stationId ?? r.station_id), Number(r.value ?? r.reading ?? NaN));
      return nearestStationValue(stations, map, lat, lon);
    })();

    const uvVal = (() => {
      const record = uvPayload?.data?.records?.[0] ?? uvPayload?.items?.[0] ?? null;
      const latest = record?.index?.[0];
      return latest ? Number(latest.value ?? latest.val ?? NaN) : null;
    })();

    // Update DB
    db.prepare(
      `UPDATE locations SET psi_twenty_four_hourly = ?, pm25_one_hourly = ?, air_quality_region = ?, rainfall_mm = ?, wind_speed_knots = ?, wind_direction_degrees = ?, temperature_c = ?, humidity_percent = ?, uv_index = ? WHERE id = ?`,
    ).run(
      Number.isFinite(psi) ? psi : null,
      Number.isFinite(pm25) ? pm25 : null,
      region ?? null,
      Number.isFinite(rainVal) ? rainVal : null,
      Number.isFinite(windSpeedVal) ? windSpeedVal : null,
      Number.isFinite(windDirVal) ? windDirVal : null,
      Number.isFinite(tempVal) ? tempVal : null,
      Number.isFinite(humVal) ? humVal : null,
      Number.isFinite(uvVal) ? uvVal : null,
      loc.id,
    );

    console.log('Updated', loc.id, {
      psi,
      pm25,
      region,
      rainVal,
      windSpeedVal,
      windDirVal,
      tempVal,
      humVal,
      uvVal,
    });
  }

  console.log('Done');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
