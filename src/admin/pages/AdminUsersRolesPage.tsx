import React, { useEffect, useState } from 'react';
import { Shield, UserPlus } from 'lucide-react';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';

export const AdminUsersRolesPage: React.FC = () => {
  const [users, setUsers] = useState<Array<Record<string, unknown>>>([]);
  const [roles, setRoles] = useState<Array<{ id: number; slug: string; name: string; description: string }>>([]);
  const [permissions, setPermissions] = useState<Array<{ id: number; key: string; module: string }>>([]);
  const [rolePerms, setRolePerms] = useState<Array<{ role_id: number; permission_id: number }>>([]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState(2);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await adminFetch<{
      users: Array<Record<string, unknown>>;
      roles: Array<{ id: number; slug: string; name: string; description: string }>;
      permissions: Array<{ id: number; key: string; module: string }>;
      rolePermissions: Array<{ role_id: number; permission_id: number }>;
    }>('/api/admin/users');
    setUsers(res.users);
    setRoles(res.roles);
    setPermissions(res.permissions);
    setRolePerms(res.rolePermissions);
  };

  useEffect(() => {
    void load();
  }, []);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await adminFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password, roleId }),
      });
      setFullName('');
      setEmail('');
      setPassword('');
      setMsg('New admin staff account created.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to create admin user');
    }
  };

  const toggleActive = async (id: number, current: number) => {
    try {
      await adminFetch(`/api/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !current }),
      });
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const changeRole = async (id: number, nextRoleId: number) => {
    await adminFetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ roleId: nextRoleId }),
    });
    setMsg('Admin role updated.');
    await load();
  };

  return (
    <AdminLayout title="Admin Users & Roles">
      {msg && (
        <div className="mb-4 rounded-xl bg-[#F2E0D0] border border-[#DEC1A7] px-4 py-2.5 text-xs text-[#48270F]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <form onSubmit={createUser} className="lg:col-span-4 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3 h-fit boutique-shadow">
          <h2 className="font-display text-xl font-semibold text-[#48270F] inline-flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#713B13]" /> Add Admin User
          </h2>
          <input required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <input type="email" required placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <input type="password" required minLength={8} placeholder="Password (min 8 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <select value={roleId} onChange={(e) => setRoleId(Number(e.target.value))} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs">
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <button type="submit" className="w-full rounded-full bg-[#48270F] text-[#FFFCF8] py-2.5 text-xs font-medium cursor-pointer">
            Create Privileged Account
          </button>
        </form>

        <div className="lg:col-span-8 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F8EDE3]">
              <tr>
                <th className="p-3">Staff Member</th>
                <th className="p-3">Role</th>
                <th className="p-3">2FA</th>
                <th className="p-3">Last Login</th>
                <th className="p-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAD2BD]">
              {users.map((u) => (
                <tr key={String(u.id)}>
                  <td className="p-3">
                    <p className="font-semibold text-[#48270F]">{String(u.full_name)}</p>
                    <p className="text-[11px] text-[#493426]/75">{String(u.email)}</p>
                  </td>
                  <td className="p-3">
                    <select
                      value={Number(u.role_id)}
                      onChange={(e) => void changeRole(Number(u.id), Number(e.target.value))}
                      className="rounded-lg bg-[#F8EDE3] border border-[#DFC2A9] px-2 py-1 text-xs"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">{u.totp_enabled ? 'Enabled' : 'Off'}</td>
                  <td className="p-3 text-xs">{String(u.last_login_at || 'Never')}</td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => void toggleActive(Number(u.id), Number(u.is_active))}
                      className={`px-2.5 py-1 rounded-full text-[11px] cursor-pointer ${
                        u.is_active ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'
                      }`}
                    >
                      {u.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Roles & Permissions Reference */}
      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3 boutique-shadow">
        <h2 className="font-display text-xl font-semibold text-[#48270F] inline-flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#713B13]" /> Role Permission Matrix ({roles.length} System Roles)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {roles.map((r) => {
            const pIds = new Set(rolePerms.filter((rp) => rp.role_id === r.id).map((rp) => rp.permission_id));
            const permKeys = permissions.filter((p) => pIds.has(p.id)).map((p) => p.key);
            return (
              <div key={r.id} className="rounded-xl bg-[#F8EDE3]/60 border border-[#DFC2A9] p-3.5 text-xs space-y-1.5">
                <p className="font-semibold text-[#48270F]">{r.name}</p>
                <p className="text-[11px] text-[#493426]/80">{r.description}</p>
                <p className="text-[10px] text-[#713B13]">
                  {permKeys.length} permission(s): {permKeys.slice(0, 6).join(', ')}
                  {permKeys.length > 6 ? '...' : ''}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </AdminLayout>
  );
};
