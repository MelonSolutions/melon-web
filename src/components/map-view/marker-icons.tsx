import { renderToStaticMarkup } from 'react-dom/server';
import {
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck,
  GraduationCap,
  HeartPulse,
  Layers,
  type LucideIcon,
  Map as MapIcon,
  MapPin,
  Moon,
  Mountain,
  Satellite,
  Search,
  Sun,
  UserCheck,
  Wheat,
  XCircle,
  Zap,
} from 'lucide-react';

/** KYC pins: the icon says what state the verification is in */
const KYC_STATUS_ICONS: Record<string, LucideIcon> = {
  PENDING: Clock,
  ASSIGNED: UserCheck,
  IN_REVIEW: Search,
  VERIFICATION_SUBMITTED: FileCheck,
  VERIFIED: CheckCircle2,
  REJECTED: XCircle,
  NOT_APPROVED: XCircle,
};

/** Project pins: the icon says which sector the project is in */
const SECTOR_ICONS: Record<string, LucideIcon> = {
  Health: HeartPulse,
  Education: GraduationCap,
  Agriculture: Wheat,
  Energy: Zap,
  Finance: Banknote,
  Infrastructure: Building2,
};

/** Map style picker */
export const TILE_LAYER_ICONS: Record<string, LucideIcon> = {
  streets: MapIcon,
  satellite: Satellite,
  dark: Moon,
  light: Sun,
  topo: Mountain,
};
export const DefaultLayerIcon = Layers;

export const markerIconFor = (opts: { isKYC: boolean; kycStatus?: string; sector?: string }): LucideIcon =>
  (opts.isKYC ? KYC_STATUS_ICONS[opts.kycStatus ?? ''] : SECTOR_ICONS[opts.sector ?? '']) ?? MapPin;

/** SVG markup for use inside Leaflet DivIcon HTML strings */
export const iconSvg = (Icon: LucideIcon, size: number, color = 'white', strokeWidth = 2.5) =>
  renderToStaticMarkup(<Icon width={size} height={size} color={color} strokeWidth={strokeWidth} aria-hidden="true" />);

/** Escape user-entered text before it goes into DivIcon HTML */
export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
