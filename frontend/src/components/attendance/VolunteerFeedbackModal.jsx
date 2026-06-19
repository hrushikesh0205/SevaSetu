import { useMemo, useState } from 'react';
import { X, Star } from 'lucide-react';
import { submitVolunteerFeedback } from '../../services/eventService';

export default function VolunteerFeedbackModal({ eventId, onClose, onSuccess, initialFeedback = null }) {
  const [rating, setRating] = useState(initialFeedback?.rating ?? 0);
  const [workDone, setWorkDone] = useState(initialFeedback?.workDone ?? '');
  const [problemNoticed, setProblemNoticed] = useState(initialFeedback?.problemNoticed ?? '');
  const [improvements, setImprovements] = useState(initialFeedback?.improvements ?? '');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const previews = useMemo(() => images.map((f) => ({ name: f.name, url: URL.createObjectURL(f) })), [images]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!workDone.trim()) {
      setError('Please add what work you completed.');
      return;
    }
    if (rating < 0 || rating > 10) {
      setError('Rating must be between 0 and 10.');
      return;
    }

    const formData = new FormData();
    formData.append('rating', String(rating));
    formData.append('workDone', workDone.trim());
    formData.append('problemNoticed', problemNoticed.trim());
    formData.append('improvements', improvements.trim());
    images.forEach((img) => formData.append('feedbackImages', img));

    setLoading(true);
    try {
      const response = await submitVolunteerFeedback(eventId, formData);
      onSuccess?.(response?.data || null);
      onClose?.();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to submit feedback');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-xl shadow-xl max-h-[95vh] overflow-y-auto">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Event Feedback</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Rating (0-10)</label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="0"
                max="10"
                step="1"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-24 px-3 py-2 border border-gray-300 rounded-lg"
              />
              <div className="text-amber-500 flex items-center gap-1">
                <Star className="h-4 w-4 fill-current" />
                <span className="text-sm text-gray-700">{rating}/10</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Work Done *</label>
            <textarea
              rows={4}
              value={workDone}
              onChange={(e) => setWorkDone(e.target.value)}
              placeholder="Describe what work you completed during this event"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Problems Noticed</label>
            <textarea
              rows={3}
              value={problemNoticed}
              onChange={(e) => setProblemNoticed(e.target.value)}
              placeholder="Mention any issues you observed"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">What Could Be Improved</label>
            <textarea
              rows={3}
              value={improvements}
              onChange={(e) => setImprovements(e.target.value)}
              placeholder="Suggestions to improve future events"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Work Images</label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setImages(Array.from(e.target.files || []))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
            {previews.length > 0 && (
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {previews.map((p) => (
                  <img key={p.url} src={p.url} alt={p.name} className="w-full h-24 object-cover rounded-lg border border-gray-200" />
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="px-4 py-2 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 disabled:opacity-50">
              {loading ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
