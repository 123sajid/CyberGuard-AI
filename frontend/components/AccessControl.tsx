'use client';

import { useState, useEffect } from 'react';

export default function AccessControl() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/auth/users', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        setUsers(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId: number, newRole: string) => {
    try {
      const res = await fetch(`http://localhost:8000/api/auth/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({ role: newRole })
      });
      
      if (res.ok) {
        fetchUsers(); // Refresh list after success
      } else {
        const error = await res.json();
        alert(error.detail || 'Failed to update user role. Are you a Global Admin?');
      }
    } catch (e) {
      alert('Network error while updating role.');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">Access Control (RBAC)</h1>
          <p className="text-slate-400">Manage tenant users, API keys, and specialized role permissions here.</p>
        </div>
        <button className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition font-semibold text-sm">
          + Invite User
        </button>
      </header>

      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-400 animate-pulse">Loading access control policies...</div>
        ) : (
          <table className="w-full text-sm text-left border-collapse">
            <thead className="text-xs text-slate-400 bg-slate-800/80 uppercase">
              <tr>
                <th className="px-6 py-4">User Details</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Role Management</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {users.map(user => (
                <tr key={user.id} className="hover:bg-slate-800/30 transition">
                  <td className="px-6 py-4">
                    <div className="font-bold text-white flex items-center">
                      <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 mr-3 flex items-center justify-center text-xs">
                        {user.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        {user.full_name}
                        <div className="text-xs text-slate-500 font-normal mt-0.5">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${user.is_active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                      {user.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <select 
                      value={user.role} 
                      onChange={(e) => handleRoleChange(user.id, e.target.value)}
                      className={`text-xs font-bold px-3 py-1.5 rounded outline-none border transition-colors ${
                        user.role === 'admin' 
                          ? 'bg-rose-500/20 text-rose-400 border-rose-500/30 cursor-pointer' 
                          : 'bg-sky-500/20 text-sky-400 border-sky-500/30 cursor-pointer hover:bg-sky-500/30'
                      }`}
                    >
                      <option value="admin" className="bg-slate-900 text-white">Global Admin</option>
                      <option value="analyst" className="bg-slate-900 text-white">Tier 1 Analyst</option>
                      <option value="viewer" className="bg-slate-900 text-white">Viewer</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-8 glass-panel p-6 border-l-2 border-orange-500 bg-orange-500/5">
        <h3 className="font-bold text-orange-400 mb-2">Pending Feature Approval</h3>
        <p className="text-sm text-slate-400 max-w-2xl">
          Role-Based Access Control enforcing "Two-Tier Mitigation Approval" is currently in development. Once active, Junior Analysts will be able to initiate 1-Click mitigation tasks, but the SOAR firewall rules will require a Senior Admin's approval to execute.
        </p>
      </div>
    </div>
  );
}
