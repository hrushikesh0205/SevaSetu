import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Send } from 'lucide-react';
import { getVolunteerTasks, submitVolunteerTask } from '../../services/taskService';
import Loader from '../../components/ui/Loader';

export default function VolunteerTasksTab() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [message, setMessage] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await getVolunteerTasks();
      setTasks(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleSubmitTask = async (taskId) => {
    setSubmitting(true);
    try {
      await submitVolunteerTask(taskId, { message, proofFile });
      setMessage('');
      setProofFile(null);
      setActiveTaskId(null);
      await loadTasks();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to submit task');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="py-8 flex justify-center"><Loader size="md" /></div>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">My Tasks</h2>
        <p className="text-sm text-gray-600 mt-1">Complete coordinator-assigned tasks and submit proof for review.</p>
      </div>

      {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-red-600 text-sm">{error}</div>}

      {tasks.length === 0 ? (
        <div className="theme-section-card text-center py-10 text-gray-500">No tasks assigned yet.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {tasks.map((task) => {
            const canSubmit = ['assigned', 'rejected'].includes(task.status);
            const open = activeTaskId === task.id;
            return (
              <div key={task.id} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-gray-900">{task.title}</h3>
                    <p className="text-xs text-gray-500 mt-1">{task.eventTitle || 'Event'} · Coordinator: {task.coordinatorName || 'N/A'}</p>
                  </div>
                  <StatusPill status={task.status} />
                </div>

                {task.description && <p className="text-sm text-gray-700 mt-3">{task.description}</p>}
                {task.dueAt && <p className="text-xs text-gray-500 mt-2">Due: {new Date(task.dueAt).toLocaleString()}</p>}

                {task.status === 'submitted' && (
                  <div className="mt-3 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2 text-xs text-amber-700">
                    Submission pending coordinator review.
                  </div>
                )}

                {task.status === 'accepted' && (
                  <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-100 px-3 py-2 text-xs text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Task accepted
                  </div>
                )}

                {task.status === 'rejected' && task.reviewNote && (
                  <div className="mt-3 rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-xs text-red-700">
                    Feedback: {task.reviewNote}
                  </div>
                )}

                {task.submission?.proofUrl && (
                  <a href={task.submission.proofUrl} target="_blank" rel="noreferrer" className="inline-block mt-3 text-xs font-semibold text-emerald-700 underline">
                    View submitted proof
                  </a>
                )}

                {canSubmit && (
                  <div className="mt-4">
                    {!open ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTaskId(task.id);
                          setMessage(task.submission?.message || '');
                          setProofFile(null);
                        }}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                      >
                        <ClipboardCheck className="h-4 w-4" /> Submit Task
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <textarea
                          rows={4}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Describe what you completed"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                        />
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                          className="w-full text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSubmitTask(task.id)}
                            disabled={submitting}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <Send className="h-4 w-4" />
                            {submitting ? 'Submitting...' : 'Submit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTaskId(null);
                              setMessage('');
                              setProofFile(null);
                            }}
                            className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatusPill({ status }) {
  const cls = {
    assigned: 'bg-blue-100 text-blue-700',
    submitted: 'bg-amber-100 text-amber-700',
    accepted: 'bg-emerald-100 text-emerald-700',
    rejected: 'bg-red-100 text-red-700',
  };
  return <span className={`px-2 py-1 rounded-full text-xs font-bold ${cls[status] || cls.assigned}`}>{status}</span>;
}
