import { MapPin } from 'lucide-react';
import { distanceMeters, distanceTone, formatDistance } from '@/lib/geo';
import { cn } from '@/lib/utils';

interface GpsDistanceProps {
  addressLat?: number | null;
  addressLng?: number | null;
  agentLat?: number | null;
  agentLng?: number | null;
  /** 'approximate' when Google could only place the area, not the address */
  pinPrecision?: 'exact' | 'approximate' | null;
  /** compact: one line for the review header; panel: the full explanation */
  variant?: 'compact' | 'panel';
}

/**
 * Facts only: the distance and how address pins behave. No verdict on the agent
 * and no advice on the client's decision. Client-facing: changes need ops sign-off.
 */
const COPY = {
  match: {
    title: (distance: string) => `Agent GPS ${distance} from the address pin`,
    detail: 'Within 1.5 km: confirms the agent was in the area.',
  },
  check: {
    title: (distance: string) => `Agent GPS ${distance} from the address pin`,
    detail:
      'Address pins are placed from the written address and often sit away from the actual house, especially in rural areas.',
  },
  far: {
    title: (distance: string) => `Agent GPS ${distance} from the address pin`,
    detail: 'More than 15 km. Pins can be far off when an address is hard to map. The photos and landmark show the property visited.',
  },
} as const;

/** Added when Google could only place the area */
const APPROXIMATE_NOTE = 'Google could only locate the general area of this address.';

const TONE_CLASSES = {
  match: 'bg-green-50 border-green-200 text-green-800',
  check: 'bg-gray-50 border-gray-200 text-gray-700',
  far: 'bg-red-50 border-red-200 text-red-800',
} as const;

const hasCoord = (v?: number | null): v is number => typeof v === 'number' && Number.isFinite(v) && v !== 0;

/** How far the agent's GPS fix was from the address pin. Pure maths, no API calls. */
export function GpsDistance({
  addressLat,
  addressLng,
  agentLat,
  agentLng,
  pinPrecision,
  variant = 'panel',
}: GpsDistanceProps) {
  if (!hasCoord(addressLat) || !hasCoord(addressLng) || !hasCoord(agentLat) || !hasCoord(agentLng)) return null;

  const meters = distanceMeters(addressLat, addressLng, agentLat, agentLng);
  const tone = distanceTone(meters);
  const copy = COPY[tone];
  const showApproximateNote = pinPrecision === 'approximate' && tone !== 'match';

  if (variant === 'compact') {
    return (
      <p className={cn('mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium', TONE_CLASSES[tone])}>
        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
        Agent GPS {formatDistance(meters)} from the address
      </p>
    );
  }

  return (
    <div className={cn('rounded-lg border p-3', TONE_CLASSES[tone])}>
      <div className="text-xs font-medium uppercase tracking-wider opacity-80">Agent GPS vs address pin</div>
      <div className="mt-0.5 text-sm font-semibold">{copy.title(formatDistance(meters))}</div>
      <p className="mt-1 text-xs opacity-90">
        {copy.detail}
        {showApproximateNote && ` ${APPROXIMATE_NOTE}`}
      </p>
    </div>
  );
}
