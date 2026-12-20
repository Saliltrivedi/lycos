import multer from 'multer';
import { ApiError } from '../utils/ApiError';

export const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
export const VIDEO_MIME = ['video/mp4', 'video/webm', 'video/quicktime'];
export const SHEET_MIME = [
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

/** Media uploads (images + videos). Per-type size limits are enforced again in the upload service. */
export const mediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_BYTES, files: 20 },
  fileFilter: (_req, file, cb) => {
    if ([...IMAGE_MIME, ...VIDEO_MIME].includes(file.mimetype)) return cb(null, true);
    cb(ApiError.badRequest(`Unsupported file type: ${file.mimetype}`));
  },
});

export const sheetUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (SHEET_MIME.includes(file.mimetype) || /\.(csv|xlsx)$/i.test(file.originalname)) return cb(null, true);
    cb(ApiError.badRequest('Please upload a .csv or .xlsx file'));
  },
});
