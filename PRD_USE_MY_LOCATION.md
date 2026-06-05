# PRD: "Use My Location" Button

## Summary

Add a one-click "Use My Location" button in the sidebar that detects the user's
position via the browser geolocation API and automatically adds that location
as a tracked Singapore weather location.

## Motivation

Currently, users must manually enter latitude and longitude coordinates — a
friction-filled experience for a weather app where "I'm here, show me my
weather" is the primary use case. Browser geolocation works on localhost
without HTTPS, so there are no deployment blockers.

## Non-goals

- Reverse geocoding (converting coords to a human-readable address)
- A preview/confirmation step that resolves the forecast area name before adding
- Persisting geolocation preference across sessions
- Auto-refreshing location as the user moves (one-shot, not watchPosition)
- Multi-location "detect all nearby areas"

## UX Flow

```
[Use My Location] button is always visible in sidebar, above "Add Location"

State: idle
  → Button shows target/compass icon + "Use My Location"

State: detecting (clicked, awaiting browser permission/position)
  → Button shows spinner + "Detecting..."
  → Browser permission prompt appears
  → Browser resolves position (up to 10s timeout)

State: detected → POST /api/locations { latitude, longitude }
  → Sidebar reloads location list
  → New location appears with its weather
  → Sidebar selects the new location
  → Button returns to idle state

State: duplicate
  → If position is within ~2 km of an existing location,
    skip POST and just select that location (no error shown)

State: outside Singapore
  → Show inline error: "You appear to be outside Singapore"

State: permission denied
  → Show inline error: "Location access was denied. Allow location access
    in your browser settings."

State: timeout / unavailable
  → Show inline error: "Could not determine your location. Try entering
    coordinates manually or check your device settings."
```

## Implementation Plan

### Frontend (`frontend/src/components/`)

**New component: `LocateButton.tsx`**

- Uses `navigator.geolocation.getCurrentPosition()` with options:
  ```ts
  { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
  ```
- Calls `useStore().create({ latitude, longitude })` on success
- Owns its own local `detecting` and `error` state
- On error states, shows an inline message that auto-dismisses or can be dismissed

**Deduplication Logic**

- Before calling `create()`, check existing `locations` from the store
- If any existing location is within ~0.02 degrees (~2 km) of the detected
  position, call `useStore().select(id)` instead of `create()`
- This avoids unnecessary backend 409s and provides a smooth experience for
  repeat clicks

**`Sidebar.tsx` changes**

- Insert `<LocateButton />` above `<AddLocationForm />`
- No other sidebar changes needed

### Backend

No API changes required. The existing `POST /api/locations` already handles:
- Valid coordinates → 201 + weather
- Outside Singapore → 422
- Duplicate → 409

### Error Matrix

| Scenario | User sees | Implementation |
|----------|-----------|----------------|
| Permission denied | Inline error in sidebar | `PositionError.PERMISSION_DENIED` |
| Timeout (10s) | Inline error in sidebar | `PositionError.TIMEOUT` |
| Position unavailable | Inline error in sidebar | `PositionError.POSITION_UNAVAILABLE` |
| Low accuracy (>500m) | Still use the position | Accept with warning? (TBD) |
| Outside Singapore | Inline error in sidebar | Backend 422 → frontend catches |
| Duplicate location | Selects existing location | Client-side proximity check, or catch 409 |
| Network/API error | Inline error in sidebar | Standard fetch error handling |
| Browser doesn't support geolocation | Inline error in sidebar | `'geolocation' in navigator` check |

### Testing

**Backend tests** (`backend/src/routes/locations.test.ts`):

| Test | Endpoint | Expected |
|------|----------|----------|
| Create with valid Singapore coords | `POST /api/locations` | 201 + weather populated |
| Create outside Singapore bounds | `POST /api/locations` | 422 |
| Create duplicate coords | `POST /api/locations` | 409 |

**Frontend tests** (new file `frontend/src/components/LocateButton.test.tsx`):

| Test | Scenario | Expected |
|------|----------|----------|
| Permission denied | `getCurrentPosition` rejects with `PERMISSION_DENIED` | Error message rendered |
| Timeout | `getCurrentPosition` rejects with `TIMEOUT` | Error message rendered |
| Geolocation unavailable | `navigator.geolocation` is undefined | No-op or error message |
| Successful detection + add | Position resolves, POST succeeds | `create()` called, sidebar updates |
| Duplicate detection | Position near existing location | `select()` called instead of `create()` |

## Files Changed

| File | Change |
|------|--------|
| `frontend/src/components/LocateButton.tsx` | **New** — geolocation button with all states |
| `frontend/src/components/Sidebar.tsx` | Add `<LocateButton />` above `AddLocationForm` |
| `frontend/src/api.ts` | No changes needed |
| `frontend/src/state/store.tsx` | No changes needed |
| `frontend/src/types.ts` | No changes needed |
| `backend/src/routes/locations.ts` | No changes needed |
| `backend/src/routes/locations.test.ts` | Add 422 and 409 test cases |
| `frontend/src/components/LocateButton.test.tsx` | **New** — component tests |
