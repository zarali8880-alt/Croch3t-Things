import type { NextFunction, Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { db } from '../db/database.js';
import { hashToken } from '../utils/crypto.js';

export const SESSION_COOKIE_NAME = 'croch3t_admin_session';

export interface AuthenticatedAdmin {
  id: number;
  fullName: string;
  email: string;
  roleSlug: string;
  roleName: string;
  permissions: string[];
  totpEnabled: boolean;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthenticatedAdmin;
    }
  }
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
});

export async function requireAdminAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (!token || typeof token !== 'string') {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const tokenHash = hashToken(token);
    const sessionRow = await db.get<{
      session_id: string;
      expires_at: string;
      revoked_at: string | null;
      user_id: number;
      full_name: string;
      email: string;
      is_active: number;
      totp_enabled: number;
      role_id: number;
      role_slug: string;
      role_name: string;
    }>(
      `SELECT s.id AS session_id, s.expires_at, s.revoked_at,
              u.id AS user_id, u.full_name, u.email, u.is_active, u.totp_enabled,
              r.id AS role_id, r.slug AS role_slug, r.name AS role_name
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.admin_user_id
       JOIN roles r ON r.id = u.role_id
       WHERE s.token_hash = ?`,
      tokenHash
    );

    if (!sessionRow || sessionRow.revoked_at || !sessionRow.is_active) {
      res.status(401).json({ error: 'Invalid or expired session' });
      return;
    }

    if (new Date(sessionRow.expires_at).getTime() <= Date.now()) {
      res.status(401).json({ error: 'Session expired' });
      return;
    }

    const permRows = await db.all<{ key: string }>(
      `SELECT p.key
       FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
       WHERE rp.role_id = ?`,
      sessionRow.role_id
    );

    req.admin = {
      id: Number(sessionRow.user_id),
      fullName: sessionRow.full_name,
      email: sessionRow.email,
      roleSlug: sessionRow.role_slug,
      roleName: sessionRow.role_name,
      permissions: permRows.map((p) => p.key),
      totpEnabled: Boolean(sessionRow.totp_enabled),
      sessionId: sessionRow.session_id,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requirePermission(...requiredKeys: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.admin) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (req.admin.roleSlug === 'super_admin') {
      next();
      return;
    }
    const hasAll = requiredKeys.every((k) => req.admin!.permissions.includes(k));
    if (!hasAll) {
      res.status(403).json({
        error: 'Forbidden: insufficient permissions',
        required: requiredKeys,
      });
      return;
    }
    next();
  };
}
