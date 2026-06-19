import { useState, useEffect } from 'react';
import {
  FileText,
  Send,
  Save,
  CheckCircle,
  AlertCircle,
  Users,
  Activity,
  Target,
  MessageSquare,
  Lightbulb,
  BarChart3,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  submitEventReport,
  getEventReport,
  sendReportToAdmin,
  getCoordinatorEventStats,
} from '../../services/eventService';

export default function EventReportForm({ event }) {
  const eventId = event?.id ?? event?._id;
  const [stats, setStats] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const [form, setForm] = useState({
    summary: '',
    totalVolunteersParticipated: 0,
    activitiesConducted: '',
    challengesFaced: '',
    impactCreated: '',
    volunteerPerformanceNotes: '',
    suggestionsForFuture: '',
  });

  useEffect(() => {
    if (!eventId) return;
    setLoading(true);
    Promise.all([getEventReport(eventId), getCoordinatorEventStats(eventId)])
      .then(([reportData, statsData]) => {
        if (reportData) {
          setReport(reportData);
          setForm({
            summary: reportData.summary || '',
            totalVolunteersParticipated: reportData.totalVolunteersParticipated || 0,
            activitiesConducted: reportData.activitiesConducted || '',
            challengesFaced: reportData.challengesFaced || '',
            impactCreated: reportData.impactCreated || '',
            volunteerPerformanceNotes: reportData.volunteerPerformanceNotes || '',
            suggestionsForFuture: reportData.suggestionsForFuture || '',
          });
        }
        if (statsData) {
          setStats(statsData);
          if (!reportData) {
            setForm((f) => ({ ...f, totalVolunteersParticipated: statsData.attended || 0 }));
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [eventId]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSaveSuccess(false);
  };

  const handleSave = async () => {
    if (!eventId || saving) return;
    setError(null);
    setSaveSuccess(false);
    setSaving(true);
    try {
      const res = await submitEventReport(eventId, form);
      setReport(res.data || res);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save report');
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async () => {
    if (!eventId || sending) return;
    setError(null);
    setSending(true);
    try {
      // Save first, then send
      await submitEventReport(eventId, form);
      const res = await sendReportToAdmin(eventId);
      setReport(res.data || res);
      setSendSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send report');
    } finally {
      setSending(false);
    }
  };

  const isSent = report?.sentToAdmin;

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-400">
        <Clock className="h-8 w-8 mx-auto mb-3 animate-spin" />
        Loading report...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard
            icon={<Users className="h-5 w-5" />}
            label="Registered"
            value={stats.totalRegistered}
            color="emerald"
          />
          <StatCard
            icon={<CheckCircle className="h-5 w-5" />}
            label="Attended"
            value={stats.attended}
            color="blue"
          />
          <StatCard
            icon={<AlertCircle className="h-5 w-5" />}
            label="Absent"
            value={stats.absent}
            color="amber"
          />
          <StatCard
            icon={<BarChart3 className="h-5 w-5" />}
            label="Attendance %"
            value={`${stats.attendancePercent}%`}
            color="purple"
          />
        </div>
      )}

      {/* Status Banner */}
      {isSent && (
        <div className="flex items-center gap-3 px-5 py-4 bg-emerald-50 border border-emerald-200 rounded-xl">
          <CheckCircle className="h-6 w-6 text-emerald-600 flex-shrink-0" />
          <div>
            <p className="font-semibold text-emerald-800">Report Sent to Admin</p>
            <p className="text-sm text-emerald-600">
              Sent on {report.sentAt ? new Date(report.sentAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'recently'}
            </p>
          </div>
        </div>
      )}

      {sendSuccess && !isSent && (
        <div className="flex items-center gap-3 px-5 py-4 bg-emerald-50 border border-emerald-200 rounded-xl">
          <CheckCircle className="h-6 w-6 text-emerald-600 flex-shrink-0" />
          <p className="font-semibold text-emerald-800">Report successfully sent to admin!</p>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 px-5 py-4 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0" />
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Report Form */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-slate-800 to-slate-700 text-white flex items-center gap-3">
          <FileText className="h-5 w-5" />
          <h3 className="font-bold text-lg">Event Report</h3>
          {isSent && (
            <span className="ml-auto px-3 py-1 bg-emerald-500/20 text-emerald-200 text-xs font-bold rounded-full">
              SUBMITTED
            </span>
          )}
        </div>

        <div className="p-6 space-y-5">
          {/* Event Summary */}
          <FormField
            icon={<FileText className="h-4 w-4" />}
            label="Event Summary"
            required
            description="Brief overview of how the event went"
          >
            <textarea
              value={form.summary}
              onChange={(e) => handleChange('summary', e.target.value)}
              rows={3}
              disabled={isSent}
              placeholder="Describe the overall experience, key highlights, and outcomes of the event..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none disabled:opacity-60 disabled:bg-gray-100"
            />
          </FormField>

          {/* Total Volunteers */}
          <FormField
            icon={<Users className="h-4 w-4" />}
            label="Total Volunteers Participated"
          >
            <input
              type="number"
              value={form.totalVolunteersParticipated}
              onChange={(e) => handleChange('totalVolunteersParticipated', e.target.value)}
              min={0}
              disabled={isSent}
              className="w-full sm:w-40 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-60 disabled:bg-gray-100"
            />
          </FormField>

          {/* Activities */}
          <FormField
            icon={<Activity className="h-4 w-4" />}
            label="Activities Conducted"
            description="List the main activities that took place"
          >
            <textarea
              value={form.activitiesConducted}
              onChange={(e) => handleChange('activitiesConducted', e.target.value)}
              rows={3}
              disabled={isSent}
              placeholder="e.g., Orientation session, Field cleanup, Tree planting, Distribution of materials..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none disabled:opacity-60 disabled:bg-gray-100"
            />
          </FormField>

          {/* Challenges */}
          <FormField
            icon={<AlertCircle className="h-4 w-4" />}
            label="Challenges Faced"
            description="Any obstacles or difficulties encountered"
          >
            <textarea
              value={form.challengesFaced}
              onChange={(e) => handleChange('challengesFaced', e.target.value)}
              rows={2}
              disabled={isSent}
              placeholder="e.g., Weather delays, Volunteer no-shows, Resource shortages..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none disabled:opacity-60 disabled:bg-gray-100"
            />
          </FormField>

          {/* Impact */}
          <FormField
            icon={<Target className="h-4 w-4" />}
            label="Impact Created"
            description="The tangible outcomes and impact of the event"
          >
            <textarea
              value={form.impactCreated}
              onChange={(e) => handleChange('impactCreated', e.target.value)}
              rows={3}
              disabled={isSent}
              placeholder="e.g., 200 trees planted, 500kg waste collected, 100 meals distributed..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none disabled:opacity-60 disabled:bg-gray-100"
            />
          </FormField>

          {/* Volunteer Notes */}
          <FormField
            icon={<MessageSquare className="h-4 w-4" />}
            label="Volunteer Performance Notes"
            description="Observations about volunteer engagement and performance"
          >
            <textarea
              value={form.volunteerPerformanceNotes}
              onChange={(e) => handleChange('volunteerPerformanceNotes', e.target.value)}
              rows={2}
              disabled={isSent}
              placeholder="e.g., Volunteers were enthusiastic and well-coordinated, some needed more guidance..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none disabled:opacity-60 disabled:bg-gray-100"
            />
          </FormField>

          {/* Suggestions */}
          <FormField
            icon={<Lightbulb className="h-4 w-4" />}
            label="Suggestions for Future Events"
            description="Ideas to improve future volunteer events"
          >
            <textarea
              value={form.suggestionsForFuture}
              onChange={(e) => handleChange('suggestionsForFuture', e.target.value)}
              rows={2}
              disabled={isSent}
              placeholder="e.g., Better pre-event communication, More refreshment breaks, Assign roles earlier..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none disabled:opacity-60 disabled:bg-gray-100"
            />
          </FormField>

        </div>

        {/* Action Buttons */}
        {!isSent && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !form.summary.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white border-2 border-emerald-600 text-emerald-700 font-bold rounded-xl hover:bg-emerald-50 disabled:opacity-50 transition-all text-sm"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : saveSuccess ? 'Saved ✓' : 'Save Draft'}
            </button>
            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              disabled={!form.summary.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white border-2 border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 disabled:opacity-50 transition-all text-sm"
            >
              <FileText className="h-4 w-4" />
              {showPreview ? 'Hide Preview' : 'Preview Report'}
              {showPreview ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleSend}
              disabled={sending || !form.summary.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-700 to-teal-600 text-white font-bold rounded-xl hover:shadow-lg disabled:opacity-50 transition-all text-sm sm:ml-auto"
            >
              <Send className="h-4 w-4" />
              {sending ? 'Sending...' : 'Send Report to Admin'}
            </button>
          </div>
        )}
      </div>

      {/* Report Preview */}
      {showPreview && form.summary.trim() && (
        <ReportPreview event={event} form={form} stats={stats} />
      )}
    </div>
  );
}

function FormField({ icon, label, required, description, children }) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 mb-1">
        <span className="text-emerald-600">{icon}</span>
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>
      {description && (
        <p className="text-xs text-gray-500 mb-2">{description}</p>
      )}
      {children}
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
  };
  return (
    <div className={`rounded-xl border p-4 ${colors[color] || colors.emerald}`}>
      <div className="flex items-center gap-2 mb-1 opacity-70">{icon}<span className="text-xs font-medium">{label}</span></div>
      <div className="text-2xl font-extrabold">{value}</div>
    </div>
  );
}

function ReportPreview({ event, form, stats }) {
  return (
    <div className="bg-white rounded-xl border-2 border-dashed border-emerald-300 overflow-hidden">
      <div className="px-6 py-4 bg-gradient-to-r from-emerald-700 to-teal-600 text-white">
        <p className="text-xs font-medium uppercase tracking-wider text-emerald-200 mb-1">Generated Report Preview</p>
        <h3 className="text-xl font-bold">{event?.title || 'Event Report'}</h3>
        <p className="text-sm text-emerald-100 mt-1">
          {event?.date ? new Date(event.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : ''}
          {event?.location ? ` · ${event.location}` : ''}
        </p>
      </div>

      <div className="p-6 space-y-5">
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-gray-50 rounded-xl">
            <div><p className="text-xs text-gray-500">Registered</p><p className="text-lg font-bold text-gray-900">{stats.totalRegistered}</p></div>
            <div><p className="text-xs text-gray-500">Participated</p><p className="text-lg font-bold text-gray-900">{form.totalVolunteersParticipated}</p></div>
            <div><p className="text-xs text-gray-500">Attended</p><p className="text-lg font-bold text-gray-900">{stats.attended}</p></div>
            <div><p className="text-xs text-gray-500">Attendance</p><p className="text-lg font-bold text-gray-900">{stats.attendancePercent}%</p></div>
          </div>
        )}

        {form.summary && (
          <PreviewSection title="Event Summary" content={form.summary} />
        )}
        {form.activitiesConducted && (
          <PreviewSection title="Activities Conducted" content={form.activitiesConducted} />
        )}
        {form.challengesFaced && (
          <PreviewSection title="Challenges Faced" content={form.challengesFaced} />
        )}
        {form.impactCreated && (
          <PreviewSection title="Impact Created" content={form.impactCreated} />
        )}
        {form.volunteerPerformanceNotes && (
          <PreviewSection title="Volunteer Performance Notes" content={form.volunteerPerformanceNotes} />
        )}
        {form.suggestionsForFuture && (
          <PreviewSection title="Suggestions for Future Events" content={form.suggestionsForFuture} />
        )}
      </div>
    </div>
  );
}

function PreviewSection({ title, content }) {
  return (
    <div>
      <h4 className="text-sm font-bold text-gray-800 mb-1">{title}</h4>
      <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{content}</p>
    </div>
  );
}
