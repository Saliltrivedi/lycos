import crypto from 'crypto';
import path from 'path';
import sharp from 'sharp';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { storage } from '../../utils/storage';
import { IMAGE_MIME, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, VIDEO_MIME } from '../../middlewares/upload';

const WIDTHS = [400, 800, 1600];

/** Verify the real file type from its magic bytes (never trust the client-provided MIME). */
export function sniffMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  const hex = buf.subarray(0, 12).toString('hex');
  const ascii = buf.subarray(0, 12).toString('latin1');
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (hex.startsWith('89504e470d0a1a0a')) return 'image/png';
  if (ascii.startsWith('GIF87a') || ascii.startsWith('GIF89a')) return 'image/gif';
  if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') return 'image/webp';
  if (hex.startsWith('1a45dfa3')) return 'video/webm';
  if (ascii.slice(4, 8) === 'ftyp') {
    const brand = ascii.slice(8, 12);
    if (brand === 'avif' || brand === 'avis') return 'image/avif';
    if (brand === 'qt  ') return 'video/quicktime';
    return 'video/mp4';
  }
  return null;
}

function datedFolder(folder: string) {
  const d = new Date();
  const safe = folder.replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'general';
  return `${safe}/${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export async function storeUpload(file: Express.Multer.File, uploadedById: string | undefined, folder = 'general') {
  const real = sniffMime(file.buffer);
  if (!real || ![...IMAGE_MIME, ...VIDEO_MIME].includes(real)) {
    throw ApiError.badRequest(`"${file.originalname}" is not a valid image or video file`);
  }
  const isImage = real.startsWith('image/');
  if (isImage && file.size > MAX_IMAGE_BYTES) throw ApiError.badRequest(`"${file.originalname}" exceeds the 5 MB image limit`);
  if (!isImage && file.size > MAX_VIDEO_BYTES) throw ApiError.badRequest(`"${file.originalname}" exceeds the 50 MB video limit`);

  const id = crypto.randomBytes(12).toString('hex');
  const dir = datedFolder(folder);

  if (!isImage) {
    const ext = real === 'video/webm' ? 'webm' : real === 'video/quicktime' ? 'mov' : 'mp4';
    const key = `${dir}/${id}.${ext}`;
    const url = await storage.put(key, file.buffer, real);
    return prisma.media.create({
      data: { filename: path.basename(key), originalName: file.originalname, url, mimeType: real, size: file.size, folder, storageKey: key, uploadedById },
    });
  }

  const animated = real === 'image/gif';
  const meta = await sharp(file.buffer, { animated }).metadata();
  const origWidth = meta.width ?? 1600;
  const targetWidths = WIDTHS.filter((w) => w < origWidth);
  const mainWidth = Math.min(origWidth, 1600);
  if (!targetWidths.includes(mainWidth)) targetWidths.push(mainWidth);

  const variants: Record<string, string> = {};
  let mainUrl = '';
  let mainKey = '';
  let mainSize = 0;
  let mainHeight = meta.height ?? null;
  for (const w of targetWidths) {
    const out = await sharp(file.buffer, { animated })
      .rotate()
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    const key = w === mainWidth ? `${dir}/${id}.webp` : `${dir}/${id}-${w}.webp`;
    const url = await storage.put(key, out.data, 'image/webp');
    variants[String(w)] = url;
    if (w === mainWidth) {
      mainUrl = url;
      mainKey = key;
      mainSize = out.info.size;
      mainHeight = animated ? (meta.pageHeight ?? out.info.height) : out.info.height;
    }
  }

  return prisma.media.create({
    data: {
      filename: path.basename(mainKey),
      originalName: file.originalname,
      url: mainUrl,
      variants,
      mimeType: 'image/webp',
      size: mainSize,
      width: mainWidth,
      height: mainHeight,
      folder,
      storageKey: mainKey,
      uploadedById,
    },
  });
}

export async function deleteMedia(id: string) {
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media) throw ApiError.notFound('File not found');
  const keys = new Set<string>([media.storageKey]);
  const variants = (media.variants as Record<string, string> | null) ?? {};
  for (const url of Object.values(variants)) {
    const idx = url.indexOf(media.storageKey.split('/').slice(0, -1).join('/'));
    if (idx >= 0) keys.add(url.slice(idx));
  }
  await Promise.all([...keys].map((k) => storage.remove(k).catch(() => undefined)));
  await prisma.media.delete({ where: { id } });
  return media;
}
