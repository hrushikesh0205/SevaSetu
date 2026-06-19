import { useState, useEffect } from 'react';
import { Send, AlertTriangle, MessageCircle, Radio, Bell, ChevronRight, X } from 'lucide-react';
import {
  sendDirectNotification,
  sendBroadcastNotification,
  sendEmergencyNotification,
} from '../../services/notificationService';
import { getCoordinatorEventVolunteers } from '../../services/eventService';

const TABS = [
  {
    label: 'Direct Message',
    desc: 'Send to a specific volunteer',
    icon: MessageCircle,
    color: 'indigo',
  },
  {
    label: 'Broadcast to Event',
    desc: 'Notify all volunteers for an event',
    icon: Radio,
    color: 'blue',
  },
  {
    label: 'Emergency Alert',
    desc: 'Urgent alerts to all registered volunteers',
    icon: AlertTriangle,
    color: 'red',
  },
];

export default function SendNotificationPanel({ events }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [eventId, setEventId] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [volunteers, setVolunteers] = useState([]);
  const [volunteersLoading, setVolunteersLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!eventId || activeTab !== 0) {
      setVolunteers([]);
      setRecipientId('');
      return;
    }
    setVolunteersLoading(true);
    getCoordinatorEventVolunteers(eventId)
      .then((data) => setVolunteers(Array.isArray(data) ? data : []))
      .catch(() => setVolunteers([]))
      .finally(() => setVolunteersLoading(false));
  }, [eventId, activeTab]);

  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const resetForm = () => {
    setTitle('');
    setMessage('');
    setError(null);
  };

  const showSuccess = (msg) => {
    setSuccess(msg);
    resetForm();
    setTimeout(() => setSuccess(null), 4000);
  };

  const switchTab = (i) => {
    setActiveTab(i);
    setError(null);
    setSuccess(null);
    resetForm();
    setEventId('');
    setRecipientId('');
  };

  const handleDirectSend = async (e) => {
    e.preventDefault();
    if (!recipientId || !eventId || !title?.trim() || !message?.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await sendDirectNotification({
        recipientId,
        eventId,
        title: title.trim(),
        message: message.trim(),
      });
      showSuccess(data?.message ?? 'Direct notification sent.');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to send');
    } finally {
      setLoading(false);
    }
  };

  const handleBroadcastSend = async (e) => {
    e.preventDefault();
    if (!eventId || !title?.trim() || !message?.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await sendBroadcastNotification({
        eventId,
        title: title.trim(),
        message: message.trim(),
      });
      showSuccess(data?.message ?? 'Broadcast sent.');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to send');
    } finally {
      setLoading(false);
    }
  };

  const handleEmergencySend = async (e) => {
    e.preventDefault();
    if (!eventId || !title?.trim() || !message?.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await sendEmergencyNotification({
        eventId,
        title: title.trim(),
        message: message.trim(),
      });
      showSuccess(data?.message ?? 'Emergency alert sent.');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to send');
    } finally {
      setLoading(false);
    }
  };

  const tab = TABS[activeTab];
  const isEmergency = activeTab === 2;
  const inputBase = 'w-full px-4 py-2.5 rounded-lg border transition-all focus:ring-2 focus:outline-none';
  const inputStyles = isEmergency
    ? 'border-amber-200 focus:ring-amber-500 focus:border-amber-500 bg-amber-50/50'
    : activeTab === 1
    ? 'border-blue-200 focus:ring-blue-500 focus:border-blue-500 bg-blue-50/50'
    : 'border-indigo-200 focus:ring-indigo-500 focus:border-indigo-500 bg-indigo-50/50';

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2.5 bg-emerald-700 text-white font-semibold rounded-lg hover:bg-emerald-800 transition-colors shadow-sm"
      >
        <Bell className="h-5 w-5" />
        Send Notification
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/30 z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />

      {/* Slide-out panel */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-xl bg-white shadow-2xl z-50 flex flex-col transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-emerald-700" />
            <h3 className="font-bold text-gray-900">Send Notification</h3>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-2 mb-4">
          {TABS.map((t, i) => {
            const Icon = t.icon;
            const isActive = activeTab === i;
            return (
              <button
                key={t.label}
                type="button"
                onClick={() => switchTab(i)}
                className={`flex items-center gap-3 p-3 rounded-lg text-left transition-all border-2 ${
                  isActive
                    ? i === 2
                      ? 'border-red-300 bg-red-50 shadow-sm'
                      : i === 1
                      ? 'border-blue-300 bg-blue-50 shadow-sm'
                      : 'border-indigo-300 bg-indigo-50 shadow-sm'
                    : 'border-transparent bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <div
                  className={`p-2 rounded-lg flex-shrink-0 ${
                    isActive
                      ? i === 2
                        ? 'bg-red-200 text-red-700'
                        : i === 1
                        ? 'bg-blue-200 text-blue-700'
                        : 'bg-indigo-200 text-indigo-700'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-gray-900 text-sm block">{t.label}</span>
                  <span className="text-xs text-gray-500 block">{t.desc}</span>
                </div>
              </button>
            );
          })}
        </div>

        {success && (
          <div className="mb-4 flex items-center gap-3 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm">
            <div className="w-8 h-8 rounded-full bg-emerald-200 flex items-center justify-center flex-shrink-0">
              <Send className="h-4 w-4" />
            </div>
            {success}
          </div>
        )}
        {error && (
          <div className="mb-4 flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            {error}
          </div>
        )}

        <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
          {activeTab === 0 && (
            <form onSubmit={handleDirectSend} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-black mb-2">Event</label>
                  <select
                    value={eventId}
                    onChange={(e) => {
                      setEventId(e.target.value);
                      setRecipientId('');
                    }}
                    required
                    className={`${inputBase} ${inputStyles}`}
                  >
                    <option value="">Select event...</option>
                    {(events ?? []).map((ev) => (
                      <option key={ev.id ?? ev._id} value={ev.id ?? ev._id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Volunteer</label>
                  <select
                    value={recipientId}
                    onChange={(e) => setRecipientId(e.target.value)}
                    required
                    disabled={volunteersLoading || !eventId}
                    className={`${inputBase} ${inputStyles} disabled:opacity-60`}
                  >
                    <option value="">
                      {volunteersLoading ? 'Loading...' : !eventId ? 'Select event first' : 'Select volunteer...'}
                    </option>
                    {volunteers.map((v) => (
                      <option key={v.volunteerId} value={v.volunteerId}>
                        {v.name || v.email || 'Unknown'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className={`${inputBase} ${inputStyles}`}
                  placeholder="e.g. Event Update"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Message</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={3}
                  className={`${inputBase} ${inputStyles} resize-none`}
                  placeholder="Write your message..."
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md hover:shadow-lg"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}

          {activeTab === 1 && (
            <form onSubmit={handleBroadcastSend} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-black mb-2">Event</label>
                <select
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  required
                  className={`${inputBase} ${inputStyles}`}
                >
                  <option value="">Select event...</option>
                  {(events ?? []).map((ev) => (
                    <option key={ev.id ?? ev._id} value={ev.id ?? ev._id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className={`${inputBase} ${inputStyles}`}
                  placeholder="e.g. Important Update for All Volunteers"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Message</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={3}
                  className={`${inputBase} ${inputStyles} resize-none`}
                  placeholder="Your message will be sent to all volunteers registered for this event..."
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md hover:shadow-lg"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Radio className="h-4 w-4" />
                )}
                {loading ? 'Broadcasting...' : 'Broadcast to All'}
              </button>
            </form>
          )}

          {activeTab === 2 && (
            <form onSubmit={handleEmergencySend} className="space-y-5">
              <div className="flex items-start gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm">
                <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Emergency Alert</p>
                  <p className="mt-1 text-red-700">
                    This will be sent immediately to all volunteers registered for the selected event.
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Event</label>
                <select
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  required
                  className={`${inputBase} border-amber-200 focus:ring-amber-500 focus:border-amber-500 bg-amber-50/50`}
                >
                  <option value="">Select event...</option>
                  {(events ?? []).map((ev) => (
                    <option key={ev.id ?? ev._id} value={ev.id ?? ev._id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className={`${inputBase} border-amber-200 focus:ring-amber-500 focus:border-amber-500 bg-amber-50/50`}
                  placeholder="e.g. URGENT: Event Location Change"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Message</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={3}
                  className={`${inputBase} border-amber-200 focus:ring-amber-500 focus:border-amber-500 bg-amber-50/50 resize-none`}
                  placeholder="Provide urgent details volunteers need to know..."
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md hover:shadow-lg"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                {loading ? 'Sending...' : 'Send Emergency Alert'}
              </button>
            </form>
          )}
        </div>
        </div>
      </div>
    </>
  );
}
