import { useMemo } from 'react';
import { MapContainer, Marker, TileLayer, Circle, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function ClickCapture({ onPick }) {
  useMapEvents({
    click(e) {
      onPick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function CoordinatePickerMap({ lat, lng, radiusMeters = 100, onPick, height = '260px' }) {
  const fallbackCenter = [20.5937, 78.9629];
  const center = useMemo(() => {
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
    return fallbackCenter;
  }, [lat, lng]);

  return (
    <div className="rounded-lg overflow-hidden border border-gray-200" style={{ height }}>
      <MapContainer center={center} zoom={Number.isFinite(lat) && Number.isFinite(lng) ? 14 : 5} className="h-full w-full" scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickCapture onPick={onPick} />
        {Number.isFinite(lat) && Number.isFinite(lng) && <Marker position={[lat, lng]} />}
        {Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(Number(radiusMeters)) && Number(radiusMeters) > 0 && (
          <Circle
            center={[lat, lng]}
            radius={Number(radiusMeters)}
            pathOptions={{ color: '#0ea5e9', fillColor: '#38bdf8', fillOpacity: 0.12, weight: 2 }}
          />
        )}
      </MapContainer>
    </div>
  );
}
