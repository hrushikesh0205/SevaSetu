import { User, ShieldCheck, Mail, Calendar } from 'lucide-react';

const DUMMY_USERS = [
  { id: 1, name: 'Rahul Sharma', email: 'rahul@example.com', role: 'volunteer', joined: '2025-01-15', status: 'Active' },
  { id: 2, name: 'Priya Patel', email: 'priya@example.com', role: 'coordinator', joined: '2024-11-02', status: 'Active' },
  { id: 3, name: 'Amit Kumar', email: 'amit@example.com', role: 'volunteer', joined: '2025-02-28', status: 'Inactive' },
  { id: 4, name: 'Green Earth NGO', email: 'contact@greenearth.org', role: 'ngo', joined: '2024-05-10', status: 'Verified' },
];

export default function ManageUsersPage() {
  return (
    <div className="max-w-6xl mx-auto py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <User className="h-8 w-8 text-emerald-600" />
            Manage Users
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">View and manage all registered users, coordinators, and NGOs.</p>
        </div>
        <div className="w-full sm:w-auto flex gap-3">
            <input 
                type="text" 
                placeholder="Search users..." 
                className="w-full sm:w-auto px-4 py-2 border border-gray-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none dark:bg-slate-800"
            />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800 text-sm font-semibold text-gray-600 dark:text-gray-300">
                <th className="py-4 px-6">Name</th>
                <th className="py-4 px-6">Role</th>
                <th className="py-4 px-6">Joined Date</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {DUMMY_USERS.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/20 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-sm">
                            {user.name.charAt(0)}
                        </div>
                        <div>
                            <p className="font-semibold text-gray-900 dark:text-white">{user.name}</p>
                            <p className="text-xs text-gray-500 flex items-center gap-1"><Mail className="w-3 h-3"/> {user.email}</p>
                        </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                        user.role === 'ngo' ? 'bg-teal-100 text-teal-700' :
                        user.role === 'coordinator' ? 'bg-blue-100 text-blue-700' :
                        'bg-emerald-100 text-emerald-700'
                    }`}>
                        {user.role}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    {user.joined}
                  </td>
                  <td className="py-4 px-6">
                     <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        user.status === 'Active' || user.status === 'Verified' ? 'text-emerald-700 bg-emerald-50' : 'text-gray-600 bg-gray-100'
                     }`}>
                        {user.status === 'Verified' && <ShieldCheck className="w-3 h-3" />}
                        {user.status}
                     </span>
                  </td>
                  <td className="py-4 px-6 text-right space-x-2">
                    <button className="text-sm font-semibold text-emerald-600 hover:text-emerald-800">Edit</button>
                    <button className="text-sm font-semibold text-red-600 hover:text-red-800">Ban</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
