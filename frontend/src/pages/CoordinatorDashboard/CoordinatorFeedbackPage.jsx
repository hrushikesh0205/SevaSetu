import { CheckCircle, Clock } from 'lucide-react';

const DUMMY_FEEDBACK = [
  { id: 1, event: 'Beach Cleanup', volunteer: 'Rahul Sharma', status: 'Pending Verification', hours: 4, tasks: 'Collected 5 bags of trash.' },
  { id: 2, event: 'Tree Plantation', volunteer: 'Amit Kumar', status: 'Verified', hours: 3, tasks: 'Planted 10 saplings along the highway.' },
];

export default function CoordinatorFeedbackPage() {
  return (
    <div className="max-w-6xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <CheckCircle className="h-8 w-8 text-emerald-600" />
          Task Verification
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Review volunteer feedback and verify their completed tasks to award certificates.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {DUMMY_FEEDBACK.map((fb) => (
          <div key={fb.id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6 flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
            <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">{fb.volunteer}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        fb.status === 'Verified' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                        {fb.status}
                    </span>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                    <p><strong>Event:</strong> {fb.event}</p>
                    <p><strong>Hours Claimed:</strong> <span className="flex items-center gap-1 inline-flex"><Clock className="w-3 h-3"/> {fb.hours} hrs</span></p>
                    <p className="mt-2 text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-slate-800 p-3 rounded-xl border border-dashed border-gray-200 dark:border-slate-700">
                        "{fb.tasks}"
                    </p>
                </div>
            </div>
            
            <div className="flex flex-row md:flex-col gap-3 w-full md:w-auto">
                {fb.status === 'Pending Verification' ? (
                    <>
                        <button className="flex-1 px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors">
                            Verify & Approve
                        </button>
                        <button className="flex-1 px-6 py-2 border-2 border-red-200 text-red-600 hover:bg-red-50 font-semibold rounded-lg transition-colors">
                            Reject
                        </button>
                    </>
                ) : (
                    <button disabled className="px-6 py-2 bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-gray-500 font-semibold rounded-lg cursor-not-allowed flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" /> Already Verified
                    </button>
                )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
