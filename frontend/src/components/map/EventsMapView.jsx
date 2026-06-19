import { useEffect, useRef, useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatEventDateRange, isEventCompleted } from '../../utils/constants';

// Fix default marker icon paths broken by bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

/** Coloured circle markers for different event states */
/** Prominent SVG pin-drop markers with better visibility */
function makeIcon(color, shouldPulse = false) {
  return L.divIcon({
    className: '',
    html: `<div class="${shouldPulse ? 'animate-marker-pulse' : ''}" style="
      width:30px;height:42px;
      display:flex;align-items:center;justify-content:center;
      filter: drop-shadow(0 3px 5px rgba(0,0,0,0.3));
    ">
      <svg width="30" height="42" viewBox="0 0 30 42" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M15 0C6.71573 0 0 6.71573 0 15C0 26.25 15 42 15 42C15 42 30 26.25 30 15C30 6.71573 23.2843 0 15 0Z" fill="${color}"/>
        <circle cx="15" cy="15" r="6" fill="white" fill-opacity="0.9"/>
      </svg>
    </div>`,
    iconSize: [30, 42],
    iconAnchor: [15, 42],
    popupAnchor: [0, -38],
  });
}

const STATUS_COLORS = {
  full: '#ef4444',      // red — no spots left
  upcoming: '#10b981',  // emerald — open
  past: '#94a3b8',      // slate — finished
};

function getEventStatus(event) {
  if (isEventCompleted(event)) return 'past';
  const reg = event.volunteersRegistered ?? 0;
  const req = event.volunteersRequired ?? 0;
  if (req > 0 && reg >= req) return 'full';
  return 'upcoming';
}

/** Re-centres the map whenever `center` changes */
/** Re-centres the map whenever `center` changes */
function MapRecentrer({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, zoom ?? 13);
  }, [center, zoom, map]);
  return null;
}

/** Automatically fit the map viewport to all markers (density-aware zoom) */
function FitBoundsToMarkers({ markers }) {
  const map = useMap();
  useEffect(() => {
    if (!markers || markers.length === 0) return;
    if (markers.length === 1) {
      map.setView([markers[0].lat, markers[0].lng], 13);
      return;
    }
    const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng]));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
  }, [markers, map]);
  return null;
}

/**
 * Geocode a free-text address via Nominatim (OpenStreetMap).
 * Returns [lat, lng] or null.
 */
async function geocodeAddress(address) {
  if (!address?.trim()) return null;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address.trim())}&limit=1`,
      { headers: { Accept: 'application/json', 'User-Agent': 'SevaSetu-EventApp/1.0' } }
    );
    const data = await res.json();
    if (data?.[0]) {
      const lat = parseFloat(data[0].lat);
      const lon = parseFloat(data[0].lon);
      if (!isNaN(lat) && !isNaN(lon)) return [lat, lon];
    }
  } catch {
    // silent
  }
  return null;
}

/**
 * EventsMapView — shows multiple events on a Leaflet map.
 *
 * Props:
 *   events       — Array of event objects from the API
 *   height       — CSS height string (default '480px')
 *   role         — 'ngo' | 'coordinator' | 'volunteer' | 'public'
 *   onUpdateCoords — async fn(eventId, lat, lng) — called when NGO/Coordinator saves new coords
 *   onRegister   — fn(event) — called when volunteer clicks Register
 *   onViewEvent  — fn(eventId) — called on "View Details"
 */
export default function EventsMapView({
  events = [],
  height = '480px',
  role = 'public',
  onUpdateCoords,
  onRegister,
  onViewEvent,
}) {
  // Resolved markers: { eventId, lat, lng, event }
  const [markers, setMarkers] = useState([]);
  const [geocoding, setGeocoding] = useState(false);
  // For the coord-edit inline form inside a popup
  const [editing, setEditing] = useState(null); // { eventId, lat, lng }
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Default centre: India
  const defaultCenter = [20.5937, 78.9629];
  const defaultZoom = 5;

  /** Resolve coordinates: stored coords first, then geocode from location */
  useEffect(() => {
    if (!events.length) {
      setMarkers([]);
      return;
    }
    let cancelled = false;
    setGeocoding(true);

    async function resolve() {
      const resolved = [];
      for (const ev of events) {
        const storedLat = ev.coordinates?.lat ?? ev.geofence?.center?.lat;
        const storedLng = ev.coordinates?.lng ?? ev.geofence?.center?.lng;
        if (storedLat != null && storedLng != null && !isNaN(storedLat) && !isNaN(storedLng)) {
          resolved.push({ eventId: ev.id ?? ev._id, lat: storedLat, lng: storedLng, event: ev });
        } else if (ev.location) {
          const coords = await geocodeAddress(ev.location);
          if (coords) {
            resolved.push({ eventId: ev.id ?? ev._id, lat: coords[0], lng: coords[1], event: ev, geocoded: true });
          }
        }
      }
      if (!cancelled) {
        setMarkers(resolved);
        setGeocoding(false);
      }
    }

    resolve();
    return () => { cancelled = true; };
  }, [events]);

  const mapCenter =
    markers.length > 0
      ? [markers[0].lat, markers[0].lng]
      : defaultCenter;

  // Initial zoom — FitBoundsToMarkers overrides this once markers resolve
  const mapZoom = markers.length > 0 ? 11 : defaultZoom;

  const handleSaveCoords = useCallback(async () => {
    if (!editing || !onUpdateCoords) return;
    const lat = parseFloat(editing.lat);
    const lng = parseFloat(editing.lng);
    if (isNaN(lat) || isNaN(lng)) {
      setSaveError('Please enter valid coordinates.');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await onUpdateCoords(editing.eventId, lat, lng);
      setEditing(null);
    } catch (err) {
      setSaveError(err?.response?.data?.message || err.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  }, [editing, onUpdateCoords]);

  const canEdit = role === 'ngo' || role === 'coordinator';

  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 shadow-md">
      {geocoding && (
        <div className="bg-emerald-50 text-emerald-700 text-xs px-4 py-2 flex items-center gap-2">
          <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          Resolving event locations…
        </div>
      )}
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        style={{ height, width: '100%', zIndex: 0 }}
        zoomControl
        scrollWheelZoom
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
          maxZoom={19}
        />
        <FitBoundsToMarkers markers={markers} />

        {markers.map(({ eventId, lat, lng, event, geocoded }) => {
          const status = getEventStatus(event);
          const color = STATUS_COLORS[status];
          const isEditingThis = editing?.eventId === eventId;

          return (
            <Marker key={eventId} position={[lat, lng]} icon={makeIcon(color, status === 'upcoming')}>
              <Popup minWidth={260} maxWidth={300} className="event-map-popup">
                <div style={{ fontFamily: 'inherit' }}>
                  {/* Event banner */}
                  {event.bannerImage && (
                    <img
                      src={event.bannerImage}
                      alt={event.title}
                      style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '6px 6px 0 0', display: 'block', marginBottom: '8px' }}
                    />
                  )}

                  {/* Status badge */}
                  <span style={{
                    display: 'inline-block',
                    background: color + '22',
                    color,
                    border: `1px solid ${color}66`,
                    borderRadius: '4px',
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: '6px',
                  }}>
                    {status === 'full' ? '● Full' : status === 'past' ? '✓ Ended' : '● Open'}
                  </span>

                  <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '4px' }}>{event.title}</div>

                  <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}>
                    📍 {event.location || 'Location TBD'}
                    {geocoded && <span style={{ color: '#f59e0b', marginLeft: '4px' }} title="Geocoded from address">(approx)</span>}
                  </div>
                  {(event.date || event.endDate) && (
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}>
                      📅 {formatEventDateRange(event.date, event.endDate)}
                    </div>
                  )}
                  <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>
                    👥 {event.volunteersRegistered ?? 0}/{event.volunteersRequired ?? '?'} volunteers
                  </div>
                  {event.ngoName && (
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '8px' }}>
                      NGO: {event.ngoName}
                    </div>
                  )}

                  {/* Coordinate info */}
                  <div style={{ fontSize: '10px', color: '#94a3b8', marginBottom: '8px' }}>
                    LAT: {lat.toFixed(5)} | LNG: {lng.toFixed(5)}
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {onViewEvent && (
                      <button
                        onClick={() => onViewEvent(eventId)}
                        style={{ flex: 1, background: '#10b98122', color: '#10b981', border: '1px solid #10b98144', borderRadius: '6px', padding: '5px 0', fontSize: '11px', fontWeight: 700, cursor: 'pointer', textTransform: 'uppercase' }}
                      >
                        View Details
                      </button>
                    )}
                    {role === 'volunteer' && status !== 'past' && onRegister && (
                      <button
                        onClick={() => onRegister(event)}
                        disabled={status === 'full'}
                        style={{ flex: 1, background: status === 'full' ? '#94a3b822' : '#3b82f622', color: status === 'full' ? '#94a3b8' : '#3b82f6', border: `1px solid ${status === 'full' ? '#94a3b844' : '#3b82f644'}`, borderRadius: '6px', padding: '5px 0', fontSize: '11px', fontWeight: 700, cursor: status === 'full' ? 'default' : 'pointer', textTransform: 'uppercase' }}
                      >
                        {status === 'full' ? 'Full' : 'Register'}
                      </button>
                    )}
                  </div>

                  {/* Edit coordinates section (NGO/Coordinator only) */}
                  {canEdit && onUpdateCoords && (
                    <div style={{ marginTop: '10px', borderTop: '1px solid #e2e8f0', paddingTop: '8px' }}>
                      {!isEditingThis ? (
                        <button
                          onClick={() => { setEditing({ eventId, lat: lat.toString(), lng: lng.toString() }); setSaveError(''); }}
                          style={{ width: '100%', background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '5px 0', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                        >
                          ✎ Update GPS Coordinates
                        </button>
                      ) : (
                        <div>
                          <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                            <input
                              type="number"
                              step="any"
                              placeholder="Latitude"
                              value={editing.lat}
                              onChange={(e) => setEditing((p) => ({ ...p, lat: e.target.value }))}
                              style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '4px', padding: '3px 6px', fontSize: '11px' }}
                            />
                            <input
                              type="number"
                              step="any"
                              placeholder="Longitude"
                              value={editing.lng}
                              onChange={(e) => setEditing((p) => ({ ...p, lng: e.target.value }))}
                              style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '4px', padding: '3px 6px', fontSize: '11px' }}
                            />
                          </div>
                          {saveError && <div style={{ color: '#ef4444', fontSize: '10px', marginBottom: '4px' }}>{saveError}</div>}
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              onClick={handleSaveCoords}
                              disabled={saving}
                              style={{ flex: 1, background: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', padding: '5px 0', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                            >
                              {saving ? 'Saving…' : 'Save'}
                            </button>
                            <button
                              onClick={() => { setEditing(null); setSaveError(''); }}
                              style={{ flex: 1, background: '#f1f5f9', color: '#64748b', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '5px 0', fontSize: '11px', cursor: 'pointer' }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Legend */}
      <div className="bg-white px-4 py-2 flex flex-wrap gap-4 text-xs text-gray-600 border-t border-gray-100">
        <span className="flex items-center gap-1">
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLORS.upcoming, display: 'inline-block' }} />
          Open
        </span>
        <span className="flex items-center gap-1">
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLORS.full, display: 'inline-block' }} />
          Full
        </span>
        <span className="flex items-center gap-1">
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLORS.past, display: 'inline-block' }} />
          Ended
        </span>
        {markers.some((m) => m.geocoded) && (
          <span className="flex items-center gap-1 text-amber-600">
            <span style={{ color: '#f59e0b' }}>⚠</span> Some locations are approximate (geocoded from address)
          </span>
        )}
        <span className="ml-auto text-gray-400">{markers.length} event{markers.length !== 1 ? 's' : ''} on map</span>
      </div>
    </div>
  );
}
