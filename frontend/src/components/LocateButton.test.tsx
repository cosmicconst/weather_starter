import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LocateButton } from './LocateButton';
import { StoreProvider } from '../state/store';
import type { ReactNode } from 'react';

const mockCreateLocation = vi.fn();
const mockListLocations = vi.fn();
const mockRefreshLocation = vi.fn();
const mockDeleteLocation = vi.fn();

vi.mock('../api', () => ({
  listLocations: () => mockListLocations(),
  createLocation: (payload: { latitude: number; longitude: number }) =>
    mockCreateLocation(payload),
  refreshLocation: (id: number) => mockRefreshLocation(id),
  deleteLocation: (id: number) => mockDeleteLocation(id),
  logInteraction: vi.fn(),
}));

function createPosition(
  lat: number,
  lon: number,
): GeolocationPosition {
  return {
    coords: {
      latitude: lat,
      longitude: lon,
      altitude: null,
      accuracy: 10,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON: () => ({}),
    },
    timestamp: Date.now(),
    toJSON: () => ({}),
  };
}

const mockGeolocation = {
  getCurrentPosition: vi.fn(),
  watchPosition: vi.fn(),
  clearWatch: vi.fn(),
};

Object.defineProperty(globalThis.navigator, 'geolocation', {
  value: mockGeolocation,
  writable: true,
  configurable: true,
});

function renderWithStore(ui: ReactNode) {
  mockListLocations.mockResolvedValue({ locations: [] });
  return render(<StoreProvider>{ui}</StoreProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockGeolocation.getCurrentPosition.mockReset();
  mockListLocations.mockReset();
  mockCreateLocation.mockReset();
  mockListLocations.mockResolvedValue({ locations: [] });
});

describe('LocateButton', () => {
  it('shows error when permission is denied', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation(
      (_success: unknown, reject: (err: GeolocationPositionError) => void) => {
        reject({
          code: 1,
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
          message: 'User denied',
        } as GeolocationPositionError);
      },
    );

    renderWithStore(<LocateButton />);

    await userEvent.click(screen.getByText('Use My Location'));

    await waitFor(() => {
      expect(
        screen.getByText('Location access denied. Allow it in your browser settings.'),
      ).toBeInTheDocument();
    });
  });

  it('shows error on timeout', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation(
      (_success: unknown, reject: (err: GeolocationPositionError) => void) => {
        reject({
          code: 3,
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
          message: 'Timeout',
        } as GeolocationPositionError);
      },
    );

    renderWithStore(<LocateButton />);

    await userEvent.click(screen.getByText('Use My Location'));

    await waitFor(() => {
      expect(screen.getByText('Location request timed out. Try again.')).toBeInTheDocument();
    });
  });

  it('shows error when geolocation is unavailable', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation(
      (_success: unknown, reject: (err: GeolocationPositionError) => void) => {
        reject({
          code: 2,
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
          message: 'Unavailable',
        } as GeolocationPositionError);
      },
    );

    renderWithStore(<LocateButton />);

    await userEvent.click(screen.getByText('Use My Location'));

    await waitFor(() => {
      expect(screen.getByText('Could not determine your location.')).toBeInTheDocument();
    });
  });
});
