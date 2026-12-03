import { Alert, Linking, Platform } from 'react-native';
import * as Location from 'expo-location';
import type { StoreBranch } from '../context/AuthContext';

export interface GeocodedAddressFields {
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  formatted: string;
}

export interface SearchPlaceResult {
  latitude: number;
  longitude: number;
  label: string;
  address?: GeocodedAddressFields;
}

export const DEFAULT_MAP_CENTER = {
  latitude: 9.0056,
  longitude: 76.7831,
};

export function getBranchCoordinates(
  branch?: Pick<StoreBranch, 'latitude' | 'longitude'> | null
): { latitude: number; longitude: number } | null {
  if (
    !branch ||
    typeof branch.latitude !== 'number' ||
    !Number.isFinite(branch.latitude) ||
    typeof branch.longitude !== 'number' ||
    !Number.isFinite(branch.longitude)
  ) {
    return null;
  }
  return { latitude: branch.latitude, longitude: branch.longitude };
}

export function hasBranchCoordinates<
  T extends Pick<StoreBranch, 'latitude' | 'longitude'>,
>(branch?: T | null): branch is T & { latitude: number; longitude: number } {
  return getBranchCoordinates(branch) !== null;
}

export function formatBranchAddress(branch?: StoreBranch | null): string {
  if (!branch) return '';
  const statePin = [branch.state?.trim(), branch.postalCode?.trim()]
    .filter(Boolean)
    .join(' ');
  const parts = [
    branch.addressLine1?.trim(),
    branch.addressLine2?.trim(),
    branch.city?.trim(),
    statePin,
  ].filter(Boolean);
  return parts.join(', ');
}

export function formatCoordsLabel(latitude: number, longitude: number): string {
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}

export async function openCoordinatesInMaps(
  latitude: number,
  longitude: number,
  label?: string
): Promise<void> {
  const safeLabel = encodeURIComponent(label?.trim() || 'Store Branch');
  const coordPair = `${latitude},${longitude}`;
  const url = Platform.select({
    ios: `http://maps.apple.com/?ll=${coordPair}&q=${safeLabel}`,
    android: `geo:${coordPair}?q=${coordPair}(${safeLabel})`,
    default: `https://www.google.com/maps/search/?api=1&query=${coordPair}`,
  });

  try {
    if (url && (await Linking.canOpenURL(url))) {
      await Linking.openURL(url);
      return;
    }
    await Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${coordPair}`
    );
  } catch {
    Alert.alert('Unable to open Maps', 'Please try again on a device with a Maps app.');
  }
}

function buildAddressFromExpo(
  item: Location.LocationGeocodedAddress
): GeocodedAddressFields {
  const streetLine = [item.streetNumber, item.street]
    .filter(Boolean)
    .join(' ')
    .trim();
  const addressLine1 =
    streetLine ||
    item.name?.trim() ||
    item.district?.trim() ||
    '';
  const addressLine2 =
    item.district?.trim() && item.district.trim() !== addressLine1
      ? item.district.trim()
      : item.subregion?.trim() && item.subregion.trim() !== item.city?.trim()
        ? item.subregion.trim()
        : '';
  const city = item.city?.trim() || item.subregion?.trim() || '';
  const state = item.region?.trim() || '';
  const postalCode = item.postalCode?.trim() || '';
  const formatted =
    item.formattedAddress?.trim() ||
    [addressLine1, addressLine2, city, [state, postalCode].filter(Boolean).join(' ')]
      .filter(Boolean)
      .join(', ');

  return {
    addressLine1,
    addressLine2,
    city,
    state,
    postalCode,
    formatted,
  };
}

function buildAddressFromNominatim(
  rawAddress: Record<string, unknown> | undefined,
  displayName?: unknown
): GeocodedAddressFields {
  const addr = rawAddress ?? {};
  const str = (key: string) =>
    typeof addr[key] === 'string' ? (addr[key] as string).trim() : '';

  const houseRoad = [str('house_number'), str('road')].filter(Boolean).join(' ');
  const line1 =
    houseRoad ||
    str('amenity') ||
    str('shop') ||
    str('building') ||
    str('neighbourhood') ||
    str('suburb') ||
    '';
  const line2 = [
    str('suburb') !== line1 ? str('suburb') : '',
    str('neighbourhood') !== line1 ? str('neighbourhood') : '',
  ]
    .filter(Boolean)
    .join(', ');
  const city =
    str('city') ||
    str('town') ||
    str('village') ||
    str('municipality') ||
    str('county');
  const state = str('state') || str('state_district');
  const postalCode = str('postcode');
  const formatted =
    typeof displayName === 'string' && displayName.trim()
      ? displayName.trim()
      : [line1, line2, city, [state, postalCode].filter(Boolean).join(' ')]
          .filter(Boolean)
          .join(', ');

  return {
    addressLine1: line1,
    addressLine2: line2,
    city,
    state,
    postalCode,
    formatted,
  };
}

export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number
): Promise<GeocodedAddressFields | null> {
  if (Platform.OS !== 'web') {
    try {
      const perm = await Location.getForegroundPermissionsAsync();
      if (perm.status === 'granted') {
        const res = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (res.length > 0) {
          return buildAddressFromExpo(res[0]);
        }
      }
    } catch {
      // Fall back to OpenStreetMap Nominatim below
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(
        String(latitude)
      )}&lon=${encodeURIComponent(String(longitude))}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'OneStoreERP/1.0',
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (!response.ok) return null;
    const json = (await response.json()) as {
      display_name?: string;
      address?: Record<string, unknown>;
    };
    return buildAddressFromNominatim(json.address, json.display_name);
  } catch {
    return null;
  }
}

export async function searchPlaceByAddress(
  query: string
): Promise<SearchPlaceResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(
        trimmed
      )}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'OneStoreERP/1.0',
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (response.ok) {
      const data = (await response.json()) as {
        lat?: string;
        lon?: string;
        display_name?: string;
        address?: Record<string, unknown>;
      }[];
      const parsed: SearchPlaceResult[] = data
        .map((item): SearchPlaceResult | null => {
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
          return {
            latitude: lat,
            longitude: lon,
            label: item.display_name?.trim() || `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
            address: buildAddressFromNominatim(item.address, item.display_name),
          };
        })
        .filter((x): x is SearchPlaceResult => x !== null);
      if (parsed.length > 0) return parsed;
    }
  } catch {
    // Fall back to device geocoder below
  }

  if (Platform.OS !== 'web') {
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status === 'granted') {
        const geo = await Location.geocodeAsync(trimmed);
        if (geo.length > 0) {
          return geo.map((g) => ({
            latitude: g.latitude,
            longitude: g.longitude,
            label: trimmed,
          }));
        }
      }
    } catch {
      // Ignore native geocoder failure
    }
  }

  return [];
}
