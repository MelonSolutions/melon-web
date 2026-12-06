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

const COPY = {
  match: { title: 'Matches the address', detail: 'The agent submitted from where the address is pinned.' },
  check: {
    title: 'A short distance away',
    detail: 'Often a loose address pin in a large estate or street. Check the photos match the address.',
  },
  far: {
    title: 'Far from the address',
    detail:
      'Either the address pin is wrong or the agent submitted from somewhere else. Check the photos, the verified address and the pin before approving.',
  },
  approximate: {
    title: 'Address pin is approximate',
    detail:
      "Google couldn't find this exact address, so the pin only marks the general area. The distance doesn't show whether the agent was at the house. Check the photos, the house number and the landmark instead.",
  },
  approximateFar: {
    title: 'Very far, even for an approximate pin',
    detail:
      "Google couldn't find this exact address, but the agent was still more than 10 km from the area it found. Check the photos, the house number and the landmark before approving.",
  },
} as const;

/** An approximate pin is the centre of an estate, street or district; beyond this the gap is too big to be the pin's fault */
const APPROXIMATE_FAR_M = 10_000;

const TONE_CLASSES = {
  match: 'bg-green-50 border-green-200 text-green-800',
  check: 'bg-amber-50 border-amber-200 text-amber-800',
  far: 'bg-red-50 border-red-200 text-red-800',
  approximate: 'bg-gray-50 border-gray-200 text-gray-700',
  approximateFar: 'bg-amber-50 border-amber-200 text-amber-800',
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
  const tone =
    pinPrecision === 'approximate'
      ? meters < APPROXIMATE_FAR_M
        ? 'approximate'
        : 'approximateFar'
      : distanceTone(meters);
  const copy = COPY[tone];

  if (variant === 'compact') {
    return (
      <p className={cn('mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium', TONE_CLASSES[tone])}>
        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
        Agent GPS {formatDistance(meters)} from the address · {copy.title.toLowerCase()}
      </p>
    );
  }

  return (
    <div className={cn('rounded-lg border p-3', TONE_CLASSES[tone])}>
      <div className="text-xs font-medium uppercase tracking-wider opacity-80">Agent GPS vs address pin</div>
      <div className="mt-0.5 text-sm font-semibold">
        {formatDistance(meters)} · {copy.title}
      </div>
      <p className="mt-1 text-xs opacity-90">{copy.detail}</p>
    </div>
  );
}
