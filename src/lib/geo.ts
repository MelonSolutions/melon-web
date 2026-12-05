/** Great-circle distance in metres */
export function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const formatDistance = (m: number) =>
  m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;

export type DistanceTone = 'match' | 'check' | 'far';

/**
 * Bands set from live submissions (Dec 2026, n=623): 44% under 300 m,
 * 23% 300 m–2 km, 33% over 2 km. A far reading can mean a wrong address pin
 * as easily as an agent in the wrong place, so the wording stays neutral.
 */
export function distanceTone(m: number): DistanceTone {
  if (m < 300) return 'match';
  if (m < 2000) return 'check';
  return 'far';
}
