import React, { useEffect, useState } from 'react';
import { Database, Download, KeyRound, ShieldCheck } from 'lucide-react';
import { useStorefront } from '../../context/StorefrontContext';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';
import { useAdminAuth } from '../context/AdminAuthContext';

export const AdminSettingsPage: React.FC = () => {
  const { admin, hasPermission, refreshAuth } = useAdminAuth();
  const { refresh: refreshStorefront } = useStorefront();

  const [general, setGeneral] = useState<Record<string, string>>({});
  const [contact, setContact] = useState<Record<string, string>>({});
  const [seo, setSeo] = useState<Record<string, string>>({});
  const [notificationsCfg, setNotificationsCfg] = useState<Record<string, unknown>>({});

  const [backups, setBackups] = useState<Array<Record<string, unknown>>>([]);
  const [dbPath, setDbPath] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [totpSecret, setTotpSecret] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [msg, setMsg] = useState('');

  const canBackups = hasPermission('backups.manage');

  const load = async () => {
    const res = await adminFetch<{ settings: Record<string, Record<string, unknown>> }>('/api/admin/settings');
    setGeneral((res.settings.general as Record<string, string>) || {});
    setContact((res.settings.contact as Record<string, string>) || {});
    setSeo((res.settings.seo as Record<string, string>) || {});
    setNotificationsCfg(res.settings.notifications || {});

    if (canBackups) {
      const bRes = await adminFetch<{ backups: Array<Record<string, unknown>>; dbPath: string }>('/api/admin/backups');
      setBackups(bRes.backups);
      setDbPath(bRes.dbPath);
    }
  };

  useEffect(() => {
    void load();
  }, [canBackups]);

  const saveSection = async (key: string, payload: unknown) => {
    await adminFetch(`/api/admin/settings/${key}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setMsg(`Saved "${key}" settings and synchronized with live storefront.`);
    await refreshStorefront();
  };

  const triggerBackup = async () => {
    setMsg('');
    const res = await adminFetch<{ fileName: string; sizeBytes: number }>('/api/admin/backups', {
      method: 'POST',
    });
    setMsg(`Database backup created: ${res.fileName} (${Math.round(res.sizeBytes / 1024)} KB)`);
    await load();
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await adminFetch('/api/admin/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setMsg('Password updated successfully.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to update password');
    }
  };

  const startTotp = async () => {
    const res = await adminFetch<{ secret: string }>('/api/admin/auth/totp/setup', { method: 'POST' });
    setTotpSecret(res.secret);
  };

  const enableTotp = async () => {
    try {
      await adminFetch('/api/admin/auth/totp/enable', {
        method: 'POST',
        body: JSON.stringify({ code: totpCode }),
      });
      setTotpSecret('');
      setTotpCode('');
      setMsg('Two-Factor Authentication (2FA) enabled.');
      await refreshAuth();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Invalid TOTP code');
    }
  };

  return (
    <AdminLayout title="Business Settings, Security & Backups">
      {msg && (
        <div className="mb-4 rounded-xl bg-[#F2E0D0] border border-[#DEC1A7] px-4 py-2.5 text-xs text-[#48270F]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Settings */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">General Store Settings</h2>
          <input value={general.businessName || ''} onChange={(e) => setGeneral((p) => ({ ...p, businessName: e.target.value }))} placeholder="Business Name" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <input value={general.taglineEn || ''} onChange={(e) => setGeneral((p) => ({ ...p, taglineEn: e.target.value }))} placeholder="Tagline (EN)" className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <input value={general.orderIdPrefix || ''} onChange={(e) => setGeneral((p) => ({ ...p, orderIdPrefix: e.target.value }))} placeholder="Order Prefix (CT-)" className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          </div>
          <input value={general.locationEn || ''} onChange={(e) => setGeneral((p) => ({ ...p, locationEn: e.target.value }))} placeholder="Location" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <button type="button" onClick={() => void saveSection('general', general)} className="rounded-full bg-[#48270F] text-[#FFFCF8] px-5 py-2 text-xs font-medium cursor-pointer">
            Save General Settings
          </button>
        </div>

        {/* Contact & WhatsApp Settings */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">Contact & Channels</h2>
          <input value={contact.facebookUrl || ''} onChange={(e) => setContact((p) => ({ ...p, facebookUrl: e.target.value }))} placeholder="Facebook Page URL" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <input value={contact.whatsappNumber || ''} onChange={(e) => setContact((p) => ({ ...p, whatsappNumber: e.target.value }))} placeholder="WhatsApp (e.g. 8801XXXXXXXXX)" className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <input value={contact.businessEmail || ''} onChange={(e) => setContact((p) => ({ ...p, businessEmail: e.target.value }))} placeholder="Business Email" className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          </div>
          <input value={contact.instagramUrl || ''} onChange={(e) => setContact((p) => ({ ...p, instagramUrl: e.target.value }))} placeholder="Instagram URL (optional)" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <input value={contact.businessHoursEn || ''} onChange={(e) => setContact((p) => ({ ...p, businessHoursEn: e.target.value }))} placeholder="Business Hours" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <button type="button" onClick={() => void saveSection('contact', contact)} className="rounded-full bg-[#48270F] text-[#FFFCF8] px-5 py-2 text-xs font-medium cursor-pointer">
            Save Contact Settings
          </button>
        </div>

        {/* SEO & Notification Templates */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">SEO & Notification Templates</h2>
          <input value={seo.defaultTitle || ''} onChange={(e) => setSeo((p) => ({ ...p, defaultTitle: e.target.value }))} placeholder="Default SEO Title" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <textarea rows={2} value={seo.defaultDescription || ''} onChange={(e) => setSeo((p) => ({ ...p, defaultDescription: e.target.value }))} placeholder="Default Meta Description" className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <button type="button" onClick={() => void saveSection('seo', seo)} className="rounded-full bg-[#713B13] text-[#FFFCF8] px-4 py-1.5 text-xs cursor-pointer">
            Save SEO Settings
          </button>

          <div className="border-t border-[#EAD2BD] pt-3 text-xs space-y-1">
            <p className="font-semibold text-[#48270F]">Automated Customer Notifications Status</p>
            <p className="text-[#493426]/80">
              Email / SMS / WhatsApp Business API providers are currently unconfigured (manual chat links remain active). Add provider credentials in server environment variables before enabling automated dispatch.
            </p>
            <p className="text-[11px] font-mono bg-[#F8EDE3] p-2 rounded-lg">
              {JSON.stringify(notificationsCfg.templates || {})}
            </p>
          </div>
        </div>

        {/* Account Security (Change Password & 2FA) */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#48270F] inline-flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#713B13]" /> Account Security ({admin?.email})
          </h2>

          <form onSubmit={handlePasswordChange} className="space-y-2">
            <input type="password" required placeholder="Current Password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <input type="password" required minLength={8} placeholder="New Password (min 8 chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <button type="submit" className="rounded-full bg-[#48270F] text-[#FFFCF8] px-4 py-1.5 text-xs cursor-pointer">
              Change Password
            </button>
          </form>

          <div className="border-t border-[#EAD2BD] pt-3 space-y-2 text-xs">
            <p className="font-semibold text-[#48270F] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#713B13]" />
              Two-Factor Authentication (TOTP): {admin?.totpEnabled ? 'Enabled' : 'Disabled'}
            </p>
            {!admin?.totpEnabled && !totpSecret && (
              <button type="button" onClick={() => void startTotp()} className="block rounded-full border border-[#713B13] text-[#713B13] px-4 py-1.5 text-xs cursor-pointer">
                Set Up 2FA Authenticator
              </button>
            )}
            {totpSecret && (
              <div className="bg-[#F8EDE3] p-3 rounded-xl space-y-2">
                <p>Add this Base32 secret to Google Authenticator / Authy: <code className="font-bold">{totpSecret}</code></p>
                <div className="flex gap-2">
                  <input placeholder="6-digit code" value={totpCode} onChange={(e) => setTotpCode(e.target.value)} className="rounded border border-[#DFC2A9] bg-[#FFFCF8] px-2.5 py-1 text-xs" />
                  <button type="button" onClick={() => void enableTotp()} className="rounded bg-[#713B13] text-[#FFFCF8] px-3 py-1 text-xs cursor-pointer">
                    Verify & Enable
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Database Backup & Recovery (Super Admin Only) */}
      {canBackups && (
        <div className="mt-6 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-4 boutique-shadow">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#48270F] inline-flex items-center gap-2">
                <Database className="w-4 h-4 text-[#713B13]" /> Database Backup & Recovery
              </h2>
              <p className="text-xs text-[#493426]/80">Active SQLite Database: <code>{dbPath}</code></p>
            </div>
            <button type="button" onClick={() => void triggerBackup()} className="rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] px-5 py-2 text-xs font-medium cursor-pointer">
              Create SQLite Backup Now
            </button>
          </div>

          <div className="space-y-2">
            {backups.length === 0 ? (
              <p className="text-xs text-[#493426]/70">No manual backups created yet.</p>
            ) : (
              backups.map((b) => (
                <div key={String(b.id)} className="flex items-center justify-between rounded-xl bg-[#F8EDE3]/60 px-3.5 py-2 text-xs">
                  <div>
                    <p className="font-mono font-semibold text-[#48270F]">{String(b.file_name)}</p>
                    <p className="text-[11px] text-[#493426]/75">
                      {Math.round(Number(b.file_size_bytes) / 1024)} KB • {String(b.created_at)}
                    </p>
                  </div>
                  <a
                    href={`/api/admin/backups/${encodeURIComponent(String(b.file_name))}/download`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#48270F] text-[#FFFCF8] px-3 py-1.5 text-[11px]"
                  >
                    <Download className="w-3 h-3" /> Download
                  </a>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
