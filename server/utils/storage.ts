import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ALLOWED_UPLOAD_MIMES, hasSupabaseStorage } from '../middleware/upload.js';

let supabaseClient: SupabaseClient | null = null;
let bucketEnsured = false;

export function getStorageBucketName(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'croch3t-uploads';
}

function getSupabaseClient(): SupabaseClient {
  if (supabaseClient) return supabaseClient;
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured for Supabase Storage.');
  }
  supabaseClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return supabaseClient;
}

async function ensurePublicBucket(client: SupabaseClient, bucketName: string): Promise<void> {
  if (bucketEnsured) return;
  const { data } = await client.storage.getBucket(bucketName);
  if (!data) {
    const { error } = await client.storage.createBucket(bucketName, { public: true });
    if (error && !error.message.toLowerCase().includes('already exists')) {
      throw new Error(`Unable to initialize Supabase Storage bucket "${bucketName}": ${error.message}`);
    }
  }
  bucketEnsured = true;
}

export async function persistUploadedFile(file: Express.Multer.File, folder = 'media'): Promise<string> {
  if (hasSupabaseStorage()) {
    const client = getSupabaseClient();
    const bucket = getStorageBucketName();
    await ensurePublicBucket(client, bucket);

    const extMatch = file.originalname?.match(/\.(jpe?g|png|webp|avif|gif)$/i);
    const ext = ALLOWED_UPLOAD_MIMES[file.mimetype] || (extMatch ? `.${extMatch[1].toLowerCase().replace('jpeg', 'jpg')}` : '.jpg');
    const fileName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    const objectPath = `${folder}/${fileName}`;

    const { error } = await client.storage.from(bucket).upload(objectPath, file.buffer, {
      contentType: file.mimetype || 'image/jpeg',
      upsert: false,
    });
    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }

    const { data } = client.storage.from(bucket).getPublicUrl(objectPath);
    return data.publicUrl;
  }

  if (file.filename) {
    return `/uploads/${file.filename}`;
  }

  throw new Error(
    'Image uploads on Vercel require SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment variables.'
  );
}

export async function saveBackupBufferToSupabase(
  fileName: string,
  buffer: Buffer,
  contentType = 'application/json'
): Promise<string | null> {
  if (!hasSupabaseStorage()) return null;
  const client = getSupabaseClient();
  const bucket = getStorageBucketName();
  await ensurePublicBucket(client, bucket);

  const objectPath = `backups/${fileName}`;
  const { error } = await client.storage.from(bucket).upload(objectPath, buffer, {
    contentType,
    upsert: true,
  });
  if (error) {
    throw new Error(`Supabase backup upload failed: ${error.message}`);
  }
  const { data } = client.storage.from(bucket).getPublicUrl(objectPath);
  return data.publicUrl;
}
