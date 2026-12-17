import express from 'express';
import { z } from 'zod';
import { db, withTransaction } from '../db/database.js';
import {
  loginRateLimiter,
  requireAdminAuth,
  SESSION_COOKIE_NAME,
} from '../middleware/auth.js';
import { logAdminActivity } from '../utils/audit.js';
import {
  generateSessionToken,
  generateTotpSecret,
  hashPassword,
  hashToken,
  verifyPassword,
  verifyTotpCode,
} from '../utils/crypto.js';

export const adminAuthRouter = express.Router();

const SESSION_DAYS = 7;

function isHttpsRequest(req: express.Request): boolean {
  return (
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    Boolean(process.env.VERCEL)
  );
}

function issueSessionCookie(req: express.Request, res: express.Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

// GET /api/admin/auth/setup-status
adminAuthRouter.get('/setup-status', async (_req, res) => {
  const row = await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM admin_users`);
  res.json({ needsSetup: Number(row?.c ?? 0) === 0 });
});

// POST /api/admin/auth/setup — One-time initial Super Admin / Owner provisioning
adminAuthRouter.post('/setup', loginRateLimiter, async (req, res) => {
  const countRow = await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM admin_users`);
  if (Number(countRow?.c ?? 0) > 0) {
    res.status(403).json({ error: 'Initial owner setup has already been completed.' });
    return;
  }

  const schema = z.object({
    fullName: z.string().min(2).max(100),
    email: z.string().email().max(160),
    password: z.string().min(8).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid name, email, and password (minimum 8 characters).' });
    return;
  }

  const role = await db.get<{ id: number; slug: string; name: string }>(
    `SELECT id, slug, name FROM roles WHERE slug = 'super_admin'`
  );
  if (!role) {
    res.status(500).json({ error: 'Super Admin role missing from database.' });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const passwordHash = hashPassword(parsed.data.password);
  const rawToken = generateSessionToken();
  const tokenHash = hashToken(rawToken);
  const sessionId = generateSessionToken().slice(0, 24);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString();

  const userId = await withTransaction(async () => {
    const id = await db.insertId(
      `INSERT INTO admin_users (full_name, email, password_hash, role_id, is_active, last_login_at)
       VALUES (?, ?, ?, ?, 1, CURRENT_TIMESTAMP)`,
      parsed.data.fullName.trim(),
      email,
      passwordHash,
      role.id
    );

    await db.run(
      `INSERT INTO admin_sessions (id, admin_user_id, token_hash, ip_address, user_agent, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      sessionId,
      id,
      tokenHash,
      req.ip || '',
      req.headers['user-agent'] || '',
      expiresAt
    );

    await logAdminActivity({
      adminUserId: id,
      adminEmail: email,
      actionType: 'owner_setup',
      module: 'Security',
      recordId: id,
      updatedValue: { email, role: role.slug },
      req,
    });

    return id;
  });

  issueSessionCookie(req, res, rawToken);
  res.status(201).json({
    id: userId,
    fullName: parsed.data.fullName.trim(),
    email,
    roleSlug: role.slug,
    roleName: role.name,
  });
});

// POST /api/admin/auth/login
adminAuthRouter.post('/login', loginRateLimiter, async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
    totpCode: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await db.get<{
    id: number;
    full_name: string;
    email: string;
    password_hash: string;
    role_id: number;
    role_slug: string;
    role_name: string;
    is_active: number;
    totp_secret: string | null;
    totp_enabled: number;
    failed_login_attempts: number;
    locked_until: string | null;
  }>(
    `SELECT u.*, r.slug AS role_slug, r.name AS role_name
     FROM admin_users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.email = ?`,
    email
  );

  if (!user) {
    await logAdminActivity({
      adminEmail: email,
      actionType: 'login_failed',
      module: 'Security',
      updatedValue: { reason: 'unknown_email' },
      req,
    });
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (!user.is_active) {
    res.status(403).json({ error: 'This admin account has been disabled.' });
    return;
  }

  if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
    res.status(423).json({ error: 'Account temporarily locked due to multiple failed login attempts.' });
    return;
  }

  if (!verifyPassword(parsed.data.password, user.password_hash)) {
    const attempts = Number(user.failed_login_attempts) + 1;
    const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
    await db.run(
      `UPDATE admin_users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?`,
      attempts,
      lockedUntil,
      user.id
    );
    await logAdminActivity({
      adminUserId: user.id,
      adminEmail: email,
      actionType: 'login_failed',
      module: 'Security',
      updatedValue: { attempts },
      req,
    });
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (user.totp_enabled && user.totp_secret) {
    if (!parsed.data.totpCode) {
      res.status(200).json({ requiresTotp: true });
      return;
    }
    if (!verifyTotpCode(user.totp_secret, parsed.data.totpCode)) {
      res.status(401).json({ error: 'Invalid 2FA verification code.', requiresTotp: true });
      return;
    }
  }

  const rawToken = generateSessionToken();
  const tokenHash = hashToken(rawToken);
  const sessionId = generateSessionToken().slice(0, 24);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString();

  await withTransaction(async () => {
    await db.run(
      `UPDATE admin_users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = CURRENT_TIMESTAMP WHERE id = ?`,
      user.id
    );

    await db.run(
      `INSERT INTO admin_sessions (id, admin_user_id, token_hash, ip_address, user_agent, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      sessionId,
      user.id,
      tokenHash,
      req.ip || '',
      req.headers['user-agent'] || '',
      expiresAt
    );

    await logAdminActivity({
      adminUserId: user.id,
      adminEmail: user.email,
      actionType: 'login_success',
      module: 'Security',
      recordId: user.id,
      req,
    });
  });

  const permRows = await db.all<{ key: string }>(
    `SELECT p.key FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?`,
    user.role_id
  );

  issueSessionCookie(req, res, rawToken);
  res.json({
    id: Number(user.id),
    fullName: user.full_name,
    email: user.email,
    roleSlug: user.role_slug,
    roleName: user.role_name,
    permissions: permRows.map((p) => p.key),
    totpEnabled: Boolean(user.totp_enabled),
  });
});

// POST /api/admin/auth/logout
adminAuthRouter.post('/logout', requireAdminAuth, async (req, res) => {
  await db.run(`UPDATE admin_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE id = ?`, req.admin!.sessionId);
  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'logout',
    module: 'Security',
    req,
  });
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

// GET /api/admin/auth/me
adminAuthRouter.get('/me', requireAdminAuth, (req, res) => {
  res.json({ admin: req.admin });
});

// POST /api/admin/auth/change-password
adminAuthRouter.post('/change-password', requireAdminAuth, async (req, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }

  const row = await db.get<{ password_hash: string }>(
    `SELECT password_hash FROM admin_users WHERE id = ?`,
    req.admin!.id
  );
  if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }

  await db.run(
    `UPDATE admin_users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    hashPassword(parsed.data.newPassword),
    req.admin!.id
  );
  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'password_changed',
    module: 'Security',
    recordId: req.admin!.id,
    req,
  });
  res.json({ ok: true });
});

// TOTP 2FA endpoints
adminAuthRouter.post('/totp/setup', requireAdminAuth, async (req, res) => {
  const secret = generateTotpSecret();
  await db.run(`UPDATE admin_users SET totp_secret = ? WHERE id = ?`, secret, req.admin!.id);
  const otpauthUrl = `otpauth://totp/Croch3t%20Things:${encodeURIComponent(req.admin!.email)}?secret=${secret}&issuer=Croch3t%20Things`;
  res.json({ secret, otpauthUrl });
});

adminAuthRouter.post('/totp/enable', requireAdminAuth, async (req, res) => {
  const code = String(req.body?.code || '');
  const row = await db.get<{ totp_secret: string | null }>(
    `SELECT totp_secret FROM admin_users WHERE id = ?`,
    req.admin!.id
  );
  if (!row?.totp_secret || !verifyTotpCode(row.totp_secret, code)) {
    res.status(400).json({ error: 'Invalid 6-digit authenticator code.' });
    return;
  }
  await db.run(`UPDATE admin_users SET totp_enabled = 1 WHERE id = ?`, req.admin!.id);
  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'totp_enabled',
    module: 'Security',
    req,
  });
  res.json({ ok: true });
});

adminAuthRouter.post('/totp/disable', requireAdminAuth, async (req, res) => {
  await db.run(`UPDATE admin_users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?`, req.admin!.id);
  res.json({ ok: true });
});

adminAuthRouter.get('/sessions', requireAdminAuth, async (req, res) => {
  const sessions = await db.all(
    `SELECT id, ip_address, user_agent, expires_at, revoked_at, created_at
     FROM admin_sessions WHERE admin_user_id = ? ORDER BY created_at DESC LIMIT 20`,
    req.admin!.id
  );
  res.json({ sessions, currentSessionId: req.admin!.sessionId });
});

adminAuthRouter.post('/sessions/:id/revoke', requireAdminAuth, async (req, res) => {
  await db.run(
    `UPDATE admin_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE id = ? AND admin_user_id = ?`,
    req.params.id,
    req.admin!.id
  );
  res.json({ ok: true });
});
