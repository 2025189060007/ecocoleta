export function getApiBaseUrl(): string {
  const raw = process.env.EXPO_PUBLIC_API_URL ?? '';
  return raw.trim().replace(/\/+$/, '');
}

export function isApiConfigured(): boolean {
  return getApiBaseUrl().length > 0;
}
