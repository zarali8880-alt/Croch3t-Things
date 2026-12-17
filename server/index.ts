import 'dotenv/config';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import helmet from 'helmet';
import { db } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { hasSupabaseStorage, UPLOADS_DIR } from './middleware/upload.js';
import { adminAuthRouter } from './routes/adminAuthRoutes.js';
import { adminCatalogRouter } from './routes/adminCatalogRoutes.js';
import { adminOperationsRouter } from './routes/adminOperationsRoutes.js';
import { adminOrdersRouter } from './routes/adminOrdersRoutes.js';
import { storefrontRouter } from './routes/storefrontRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let initPromise: Promise<void> | null = null;

export function ensureServerReady(): Promise<void> {
  if (!initPromise) {
    initPromise = seedDatabase().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export const app = express();
const PORT = Number(process.env.PORT || 5000);

app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()) : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '4mb' }));
app.use(cookieParser());

// Serve local uploaded images when running without Vercel / external cloud bucket
if (!process.env.VERCEL) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}

// Ensure database schema & seed are initialized before handling any API request (serverless cold-start safe)
app.use('/api', async (_req, _res, next) => {
  try {
    await ensureServerReady();
    next();
  } catch (err) {
    next(err);
  }
});

// Health check
app.get('/api/health', async (_req, res) => {
  await ensureServerReady();
  res.json({
    ok: true,
    service: 'Croch3t Things API',
    database: db.isPostgres ? 'supabase-postgres' : 'sqlite',
    storage: hasSupabaseStorage() ? 'supabase-storage' : 'local-disk',
  });
});

// Public Storefront API
app.use('/api/storefront', storefrontRouter);

// Admin Auth & Protected Admin APIs
app.use('/api/admin/auth', adminAuthRouter);
app.use('/api/admin', adminCatalogRouter);
app.use('/api/admin', adminOrdersRouter);
app.use('/api/admin', adminOperationsRouter);

// Serve built Vite SPA in standalone Node production mode (Vercel uses static output + rewrites)
const DIST_DIR = path.resolve(__dirname, '../dist');
if (!process.env.VERCEL && process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// Global error handler (including Multer upload validation & DB initialization errors)
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const errObj = err as { code?: string; name?: string; status?: unknown; message?: string };
  let message = err instanceof Error ? err.message : 'Internal server error';
  if (errObj?.code === 'LIMIT_FILE_SIZE') {
    message = 'Image file is too large (maximum allowed size is 10 MB).';
  }
  const status =
    typeof errObj?.status === 'number'
      ? errObj.status
      : errObj?.name === 'MulterError'
        ? 400
        : 400;
  res.status(status).json({ error: message });
});

if (!process.env.VERCEL) {
  ensureServerReady()
    .then(() => {
      app.listen(PORT, () => {
        console.log(
          `Croch3t Things backend listening on http://localhost:${PORT} [${
            db.isPostgres ? 'Supabase PostgreSQL' : 'Local SQLite'
          }]`
        );
      });
    })
    .catch((err) => {
      console.error('Failed to initialize Croch3t Things backend:', err);
      process.exit(1);
    });
}

export default app;
