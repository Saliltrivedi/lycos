import ExcelJS from 'exceljs';
import { parse } from 'csv-parse/sync';
import QRCode from 'qrcode';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { randomCode } from '../../utils/crypto';

export function verifyUrl(code: string) {
  return `${env.frontendOrigins[0]}/verify-certificate?code=${encodeURIComponent(code)}`;
}

export async function uniqueVerificationCode(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const code = randomCode(12);
    const clash = await prisma.certificate.findUnique({ where: { verificationCode: code }, select: { id: true } });
    if (!clash) return code;
  }
  throw new Error('Could not generate a unique verification code');
}

export async function nextCertificateNumber(issueDate = new Date()): Promise<string> {
  const year = issueDate.getFullYear();
  const prefix = `LCE/${year}/`;
  const count = await prisma.certificate.count({ where: { certificateNumber: { startsWith: prefix } } });
  let n = count + 1;
   
  while (true) {
    const candidate = `${prefix}${String(n).padStart(5, '0')}`;
    const clash = await prisma.certificate.findUnique({ where: { certificateNumber: candidate }, select: { id: true } });
    if (!clash) return candidate;
    n++;
  }
}

export async function resolveCourseName(courseId?: string | null, fallback?: string | null) {
  if (courseId) {
    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { title: true } });
    if (!course) throw ApiError.unprocessable('Validation failed', [{ field: 'courseId', message: 'Course not found' }]);
    return course.title;
  }
  if (fallback) return fallback;
  throw ApiError.unprocessable('Validation failed', [{ field: 'courseId', message: 'Select a course or enter a course name' }]);
}

export async function qrDataUrl(code: string) {
  const url = verifyUrl(code);
  const dataUrl = await QRCode.toDataURL(url, { width: 512, margin: 2, errorCorrectionLevel: 'M' });
  return { url, dataUrl };
}

// ---------- Import ----------
const HEADER_MAP: Record<string, string> = {
  studentname: 'studentName',
  name: 'studentName',
  student: 'studentName',
  fathername: 'fatherName',
  father: 'fatherName',
  course: 'course',
  coursename: 'course',
  courseslug: 'course',
  enrollmentnumber: 'enrollmentNumber',
  enrollmentno: 'enrollmentNumber',
  enrollment: 'enrollmentNumber',
  certificatenumber: 'certificateNumber',
  certificateno: 'certificateNumber',
  issuedate: 'issueDate',
  date: 'issueDate',
  grade: 'grade',
  status: 'status',
};

const norm = (h: string) => h.toLowerCase().replace(/[^a-z]/g, '');

async function readRows(file: Express.Multer.File): Promise<Record<string, string>[]> {
  if (/\.xlsx$/i.test(file.originalname) || file.mimetype.includes('spreadsheetml')) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(file.buffer as any);
    const ws = wb.worksheets[0];
    if (!ws) return [];
    const headers: string[] = [];
    ws.getRow(1).eachCell((cell, col) => (headers[col] = String(cell.text ?? '')));
    const rows: Record<string, string>[] = [];
    ws.eachRow((row, idx) => {
      if (idx === 1) return;
      const obj: Record<string, string> = {};
      row.eachCell((cell, col) => {
        const v = cell.value instanceof Date ? cell.value.toISOString() : String(cell.text ?? '');
        if (headers[col]) obj[headers[col]] = v;
      });
      rows.push(obj);
    });
    return rows;
  }
  return parse(file.buffer, { columns: true, skip_empty_lines: true, trim: true, bom: true });
}

export async function importCertificates(file: Express.Multer.File) {
  const raw = await readRows(file);
  if (raw.length === 0) throw ApiError.badRequest('The file has no data rows');
  if (raw.length > 2000) throw ApiError.badRequest('Import at most 2000 rows at a time');

  const courses = await prisma.course.findMany({ select: { id: true, title: true, slug: true } });
  const findCourse = (v: string) => {
    const k = v.trim().toLowerCase();
    return courses.find((c) => c.title.toLowerCase() === k || c.slug === k);
  };

  const errors: { row: number; message: string }[] = [];
  let createdCount = 0;
  for (let i = 0; i < raw.length; i++) {
    const rowNo = i + 2;
    const row: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw[i] ?? {})) {
      const mapped = HEADER_MAP[norm(k)];
      if (mapped) row[mapped] = String(v ?? '').trim();
    }
    try {
      if (!row.studentName) throw new Error('studentName is required');
      if (!row.course) throw new Error('course is required');
      const issueDate = row.issueDate ? new Date(row.issueDate) : new Date();
      if (Number.isNaN(issueDate.getTime())) throw new Error(`invalid issueDate "${row.issueDate}" (use YYYY-MM-DD)`);
      const status = (row.status || 'ACTIVE').toUpperCase();
      if (!['ACTIVE', 'INACTIVE', 'REVOKED'].includes(status)) throw new Error(`invalid status "${row.status}"`);
      const course = findCourse(row.course);
      const certificateNumber = row.certificateNumber || (await nextCertificateNumber(issueDate));
      const exists = await prisma.certificate.findUnique({ where: { certificateNumber }, select: { id: true } });
      if (exists) throw new Error(`certificate number ${certificateNumber} already exists`);
      await prisma.certificate.create({
        data: {
          studentName: row.studentName,
          fatherName: row.fatherName || null,
          courseId: course?.id ?? null,
          courseNameSnapshot: course?.title ?? row.course,
          enrollmentNumber: row.enrollmentNumber || null,
          certificateNumber,
          verificationCode: await uniqueVerificationCode(),
          issueDate,
          grade: row.grade || null,
          status: status as any,
        },
      });
      createdCount++;
    } catch (e: any) {
      errors.push({ row: rowNo, message: e.message });
    }
  }
  return { total: raw.length, created: createdCount, failed: errors.length, errors: errors.slice(0, 200) };
}
