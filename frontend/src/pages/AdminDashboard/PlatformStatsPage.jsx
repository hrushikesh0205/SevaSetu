import { BarChart3, Users, CalendarDays, Award } from 'lucide-react';

export default function PlatformStatsPage() {
  return (
    <div className="max-w-6xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <BarChart3 className="h-8 w-8 text-emerald-600" />
          Platform Statistics
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Overview of SevaSetu impact metrics and global usage.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard title="Total Volunteers" value="12,450" icon={Users} trend="+12% this month" />
        <StatCard title="Active Events" value="142" icon={CalendarDays} trend="+5% this week" />
        <StatCard title="Hours Logged" value="104,200" icon={Award} trend="+18% overall" color="text-blue-500" bg="bg-blue-50 dark:bg-blue-900/20" />
        <StatCard title="Verified NGOs" value="84" icon={Users} trend="+2 this month" color="text-purple-500" bg="bg-purple-50 dark:bg-purple-900/20" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6">
            <h3 className="text-lg font-bold mb-4 text-gray-800 dark:text-white">Monthly Active Volunteers</h3>
            <div className="h-64 flex items-center justify-center bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-gray-200 dark:border-slate-700">
                <p className="text-gray-400 italic">Chart visualization placeholder</p>
            </div>
         </div>
         <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6">
            <h3 className="text-lg font-bold mb-4 text-gray-800 dark:text-white">Top Impact Areas</h3>
            <div className="space-y-4">
                <ImpactRow area="Education & Mentoring" percentage={45} />
                <ImpactRow area="Environmental Cleanup" percentage={30} />
                <ImpactRow area="Healthcare Support" percentage={15} />
                <ImpactRow area="Disaster Relief" percentage={10} />
            </div>
         </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, trend, color="text-emerald-500", bg="bg-emerald-50 dark:bg-emerald-900/20" }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6 relative overflow-hidden">
      <div className="relative z-10 flex justify-between items-start">
        <div>
          <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-1">{title}</p>
          <h4 className="text-3xl font-bold text-gray-900 dark:text-white">{value}</h4>
          <p className="text-xs font-medium text-emerald-600 mt-2">{trend}</p>
        </div>
        <div className={`p-3 rounded-xl ${bg}`}>
          <Icon className={`h-6 w-6 ${color}`} />
        </div>
      </div>
    </div>
  );
}

function ImpactRow({ area, percentage }) {
  return (
    <div>
      <div className="flex justify-between text-sm font-semibold mb-1">
        <span className="text-gray-700 dark:text-gray-300">{area}</span>
        <span className="text-gray-500">{percentage}%</span>
      </div>
      <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-2.5">
        <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-2.5 rounded-full" style={{ width: `${percentage}%` }}></div>
      </div>
    </div>
  );
}
