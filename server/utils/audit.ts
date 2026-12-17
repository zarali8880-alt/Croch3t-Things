import type { Request } from 'express';
import { db } from '../db/database.js';

interface AuditParams {
  adminUserId?: number | null;
  adminEmail?: string | null;
  actionType: string;
  module: string;
  recordId?: string | number | null;
  previousValue?: unknown;
  updatedValue?: unknown;
  req?: Request;
}

export async function logAdminActivity(params: AuditParams): Promise<void> {
  const ip = params.req?.ip || params.req?.socket?.remoteAddress || '';
  const ua = params.req?.headers['user-agent'] || '';

  await db.run(
    `INSERT INTO admin_activity_logs
     (admin_user_id, admin_email, action_type, module, record_id, previous_value, updated_value, ip_address, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    params.adminUserId ?? null,
    params.adminEmail ?? null,
    params.actionType,
    params.module,
    params.recordId !== undefined && params.recordId !== null ? String(params.recordId) : null,
    params.previousValue !== undefined ? JSON.stringify(params.previousValue) : null,
    params.updatedValue !== undefined ? JSON.stringify(params.updatedValue) : null,
    ip,
    ua
  );
}

export async function createAdminNotification(params: {
  type: string;
  title: string;
  message: string;
  linkUrl?: string;
}): Promise<void> {
  await db.run(
    `INSERT INTO notifications (type, title, message, link_url) VALUES (?, ?, ?, ?)`,
    params.type,
    params.title,
    params.message,
    params.linkUrl ?? ''
  );
}
