import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { siteConfig } from '../../config/siteConfig';
import { useAdminAuth } from '../context/AdminAuthContext';

export const AdminLoginPage: React.FC = () => {
  const { loading, needsSetup, admin, login, setupOwner } = useAdminAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requiresTotp, setRequiresTotp] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8EDE3] flex items-center justify-center text-sm text-[#48270F]">
        Loading Croch3t Things Admin...
      </div>
    );
  }

  if (admin) return <Navigate to="/admin" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (needsSetup) {
        await setupOwner(fullName, email, password);
        navigate('/admin');
      } else {
        const res = await login(email, password, requiresTotp ? totpCode : undefined);
        if (res.requiresTotp) {
          setRequiresTotp(true);
        } else {
          navigate('/admin');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F8EDE3] via-[#F2E2D2] to-[#EAD2BD] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#FFFCF8] border border-[#E2CBB6] p-7 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <img
            src={siteConfig.brand.logoPath}
            alt="Croch3t Things"
            className="h-16 w-auto mx-auto object-contain mix-blend-multiply"
          />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F8EDE3] border border-[#DFC2A9] px-3 py-1 text-[11px] font-semibold text-[#713B13]">
            {needsSetup ? <ShieldCheck className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{needsSetup ? 'One-Time Owner Setup' : 'Authorized Admin Access'}</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#48270F]">
            {needsSetup ? 'Create Store Owner Account' : 'Croch3t Things Admin'}
          </h1>
          <p className="text-xs text-[#493426]/80">
            {needsSetup
              ? 'No admin account exists yet. Create your initial Super Admin account—this setup locks permanently once completed.'
              : 'Sign in with your authorized store staff credentials.'}
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {needsSetup && (
            <div>
              <label htmlFor="admin-name" className="block text-xs font-semibold text-[#48270F] mb-1">
                Owner Full Name *
              </label>
              <input
                id="admin-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
              />
            </div>
          )}

          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-[#48270F] mb-1">
              Email Address *
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold text-[#48270F] mb-1">
              Password * {needsSetup && <span className="font-normal text-[#713B13]">(min 8 chars)</span>}
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={needsSetup ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3.5 py-2.5 text-sm text-[#48270F]"
            />
          </div>

          {requiresTotp && (
            <div>
              <label htmlFor="admin-totp" className="block text-xs font-semibold text-[#48270F] mb-1">
                2FA Authenticator Code *
              </label>
              <input
                id="admin-totp"
                type="text"
                inputMode="numeric"
                required
                placeholder="6-digit code"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className="w-full rounded-xl bg-[#F8EDE3]/50 border border-[#713B13] px-3.5 py-2.5 text-sm text-[#48270F]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#48270F] hover:bg-[#713B13] disabled:opacity-60 text-[#FFFCF8] py-3 text-sm font-medium transition-colors cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : needsSetup
              ? 'Create Owner Account & Enter Admin'
              : 'Sign In'}
          </button>
        </form>

        <div className="text-center">
          <Link to="/" className="text-xs text-[#713B13] hover:underline">
            ← Return to Customer Storefront
          </Link>
        </div>
      </div>
    </div>
  );
};
