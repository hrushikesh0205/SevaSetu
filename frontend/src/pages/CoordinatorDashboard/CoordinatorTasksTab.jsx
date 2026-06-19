import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Send, XCircle } from 'lucide-react';
import { getCoordinatorEventVolunteers } from '../../services/eventService';
import { assignCoordinatorTask, getCoordinatorTasks, reviewCoordinatorTask } from '../../services/taskService';
import Loader from '../../components/ui/Loader';

function getEventId(event) {
  return event?.id ?? event?._id;
}

export default function CoordinatorTasksTab({ events = [] }) {
  const [selectedEventId, setSelectedEventId] = useState(events?.[0] ? getEventId(events[0]) : null);
  const [volunteers, setVolunteers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    volunteerId: '',
    title: '',
    description: '',
    dueAt: '',
    priority: 'medium',
  });

  useEffect(() => {
    if (!events.length) return;
    const exists = events.some((ev) => getEventId(ev) === selectedEventId);
    if (!exists) setSelectedEventId(getEventId(events[0]));
  }, [events, selectedEventId]);

  const loadData = async (eventId) => {
    if (!eventId) return;
    setLoading(true);
    try {
      const [volData, taskData] = await Promise.all([
        getCoordinatorEventVolunteers(eventId),
        getCoordinatorTasks(eventId),
      ]);
      setVolunteers(Array.isArray(volData) ? volData.filter((v) => ['approved', 'confirmed', 'attended', 'role_offered'].includes(v.status)) : []);
      setTasks(Array.isArray(taskData) ? taskData : []);
      setError(null);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to load task data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedEventId);
  }, [selectedEventId]);

  const taskStats = useMemo(() => ({
    total: tasks.length,
    assigned: tasks.filter((t) => t.status === 'assigned').length,
    submitted: tasks.filter((t) => t.status === 'submitted').length,
    accepted: tasks.filter((t) => t.status === 'accepted').length,
  }), [tasks]);

  const onAssign = async (e) => {
    e.preventDefault();
    if (!selectedEventId) return;
    setSubmitting(true);
    try {
      await assignCoordinatorTask(selectedEventId, form);
      setForm({ volunteerId: '', title: '', description: '', dueAt: '', priority: 'medium' });
      await loadData(selectedEventId);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to assign task');
    } finally {
      setSubmitting(false);
    }
  };

  const onReview = async (taskId, status) => {
    try {
      await reviewCoordinatorTask(taskId, { status });
      await loadData(selectedEventId);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to review task');
    }
  };

  if (!events.length) {
    return <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500">No assigned events yet.</div>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-gray-900">Volunteer Task Pipeline</h2>
        <p className="text-sm text-gray-500 mt-1">Create tasks for approved volunteers and review their submitted proof.</p>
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
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${active ? 'bg-emerald-700 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'}`}
            >
              {ev.title}
            </button>
          );
        })}
      </div>

      {error && <div className="rounded-xl bg-red-50 text-red-600 px-4 py-3 text-sm">{error}</div>}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total" value={taskStats.total} />
        <StatCard label="Assigned" value={taskStats.assigned} />
        <StatCard label="Submitted" value={taskStats.submitted} />
        <StatCard label="Accepted" value={taskStats.accepted} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 bg-white rounded-2xl border border-gray-100 p-4">
          <h3 className="text-sm font-bold text-gray-900 mb-3">Create Task</h3>
          <form onSubmit={onAssign} className="space-y-3">
            <select
              required
              value={form.volunteerId}
              onChange={(e) => setForm((p) => ({ ...p, volunteerId: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">Select volunteer</option>
              {volunteers.map((v) => (
                <option key={v.volunteerId} value={v.volunteerId}>{v.name} ({v.email})</option>
              ))}
            </select>
            <input
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Task title"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Task details"
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="datetime-local"
                value={form.dueAt}
                onChange={(e) => setForm((p) => ({ ...p, dueAt: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <select
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={submitting || !selectedEventId}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Assigning...' : 'Assign Task'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-4">
          <h3 className="text-sm font-bold text-gray-900 mb-3">Task Queue</h3>
          {loading ? (
            <div className="py-10 flex justify-center"><Loader size="md" /></div>
          ) : tasks.length === 0 ? (
            <div className="text-sm text-gray-500 py-8 text-center">No tasks assigned yet for this event.</div>
          ) : (
            <div className="space-y-3 max-h-[520px] overflow-auto pr-1">
              {tasks.map((task) => (
                <div key={task.id} className="border border-gray-100 rounded-xl p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-gray-900">{task.title}</div>
                      <div className="text-xs text-gray-500 mt-0.5">Assigned to {task.volunteerName || 'Volunteer'}</div>
                    </div>
                    <StatusBadge status={task.status} />
                  </div>
                  {task.description && <p className="text-sm text-gray-600 mt-2">{task.description}</p>}
                  {task.dueAt && <p className="text-xs text-gray-500 mt-1">Due: {new Date(task.dueAt).toLocaleString()}</p>}

                  {task.status === 'submitted' && (
                    <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-100 p-3">
                      <div className="text-xs font-semibold text-emerald-800">Submission</div>
                      <p className="text-sm text-emerald-900 mt-1 whitespace-pre-wrap">{task.submission?.message || 'No message'}</p>
                      {task.submission?.proofUrl && (
                        <a
                          href={task.submission.proofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block mt-2 text-xs font-semibold text-emerald-700 underline"
                        >
                          View uploaded proof
                        </a>
                      )}
                      <div className="flex gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => onReview(task.id, 'accepted')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => onReview(task.id, 'rejected')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const classes = {
    assigned: 'bg-blue-100 text-blue-700',
    submitted: 'bg-amber-100 text-amber-700',
    accepted: 'bg-emerald-100 text-emerald-700',
    rejected: 'bg-red-100 text-red-700',
  };
  return <span className={`px-2 py-1 rounded-full text-xs font-bold ${classes[status] || classes.assigned}`}>{status}</span>;
}

function StatCard({ label, value }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-3">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-xl font-extrabold text-gray-900 mt-1">{value}</div>
    </div>
  );
}
