# Implementation Plan: "Use My Location"

Based on `PRD_USE_MY_LOCATION.md`. No backend API changes required.

---

## Phase 1: Backend Tests (filling gaps)

### Step 1.1 — Add 422 and 409 test cases

**File:** `backend/src/routes/locations.test.ts`

Two new tests inside the existing `describe('locations API')` block:

**Test: "rejects coordinates outside Singapore"**
- `POST /api/locations` with `{ latitude: 40.7128, longitude: -74.006 }`
- Expect `422` status
- Expect body `{ detail: 'Coordinates must be within Singapore (lat 1.1-1.5, lon 103.6-104.1)' }`

**Test: "rejects duplicate coordinates"**
- Create a location first: `POST /api/locations { latitude: 1.36, longitude: 103.86 }` → 201
- Then `POST /api/locations` again with same coords → 409
- Expect body `{ detail: 'Location already exists' }`

**Expected test file after change:** 3 tests total (was 1)

---

## Phase 2: LocateButton Component

### Step 2.1 — Create `frontend/src/components/LocateButton.tsx`

**New file.** Component with the following shape:

#### State Machine

```
idle → detecting → idle (success)
idle → detecting → error (any failure)
error → detecting → ...  (retry by clicking again)
```

States tracked via local `useState` (not in `StoreProvider`):
- `detecting: boolean` — spinner shown
- `error: string | null` — inline error message (null = no error)

#### Button Rendering (idle state)

```tsx
<button onClick={handleLocate} disabled={detecting}>
  {detecting ? <Spinner /> : <CompassIcon />}
  {detecting ? 'Detecting...' : 'Use My Location'}
</button>
```

Style: match the existing "Add Location" button (`border-white/15`, `bg-white/[0.07]`, rounded-2xl, etc.)

#### Error Rendering

Below the button, when `error` is set:
```tsx
<p className="...text-xs text-red-100/80...">{error}</p>
```
- Error auto-clears when user clicks again (new attempt)
- Error stays until dismissed by a new attempt or manual dismiss button

#### Core Logic (`handleLocate`)

```ts
async function handleLocate() {
  setError(null);
  setDetecting(true);

  // 1. Check browser support
  if (!('geolocation' in navigator)) {
    setError('Your browser does not support geolocation');
    setDetecting(false);
    return;
  }

  // 2. Get position
  let position: GeolocationPosition;
  try {
    position = await new Promise((resolve, reject) => {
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

  // 3. Client-side duplicate check (~2 km tolerance: ~0.02 degrees)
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

  // 4. Create the location via existing store
  try {
    await create({ latitude: lat, longitude: lon });
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to add location');
  } finally {
    setDetecting(false);
  }
}
```

#### Imports needed

```ts
import { useState } from 'react';
import { useStore } from '../state/store';
```

#### Icon

Need a crosshair/target icon. Check if `icons.tsx` already has one, or create a minimal inline SVG.

---

### Step 2.2 — Add icon to `frontend/src/components/icons.tsx`

If no compass/target icon exists:

```tsx
export function LocateIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="3" />
      <line x1="12" y1="2" x2="12" y2="6" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="2" y1="12" x2="6" y2="12" />
      <line x1="18" y1="12" x2="22" y2="12" />
    </svg>
  );
}
```

---

### Step 2.3 — Insert into `Sidebar.tsx`

Add `<LocateButton />` between the search input area and the `AddLocationForm`:

```diff
  <AddLocationForm />
+ <LocateButton />
```

Simple one-line insertion. The component is self-contained.

---

## Phase 3: Frontend Tests

### Step 3.1 — Create `frontend/src/components/LocateButton.test.tsx`

**New file.** Tests using Vitest + React Testing Library (or similar).

Check what test dependencies already exist in frontend:

```bash
# Check if vitest + testing-library are in frontend/package.json
```

If not installed, add:
```bash
npm install -D -w frontend vitest @testing-library/react @testing-library/jest-dom jsdom
```

Then create test file with these cases:

#### Test 1: Permission denied → error message

```ts
// Mock geolocation to call error callback with PERMISSION_DENIED
// Click button → assert error text appears
```

#### Test 2: Timeout → error message

```ts
// Mock geolocation with TIMEOUT error → assert error text
```

#### Test 3: Successful detection → create() called

```ts
// Mock position at 1.35, 103.85
// Assert store.create() called with correct coords
```

#### Test 4: Duplicate → select() called, not create()

```ts
// Existing locations has one at 1.36, 103.86 (~1.1 km away)
// Mock position at 1.35, 103.85
// Assert store.select() called, store.create() NOT called
```

---

## Phase 4: Validation

```bash
npm test                # All backend + frontend tests pass
npm run build           # TypeScript compiles cleanly
npm run dev             # Manual test on localhost
npm run doctor          # Health check passes
```

---

## Files Changed Summary

| File | Action |
|------|--------|
| `frontend/src/components/LocateButton.tsx` | **Create** |
| `frontend/src/components/icons.tsx` | **Edit** — add `LocateIcon` |
| `frontend/src/components/Sidebar.tsx` | **Edit** — add `<LocateButton />` |
| `backend/src/routes/locations.test.ts` | **Edit** — add 422 and 409 tests |
| `frontend/src/components/LocateButton.test.tsx` | **Create** |

## Test dependencies (check if already installed)

| Package | Purpose |
|---------|---------|
| `vitest` | Test runner |
| `@testing-library/react` | Component rendering |
| `@testing-library/jest-dom` | DOM matchers |
| `jsdom` | Browser-like environment |
