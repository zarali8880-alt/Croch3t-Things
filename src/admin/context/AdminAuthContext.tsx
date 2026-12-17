import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminFetch } from '../api/adminFetch';

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  roleSlug: string;
  roleName: string;
  permissions: string[];
  totpEnabled: boolean;
}

interface AdminAuthContextValue {
  loading: boolean;
  needsSetup: boolean;
  admin: AdminUser | null;
  hasPermission: (key: string) => boolean;
  refreshAuth: () => Promise<void>;
  login: (email: string, password: string, totpCode?: string) => Promise<{ requiresTotp?: boolean }>;
  setupOwner: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [admin, setAdmin] = useState<AdminUser | null>(null);

  const refreshAuth = useCallback(async () => {
    setLoading(true);
    try {
      const status = await adminFetch<{ needsSetup: boolean }>('/api/admin/auth/setup-status');
      setNeedsSetup(status.needsSetup);
      if (status.needsSetup) {
        setAdmin(null);
      } else {
        try {
          const me = await adminFetch<{ admin: AdminUser }>('/api/admin/auth/me');
          setAdmin(me.admin);
        } catch {
          setAdmin(null);
        }
      }
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const hasPermission = useCallback(
    (key: string) => {
      if (!admin) return false;
      if (admin.roleSlug === 'super_admin') return true;
      return admin.permissions.includes(key);
    },
    [admin]
  );

  const login = async (email: string, password: string, totpCode?: string) => {
    const res = await adminFetch<AdminUser & { requiresTotp?: boolean }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, totpCode }),
    });
    if (res.requiresTotp) return { requiresTotp: true };
    setAdmin(res);
    setNeedsSetup(false);
    return {};
  };

  const setupOwner = async (fullName: string, email: string, password: string) => {
    await adminFetch('/api/admin/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    });
    await refreshAuth();
  };

  const logout = async () => {
    try {
      await adminFetch('/api/admin/auth/logout', { method: 'POST' });
    } finally {
      setAdmin(null);
    }
  };

  return (
    <AdminAuthContext.Provider
      value={{ loading, needsSetup, admin, hasPermission, refreshAuth, login, setupOwner, logout }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = (): AdminAuthContextValue => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
};
