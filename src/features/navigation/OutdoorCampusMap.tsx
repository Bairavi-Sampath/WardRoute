import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPinned } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';

/**
 * Outdoor context only.
 *
 * OpenStreetMap has no indoor hospital floor data, so WardRoute keeps the
 * original scalable SVG floor plans for indoor wayfinding. This small Leaflet
 * map exists purely to show the demo campus in its outdoor surroundings.
 */
const DEMO_CAMPUS: [number, number] = [51.5055, -0.0754];

const campusIcon = L.divIcon({
  className: '',
  html: `
    <div style="
      width: 30px; height: 30px; border-radius: 9999px;
      background: rgb(var(--primary)); border: 3px solid rgb(var(--surface));
      box-shadow: 0 6px 16px rgb(var(--brand-panel) / .28);
      display: flex; align-items: center; justify-content: center;
      color: rgb(var(--text-on-primary)); font-size: 12px; font-weight: 800;
      font-family: ui-sans-serif, system-ui, sans-serif;
    ">W</div>
  `,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

export function OutdoorCampusMap() {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-slate-50/50">
        <CardTitle className="flex items-center gap-2 text-[15px]">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-teal-light text-brand-pine">
            <MapPinned className="h-4 w-4" />
          </span>
          Outdoor campus context
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <MapContainer
            center={DEMO_CAMPUS}
            zoom={15}
            scrollWheelZoom={false}
            style={{ height: '230px', width: '100%' }}
            aria-label="Outdoor demo campus map"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Circle
              center={DEMO_CAMPUS}
              radius={220}
              pathOptions={{
                color: 'rgb(var(--primary))',
                fillColor: 'rgb(var(--primary))',
                fillOpacity: 0.12,
                weight: 2,
              }}
            />
            <Marker position={DEMO_CAMPUS} icon={campusIcon}>
              <Popup>
                <strong>WardRoute Demo Hospital</strong>
                <br />
                Sample campus coordinates. Not a real hospital.
              </Popup>
            </Marker>
          </MapContainer>
        </div>
        <p className="text-xs leading-relaxed text-slate-500">
          Leaflet and OpenStreetMap are used only for outdoor context. Indoor
          navigation uses the original WardRoute SVG floor plans because OSM does
          not contain indoor hospital layouts.{' '}
          <a
            href={`https://www.openstreetmap.org/?mlat=${DEMO_CAMPUS[0]}&mlon=${DEMO_CAMPUS[1]}#map=16/${DEMO_CAMPUS[0]}/${DEMO_CAMPUS[1]}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-brand-pine hover:underline"
          >
            Open larger map
            <ExternalLink className="h-3 w-3" />
          </a>
        </p>
      </CardContent>
    </Card>
  );
}
