import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { AdminLayout } from './AdminLayout';

export const AdminGuard: React.FC<{ perm?: string; children: React.ReactNode }> = ({
  perm,
  children,
}) => {
  const { loading, admin, hasPermission } = useAdminAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8EDE3] flex items-center justify-center text-sm text-[#48270F]">
        Verifying session...
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  if (perm && !hasPermission(perm)) {
    return (
      <AdminLayout title="Access Denied">
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-10 text-center space-y-2 max-w-lg mx-auto mt-8">
          <h2 className="font-display text-2xl font-semibold text-[#48270F]">
            Insufficient Permissions
          </h2>
          <p className="text-sm text-[#493426]/80">
            Your current role ({admin.roleName}) does not have permission (<code>{perm}</code>) to access this module.
          </p>
        </div>
      </AdminLayout>
    );
  }

  return <>{children}</>;
};
