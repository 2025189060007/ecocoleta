export interface Coordinates {
  latitude: number;
  longitude: number;
}

export function parseCoordinate(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function getPointCoordinates(
  latitude: number | string | null | undefined,
  longitude: number | string | null | undefined
): Coordinates | null {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);

  if (lat === null || lng === null) {
    return null;
  }

  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }

  return { latitude: lat, longitude: lng };
}

export function calculateDistanceKm(from: Coordinates, to: Coordinates): number {
  const earthRadiusKm = 6371;
  const dLat = ((to.latitude - from.latitude) * Math.PI) / 180;
  const dLng = ((to.longitude - from.longitude) * Math.PI) / 180;

  const lat1 = (from.latitude * Math.PI) / 180;
  const lat2 = (to.latitude * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m`;
  }

  return `${distanceKm.toFixed(1).replace('.', ',')} km`;
}

export interface AddressGeocodeInput {
  logradouro?: string;
  numero?: string;
  bairro?: string;
  cidade: string;
  estado: string;
  cep?: string;
}

async function queryNominatim(query: string): Promise<Coordinates | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(
    query
  )}`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'Accept-Language': 'pt-BR',
    },
  });

  if (!response.ok) {
    return null;
  }

  const results = (await response.json()) as { lat?: string; lon?: string }[];
  if (!Array.isArray(results) || results.length === 0) {
    return null;
  }

  return getPointCoordinates(results[0].lat, results[0].lon);
}

export async function geocodeAddress(
  input: AddressGeocodeInput
): Promise<{ coords: Coordinates; approximate: boolean } | null> {
  const street = [input.logradouro?.trim(), input.numero?.trim()]
    .filter(Boolean)
    .join(', ');
  const cityState = [input.cidade.trim(), input.estado.trim()].filter(Boolean).join(', ');

  const fullQuery = [street, input.bairro?.trim(), cityState, input.cep?.trim(), 'Brasil']
    .filter(Boolean)
    .join(', ');

  if (fullQuery) {
    const exact = await queryNominatim(fullQuery);
    if (exact) {
      return { coords: exact, approximate: false };
    }
  }

  const streetWithoutNumber = [
    input.logradouro?.trim(),
    input.bairro?.trim(),
    cityState,
    'Brasil',
  ]
    .filter(Boolean)
    .join(', ');

  if (streetWithoutNumber && streetWithoutNumber !== fullQuery) {
    const streetMatch = await queryNominatim(streetWithoutNumber);
    if (streetMatch) {
      return { coords: streetMatch, approximate: true };
    }
  }

  const fallbackQuery = [input.bairro?.trim(), cityState, 'Brasil']
    .filter(Boolean)
    .join(', ');

  if (fallbackQuery) {
    const cityMatch = await queryNominatim(fallbackQuery);
    if (cityMatch) {
      return { coords: cityMatch, approximate: true };
    }
  }

  return null;
}
