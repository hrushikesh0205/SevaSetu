import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Bell, Radio, Clock } from 'lucide-react';
import { getCoordinatorLiveMapData } from '../../services/eventService';
import { sendDirectNotification } from '../../services/notificationService';
import Loader from '../../components/ui/Loader';

function FitToPoints({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!Array.isArray(points) || points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 15);
      return;
    }
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
  }, [map, points]);
  return null;
}

function liveVolunteerIcon(isInside) {
  const color = isInside ? '#16a34a' : '#f59e0b';
  return L.divIcon({
    className: '',
    html: `<div style="position:relative;width:20px;height:20px;">
      <span style="position:absolute;inset:0;border-radius:9999px;background:${color};opacity:0.24;transform:scale(1.8);"></span>
      <span style="position:absolute;inset:4px;border-radius:9999px;background:${color};border:2px solid white;"></span>
    </div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function getEventId(event) {
  return event?.id ?? event?._id;
}

export default function LiveEventMapTab({ events = [] }) {
  const [selectedEventId, setSelectedEventId] = useState(events?.[0] ? getEventId(events[0]) : null);
  const [loading, setLoading] = useState(false);
  const [submittingForVolunteer, setSubmittingForVolunteer] = useState(null);
  const [error, setError] = useState(null);
  const [payload, setPayload] = useState({ event: null, volunteers: [], fetchedAt: null });

  useEffect(() => {
    if (!events.length) return;
    const eventExists = events.some((ev) => getEventId(ev) === selectedEventId);
    if (!eventExists) {
      setSelectedEventId(getEventId(events[0]));
    }
  }, [events, selectedEventId]);

  useEffect(() => {
    if (!selectedEventId) return;
    let stopped = false;

    const fetchData = async () => {
      try {
        setLoading(true);
        const data = await getCoordinatorLiveMapData(selectedEventId);
        if (!stopped) {
          setPayload(data || { event: null, volunteers: [] });
          setError(null);
        }
      } catch (err) {
        if (!stopped) {
          setError(err?.response?.data?.message || err.message || 'Failed to load live map data');
          setPayload({ event: null, volunteers: [], fetchedAt: null });
        }
      } finally {
        if (!stopped) setLoading(false);
      }
    };

    fetchData();
    const timer = setInterval(fetchData, 15000);

    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [selectedEventId]);

  const geofenceCenter = useMemo(() => {
    const center = payload?.event?.geofence?.center;
    if (Number.isFinite(center?.lat) && Number.isFinite(center?.lng)) {
      return [center.lat, center.lng];
    }
    const coords = payload?.event?.coordinates;
    if (Number.isFinite(coords?.lat) && Number.isFinite(coords?.lng)) {
      return [coords.lat, coords.lng];
    }
    return [20.5937, 78.9629];
  }, [payload]);

  const eventRadius = Number(payload?.event?.geofence?.radiusMeters) || 100;

  const livePoints = useMemo(() => {
    const volunteerPoints = (payload?.volunteers || [])
      .map((vol) => [vol?.lastKnownLocation?.lat, vol?.lastKnownLocation?.lng])
      .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));

    return [geofenceCenter, ...volunteerPoints];
  }, [payload, geofenceCenter]);

  const selectedEvent = events.find((ev) => getEventId(ev) === selectedEventId);

  const handleSendPing = async (volunteer) => {
    if (!selectedEventId || !volunteer?.volunteerId) return;
    setSubmittingForVolunteer(volunteer.volunteerId);
    try {
      await sendDirectNotification({
        eventId: selectedEventId,
        recipientId: volunteer.volunteerId,
        title: `Coordinator Ping: ${payload?.event?.title || selectedEvent?.title || 'Event'}`,
        message: 'Please check your position and continue assigned activity. Coordinator is monitoring live event map.',
      });
    } finally {
      setSubmittingForVolunteer(null);
    }
  };

  if (!events.length) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500">
        No assigned events yet. Live Event Map will be enabled once events are assigned.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900">Live Event Map</h2>
          <p className="text-sm text-gray-500">Track volunteers who checked in via QR/code and are sharing live geofence samples.</p>
        </div>
        <div className="text-xs text-gray-400">
          <Clock className="inline-block h-3.5 w-3.5 mr-1" />
          Auto-refresh every 15s
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {events.map((ev) => {
          const evId = getEventId(ev);
          const active = evId === selectedEventId;
          return (
            <button
              key={evId}
              type="button"
              onClick={() => setSelectedEventId(evId)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                active ? 'bg-emerald-700 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {ev.title}
            </button>
          );
        })}
      </div>

      {loading && (
        <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-3 text-gray-600">
          <Loader size="sm" /> Loading live volunteer positions...
        </div>
      )}

      {error && <div className="rounded-xl bg-red-50 text-red-600 px-4 py-3 text-sm">{error}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        <div className="xl:col-span-3 rounded-2xl overflow-hidden border border-gray-200 shadow-sm">
          <MapContainer center={geofenceCenter} zoom={14} style={{ height: '560px', width: '100%' }} scrollWheelZoom>
            <TileLayer
              attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitToPoints points={livePoints} />

            <Circle
              center={geofenceCenter}
              radius={eventRadius}
              pathOptions={{ color: '#0ea5e9', fillColor: '#0ea5e9', fillOpacity: 0.12, weight: 2 }}
            />

            <Marker position={geofenceCenter}>
              <Popup>
                <div className="min-w-[220px]">
                  <div className="font-bold text-gray-900">{payload?.event?.title || selectedEvent?.title || 'Event'}</div>
                  <div className="text-sm text-gray-600 mt-1">{payload?.event?.location || selectedEvent?.location || 'Location not specified'}</div>
                  <div className="text-xs text-sky-700 mt-2">Boundary radius: {eventRadius}m</div>
                </div>
              </Popup>
            </Marker>

            {(payload?.volunteers || []).map((vol) => {
              const lat = vol?.lastKnownLocation?.lat;
              const lng = vol?.lastKnownLocation?.lng;
              if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
              const sampledAt = vol?.lastKnownLocation?.sampledAt;
              const inside = Boolean(vol?.lastKnownLocation?.isInside);
              return (
                <Marker key={vol.registrationId} position={[lat, lng]} icon={liveVolunteerIcon(inside)}>
                  <Popup minWidth={250} maxWidth={280}>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <img
                          src={vol?.profileImage || 'https://placehold.co/48x48?text=V'}
                          alt={vol?.name || 'Volunteer'}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        <div>
                          <div className="font-semibold text-gray-900">{vol?.name || 'Volunteer'}</div>
                          <div className="text-xs text-gray-500">{vol?.email || ''}</div>
                        </div>
                      </div>
                      <div className="text-xs text-gray-600">
                        <div className="flex items-center gap-1"><Radio className="h-3.5 w-3.5" /> {inside ? 'Inside boundary' : 'Outside boundary'}</div>
                        <div>Last update: {sampledAt ? new Date(sampledAt).toLocaleTimeString() : 'N/A'}</div>
                        {Number.isFinite(vol?.lastKnownLocation?.distanceMeters) && (
                          <div>Distance: {Math.round(vol.lastKnownLocation.distanceMeters)}m</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSendPing(vol)}
                        disabled={submittingForVolunteer === vol?.volunteerId}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <Bell className="h-3.5 w-3.5" />
                        {submittingForVolunteer === vol?.volunteerId ? 'Sending...' : 'Send Notification'}
                      </button>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>

        <div className="xl:col-span-1 bg-white rounded-2xl border border-gray-100 p-4">
          <h3 className="text-sm font-bold text-gray-900 mb-3">Live Volunteers</h3>
          <div className="space-y-2 max-h-[520px] overflow-auto pr-1">
            {(payload?.volunteers || []).length === 0 && (
              <div className="text-sm text-gray-500">No checked-in volunteers sharing live samples yet.</div>
            )}
            {(payload?.volunteers || []).map((vol) => (
              <div key={vol.registrationId} className="rounded-lg border border-gray-100 p-3">
                <div className="text-sm font-semibold text-gray-900">{vol.name}</div>
                <div className="text-xs text-gray-500 mt-0.5">{vol.email}</div>
                <div className="text-xs mt-2 text-gray-600 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {vol.lastKnownLocation?.isInside ? 'Inside boundary' : 'Outside boundary'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
