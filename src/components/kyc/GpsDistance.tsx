import { MapPin } from 'lucide-react';
import { distanceMeters, distanceTone, formatDistance } from '@/lib/geo';
import { cn } from '@/lib/utils';

interface GpsDistanceProps {
  addressLat?: number | null;
  addressLng?: number | null;
  agentLat?: number | null;
  agentLng?: number | null;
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
} as const;

const TONE_CLASSES = {
  match: 'bg-green-50 border-green-200 text-green-800',
  check: 'bg-amber-50 border-amber-200 text-amber-800',
  far: 'bg-red-50 border-red-200 text-red-800',
} as const;

const hasCoord = (v?: number | null): v is number => typeof v === 'number' && Number.isFinite(v) && v !== 0;

/** How far the agent's GPS fix was from the address pin. Pure maths, no API calls. */
export function GpsDistance({ addressLat, addressLng, agentLat, agentLng, variant = 'panel' }: GpsDistanceProps) {
  if (!hasCoord(addressLat) || !hasCoord(addressLng) || !hasCoord(agentLat) || !hasCoord(agentLng)) return null;

  const meters = distanceMeters(addressLat, addressLng, agentLat, agentLng);
  const tone = distanceTone(meters);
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
