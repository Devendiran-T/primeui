import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  LayoutDashboard,
  LogOut,
  Search,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { PrimeLogo } from '../../components/common/PrimeLogo';
import { adminApi, type AdminUser } from '../../services/adminApi';

type AdminTab = 'dashboard' | 'users' | 'verifications' | 'admins' | 'audit';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<Awaited<ReturnType<typeof adminApi.getOverview>> | null>(null);
  const [users, setUsers] = useState<Array<{
    user_id: string;
    full_name: string;
    email: string | null;
    account_status: string;
    email_verified: boolean;
    phone_verified: boolean;
  }>>([]);
  const [userSearch, setUserSearch] = useState('');
  const [verifications, setVerifications] = useState<Array<{
    user_id: string;
    full_name: string;
    email: string | null;
    status: string;
    notes: string | null;
  }>>([]);
  const [adminsList, setAdminsList] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<Array<{
    id: string;
    admin_id: string | null;
    action_type: string;
    target_ref: string | null;
    result: string;
    created_at: string;
  }>>([]);

  // Status change modal
  const [statusModal, setStatusModal] = useState<{
    userId: string;
    status: 'Active' | 'Suspended' | 'Restricted';
  } | null>(null);
  const [statusReason, setStatusReason] = useState('');

  // Invite admin form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminUser['role']>('Admin');

  const loadData = useCallback(async () => {
    try {
      const meRes = await adminApi.me();
      setAdmin(meRes.admin);

      const [ov, usr, ver, logs] = await Promise.all([
        adminApi.getOverview(),
        adminApi.listUsers({ q: userSearch }),
        adminApi.listVerifications(),
        adminApi.getAuditLogs(),
      ]);
      setOverview(ov);
      setUsers(usr.users);
      setVerifications(ver.verifications);
      setAuditLogs(logs.logs);

      if (meRes.admin.role === 'Super Admin') {
        const adm = await adminApi.listAdministrators();
        setAdminsList(adm.administrators);
      }
    } catch {
      navigate('/control-center/login');
    }
  }, [navigate, userSearch]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleConfirmStatus = async () => {
    if (!statusModal || statusReason.trim().length < 3) {
      setError('A reason (at least 3 characters) is required.');
      return;
    }
    setError(null);
    await adminApi.updateUserStatus(statusModal.userId, statusModal.status, statusReason.trim());
    setStatusModal(null);
    setStatusReason('');
    await loadData();
  };

  const handleLogout = async () => {
    await adminApi.logout();
    navigate('/control-center/login');
  };

  const sidebarItems: Array<{ id: AdminTab; label: string; Icon: React.ComponentType<{ className?: string }>; show: boolean }> = [
    { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard, show: true },
    { id: 'users', label: 'User Management', Icon: Users, show: true },
    { id: 'verifications', label: 'Account Verification', Icon: ShieldCheck, show: true },
    { id: 'admins', label: 'Administrators & Roles', Icon: UserCog, show: admin?.role === 'Super Admin' },
    { id: 'audit', label: 'Audit Logs', Icon: FileText, show: true },
  ];

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#03020A] text-white">
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#9B46FF]/25 bg-[#080412] p-4 lg:flex">
        <div>
          <div className="flex items-center gap-2.5 px-2 py-2">
            <PrimeLogo size={30} />
            <div>
              <p className="font-display text-xs font-bold tracking-widest text-white uppercase">
                CONTROL CENTER
              </p>
              <p className="text-[10px] text-[#D79EFF]">{admin?.role}</p>
            </div>
          </div>

          <nav className="mt-6 space-y-1">
            {sidebarItems.filter((i) => i.show).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                  tab === id
                    ? 'border border-[#B44CFF]/70 bg-[#8B20FF]/25 text-white'
                    : 'text-[#C9B8E8] hover:bg-white/5'
                }`}
              >
                <Icon className="h-4 w-4 text-[#B44CFF]" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-300"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </aside>

      <main className="mx-auto w-full max-w-[1360px] flex-1 space-y-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <h1 className="font-display text-lg font-bold tracking-wider text-white uppercase">
            {sidebarItems.find((i) => i.id === tab)?.label}
          </h1>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/control-center/reviews')}
              className="rounded-lg border border-[#9B46FF]/40 bg-[#8B20FF]/20 px-3 py-1.5 text-xs font-semibold text-[#E5D3FF] hover:bg-[#8B20FF]/35"
            >
              Reviews Moderation
            </button>
            <span className="text-xs text-[#A996CC]">{admin?.email}</span>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/45 bg-rose-500/15 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {tab === 'dashboard' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              {[
                { label: 'Total Users', value: overview.total_users },
                { label: 'Active Users', value: overview.active_users },
                { label: 'Suspended Users', value: overview.suspended_users },
                { label: 'Pending Verifications', value: overview.pending_verifications },
                { label: 'Open Support Tickets', value: overview.open_support_tickets },
              ].map((s) => (
                <div key={s.label} className="feature-card-surface rounded-2xl p-4">
                  <p className="text-[10px] text-[#A996CC] uppercase">{s.label}</p>
                  <p className="font-display mt-2 text-2xl font-bold text-white">{s.value}</p>
                </div>
              ))}
            </div>

            <div className="feature-card-surface rounded-2xl p-5">
              <h2 className="font-display text-xs font-bold text-white uppercase">
                Recent Administrative Activity
              </h2>
              <div className="mt-3 space-y-2 text-xs">
                {overview.recent_admin_activity.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap justify-between gap-2 rounded-xl border border-white/10 bg-[#080412]/80 px-3 py-2"
                  >
                    <span className="font-semibold text-[#D79EFF]">{log.action_type}</span>
                    <span className="text-[#A996CC]">{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="feature-card-surface space-y-4 rounded-2xl p-5">
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by user ID, name, or email..."
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] py-2 pr-3 pl-9 text-xs text-white"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] text-[#A996CC] uppercase">
                    <th className="py-2 pr-3">User ID</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map((u) => (
                    <tr key={u.user_id}>
                      <td className="py-2.5 pr-3 font-mono text-[11px]">{u.user_id}</td>
                      <td className="py-2.5 pr-3 text-white">{u.full_name || '—'}</td>
                      <td className="py-2.5 pr-3">{u.email || '—'}</td>
                      <td className="py-2.5 pr-3">{u.account_status}</td>
                      <td className="py-2.5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setStatusModal({ userId: u.user_id, status: 'Active' })}
                          className="rounded-lg bg-emerald-600/30 px-2 py-1 text-[10px] text-emerald-200"
                        >
                          Activate
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusModal({ userId: u.user_id, status: 'Suspended' })}
                          className="rounded-lg bg-rose-600/30 px-2 py-1 text-[10px] text-rose-200"
                        >
                          Suspend
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'verifications' && (
          <div className="feature-card-surface space-y-2.5 rounded-2xl p-5">
            {verifications.length === 0 ? (
              <p className="text-xs text-[#A996CC]">No verification records available.</p>
            ) : (
              verifications.map((v) => (
                <div
                  key={v.user_id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#080412]/80 p-3.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">{v.full_name || v.user_id}</p>
                    <p className="text-[#A996CC]">{v.notes}</p>
                  </div>
                  <span className="rounded-full bg-[#8B20FF]/25 px-3 py-0.5 text-[10px] font-bold text-[#D79EFF] uppercase">
                    {v.status}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'admins' && admin?.role === 'Super Admin' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!inviteEmail.trim()) return;
                await adminApi.inviteAdministrator(inviteEmail.trim(), inviteRole);
                setInviteEmail('');
                await loadData();
              }}
              className="feature-card-surface flex flex-wrap gap-3 rounded-2xl p-5"
            >
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="New admin email"
                className="flex-1 rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as AdminUser['role'])}
                className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
              >
                <option value="Admin">Admin</option>
                <option value="Support Admin">Support Admin</option>
                <option value="Finance Admin">Finance Admin</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-[#8B20FF] px-4 py-2 text-xs font-semibold text-white uppercase"
              >
                Invite Admin
              </button>
            </form>

            <div className="feature-card-surface space-y-2 rounded-2xl p-5">
              {adminsList.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#080412]/80 p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">{a.email}</p>
                    <p className="text-[#D79EFF]">{a.role}</p>
                  </div>
                  <span className="text-[#A996CC]">
                    {a.is_active ? 'Active' : 'Disabled'}
                    {a.is_initial_super_admin ? ' · Initial Super Admin' : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="feature-card-surface space-y-2 rounded-2xl p-5 text-xs">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap justify-between gap-2 rounded-xl border border-white/10 bg-[#080412]/80 px-3 py-2"
              >
                <div>
                  <span className="font-bold text-[#D79EFF]">{log.action_type}</span>
                  <span className="ml-2 text-[#C9B8E8]">{log.target_ref}</span>
                </div>
                <div className="text-[#A996CC]">
                  <span className="mr-3 uppercase">{log.result}</span>
                  <span>{new Date(log.created_at).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {statusModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="feature-card-surface w-full max-w-md space-y-4 rounded-2xl p-6">
            <h2 className="font-display text-sm font-bold text-white uppercase">
              Confirm Account Status: {statusModal.status}
            </h2>
            <textarea
              rows={3}
              value={statusReason}
              onChange={(e) => setStatusReason(e.target.value)}
              placeholder="Enter required reason for this status change..."
              className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStatusModal(null)}
                className="rounded-full border border-white/15 px-4 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmStatus()}
                className="rounded-full bg-[#8B20FF] px-4 py-1.5 text-xs font-semibold text-white uppercase"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
