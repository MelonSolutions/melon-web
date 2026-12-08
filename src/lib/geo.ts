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
 * Bands agreed with ops (8 Dec 2026): within 1.5 km shows the agent was in the
 * area; 15 km is where a reviewer should start to doubt it. Below that, a gap is
 * normal: the submitted address and the place visited often don't line up,
 * especially in remote areas. Even past 15 km the wording stays neutral and
 * approval is left to the reviewer.
 */
export const NEAR_M = 1_500;
export const FAR_M = 15_000;

export function distanceTone(m: number): DistanceTone {
  if (m < NEAR_M) return 'match';
  if (m < FAR_M) return 'check';
  return 'far';
}
