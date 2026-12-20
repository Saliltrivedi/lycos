import fs from 'fs/promises';
import path from 'path';
import { PutObjectCommand, DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env } from '../config/env';

/** Storage driver abstraction: `local` (disk, served at /uploads) or `s3` (any S3-compatible service). */
export interface StorageDriver {
  put(key: string, body: Buffer, contentType: string): Promise<string>; // returns public URL
  remove(key: string): Promise<void>;
}

class LocalStorage implements StorageDriver {
  async put(key: string, body: Buffer): Promise<string> {
    const target = path.join(env.uploadDir, key);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, body);
    return `/uploads/${key}`;
  }
  async remove(key: string): Promise<void> {
    const target = path.join(env.uploadDir, key);
    if (!target.startsWith(env.uploadDir)) return;
    await fs.rm(target, { force: true });
  }
}

class S3Storage implements StorageDriver {
  private client = new S3Client({
    region: env.S3_REGION || 'auto',
    endpoint: env.S3_ENDPOINT || undefined,
    forcePathStyle: Boolean(env.S3_ENDPOINT),
    credentials:
      env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
        ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY }
        : undefined,
  });
  async put(key: string, body: Buffer, contentType: string): Promise<string> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
    return `${(env.S3_PUBLIC_URL || '').replace(/\/$/, '')}/${key}`;
  }
  async remove(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
  }
}

export const storage: StorageDriver = env.STORAGE_DRIVER === 's3' ? new S3Storage() : new LocalStorage();
