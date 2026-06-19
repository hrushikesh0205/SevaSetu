import { Bell, CheckCircle2, AlertTriangle, Info, Clock } from 'lucide-react';

const DUMMY_NOTIFICATIONS = [
  { id: 1, type: 'success', title: 'Task Verified', message: 'Your task for Beach Cleanup was successfully verified by the coordinator.', time: '2 hours ago', read: false },
  { id: 2, type: 'warning', title: 'Upcoming Event', message: 'Reminder: Tree Plantation Drive starts tomorrow at 8:00 AM.', time: '5 hours ago', read: false },
  { id: 3, type: 'info', title: 'New Certificate', message: 'You have received a new certificate for the River Cleaning event.', time: '1 day ago', read: true },
  { id: 4, type: 'info', title: 'Welcome to SevaSetu', message: 'Thank you for joining our platform. Start exploring events to volunteer!', time: '3 days ago', read: true },
];

export default function NotificationsPage() {
  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <Bell className="h-8 w-8 text-emerald-600" />
            Notifications
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Stay updated with your latest alerts and messages.</p>
        </div>
        <button className="px-4 py-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors">
          Mark all as read
        </button>
      </div>

      <div className="space-y-4">
        {DUMMY_NOTIFICATIONS.map((notif) => (
          <div key={notif.id} className={`flex items-start gap-4 p-5 rounded-2xl border transition-colors ${
            notif.read ? 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800' : 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800/30'
          }`}>
            <div className="shrink-0 mt-1">
              {notif.type === 'success' && <CheckCircle2 className="h-6 w-6 text-emerald-500" />}
              {notif.type === 'warning' && <AlertTriangle className="h-6 w-6 text-amber-500" />}
              {notif.type === 'info' && <Info className="h-6 w-6 text-blue-500" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                <h3 className={`font-semibold text-base ${notif.read ? 'text-gray-800 dark:text-gray-200' : 'text-gray-900 dark:text-white'}`}>
                  {notif.title}
                </h3>
                <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  <Clock className="h-3 w-3" />
                  {notif.time}
                </span>
              </div>
              <p className={`text-sm ${notif.read ? 'text-gray-500 dark:text-gray-400' : 'text-gray-600 dark:text-gray-300'}`}>
                {notif.message}
              </p>
            </div>
            {!notif.read && (
              <div className="shrink-0 w-2.5 h-2.5 rounded-full bg-emerald-500 mt-2"></div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
