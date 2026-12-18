'use client';

import { useEffect } from 'react';
import { Circle, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Store } from 'lucide-react';
import { iconSvg } from '@/components/map-view/marker-icons';

export interface MapPoint {
  lat: number;
  lng: number;
  label: string;
  accuracyM?: number | null;
}

const pin = (color: string, glyph: string, size = 26) =>
  new L.DivIcon({
    html: `<div style="width:${size}px;height:${size}px;background:${color};border:2px solid white;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.3)">${glyph}</div>`,
    className: 'visit-map-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

const SHOP_ICON = pin('#0f766e', iconSvg(Store, 14));
const AGENT_ICON = pin('#8b5cf6', iconSvg(MapPin, 13), 22);

function Fit({ points }: { points: MapPoint[] }) {
  const map = useMap();
  // Refit only when the positions change, not on every render
  const where = points.map((p) => `${p.lat},${p.lng}`).join('|');
  useEffect(() => {
    const pts = where.split('|').map((x) => x.split(',').map(Number) as [number, number]);
    if (pts.length === 1) map.setView(pts[0], 16);
    else if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 17 });
  }, [map, where]);
  return null;
}

/**
 * The shop pin next to where agents reported from, in Kajari (not Google Maps).
 * A dashed line joins each report to the shop so the distance is easy to read.
 */
export default function VisitMap({ shop, reports = [], height = 224 }: { shop: MapPoint | null; reports?: MapPoint[]; height?: number }) {
  const points = [...(shop ? [shop] : []), ...reports];
  if (!points.length) {
    return (
      <div style={{ height }} className="flex items-center justify-center rounded-lg border border-dashed border-gray-300 text-sm text-gray-500">
        No shop pin or report position yet.
      </div>
    );
  }
  return (
    <div style={{ height }} className="relative z-0 w-full overflow-hidden rounded-lg border border-gray-200">
      <MapContainer center={[points[0].lat, points[0].lng]} zoom={15} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Fit points={points} />
        {shop && (
          <Marker position={[shop.lat, shop.lng]} icon={SHOP_ICON}>
            <Tooltip direction="top" offset={[0, -12]}>{shop.label}</Tooltip>
          </Marker>
        )}
        {reports.map((r, i) => (
          <Marker key={i} position={[r.lat, r.lng]} icon={AGENT_ICON}>
            <Tooltip direction="top" offset={[0, -10]}>{r.label}</Tooltip>
          </Marker>
        ))}
        {reports.map((r, i) =>
          r.accuracyM ? (
            <Circle key={`acc-${i}`} center={[r.lat, r.lng]} radius={r.accuracyM} pathOptions={{ color: '#8b5cf6', weight: 1, fillOpacity: 0.08 }} />
          ) : null,
        )}
        {shop &&
          reports.map((r, i) => (
            <Polyline
              key={`line-${i}`}
              positions={[
                [shop.lat, shop.lng],
                [r.lat, r.lng],
              ]}
              pathOptions={{ color: '#6b7280', weight: 1.5, dashArray: '4 4' }}
            />
          ))}
      </MapContainer>
      <div className="pointer-events-none absolute bottom-2 left-2 z-[500] flex gap-3 rounded bg-white/90 px-2 py-1 text-[11px] text-gray-700 shadow-sm">
        <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-full bg-[#0f766e]" /> Shop pin</span>
        {reports.length > 0 && (
          <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-full bg-[#8b5cf6]" /> Agent reported from</span>
        )}
      </div>
    </div>
  );
}
