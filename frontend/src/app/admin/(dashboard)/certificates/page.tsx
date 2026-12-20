'use client';

import { useRef, useState } from 'react';
import { z } from 'zod';
import { Modal, Spinner, Form } from 'react-bootstrap';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { BsDownload, BsFileEarmarkArrowUp, BsQrCode, BsClipboard, BsBoxArrowUpRight, BsArrowRepeat } from 'react-icons/bs';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import RequireRole from '@/components/admin/RequireRole';
import { StatusBadge } from '@/components/admin/Badges';
import { useAuth } from '@/components/admin/AuthContext';
import { api, ApiError, downloadFile } from '@/lib/admin-api';
import { toDateInput, zs } from '@/lib/admin-schemas';
import { formatDate } from '@/lib/utils';

type Cert = { id: string; studentName: string; fatherName: string | null; courseNameSnapshot: string; course: { title: string } | null; certificateNumber: string; verificationCode: string; issueDate: string; grade: string | null; status: string; enrollmentNumber: string | null };

function QrModal({ cert, onHide }: { cert: Cert | null; onHide: () => void }) {
  const qc = useQueryClient();
  const { can } = useAuth();
  const [data, setData] = useState<{ url: string; dataUrl: string; verificationCode: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = async (c: Cert) => setData((await api.get<any>(`/admin/certificates/${c.id}/qr`)).data);
  const regenerate = async () => {
    if (!cert || !window.confirm('Generate a new verification code? Printed QR codes with the old code will stop verifying.')) return;
    setBusy(true);
    try {
      await api.post(`/admin/certificates/${cert.id}/regenerate-code`);
      toast.success('New code generated');
      qc.invalidateQueries({ queryKey: ['/admin/certificates'] });
      await load(cert);
    } catch (e) {
      toast.error((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal show={!!cert} onHide={() => { setData(null); onHide(); }} onShow={() => cert && load(cert)} centered>
      <Modal.Header closeButton><Modal.Title className="h5 fw-800">Verification QR code</Modal.Title></Modal.Header>
      <Modal.Body className="text-center">
        {!data ? <Spinner /> : (
          <>
            <img src={data.dataUrl} alt={`QR code for ${cert?.certificateNumber}`} width={240} height={240} className="border rounded-3 mb-3" />
            <div className="fw-bold">{cert?.studentName}</div>
            <div className="small text-muted mb-2">{cert?.certificateNumber}</div>
            <div className="font-monospace fs-5 fw-bold mb-3" style={{ letterSpacing: '0.12em' }}>{data.verificationCode}</div>
            <div className="input-group input-group-sm mb-3">
              <input className="form-control" readOnly value={data.url} aria-label="Verification link" />
              <button type="button" className="btn btn-outline-secondary" onClick={() => navigator.clipboard.writeText(data.url).then(() => toast.success('Link copied'))}><BsClipboard /></button>
              <a className="btn btn-outline-secondary" href={data.url} target="_blank" rel="noopener noreferrer" aria-label="Open link"><BsBoxArrowUpRight /></a>
            </div>
            <div className="d-flex gap-2 justify-content-center">
              <a className="btn btn-primary" href={data.dataUrl} download={`qr-${cert?.certificateNumber.replace(/\W+/g, '-')}.png`}><BsDownload /> Download PNG</a>
              {can(['ADMIN']) && <button type="button" className="btn btn-outline-danger" onClick={regenerate} disabled={busy}><BsArrowRepeat /> New code</button>}
            </div>
          </>
        )}
      </Modal.Body>
    </Modal>
  );
}

function ImportModal({ show, onHide }: { show: boolean; onHide: () => void }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ total: number; created: number; failed: number; errors: { row: number; message: string }[] } | null>(null);
  const run = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await api.upload<any>('/admin/certificates/import', form);
      setResult(res.data);
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['/admin/certificates'] });
    } catch (e) {
      toast.error((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  };
  const close = () => { setFile(null); setResult(null); onHide(); };
  return (
    <Modal show={show} onHide={close} centered size="lg">
      <Modal.Header closeButton><Modal.Title className="h5 fw-800">Import certificates</Modal.Title></Modal.Header>
      <Modal.Body>
        <p className="text-muted">
          Upload a <strong>.csv</strong> or <strong>.xlsx</strong> file with columns: <code>studentName</code>, <code>fatherName</code>, <code>course</code> (course title or slug), <code>enrollmentNumber</code>, <code>certificateNumber</code> (blank = auto), <code>issueDate</code> (YYYY-MM-DD), <code>grade</code>, <code>status</code> (ACTIVE / INACTIVE / REVOKED). Verification codes are generated automatically.
        </p>
        <button type="button" className="btn btn-sm btn-link px-0 mb-3" onClick={() => downloadFile('/admin/certificates/import-template', 'certificate-import-template.csv')}><BsDownload /> Download template</button>
        <div className="dropzone" role="button" tabIndex={0} onClick={() => input.current?.click()} onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}>
          <BsFileEarmarkArrowUp size={36} className="text-primary mb-2" />
          <div className="fw-bold">{file ? file.name : 'Choose a CSV or Excel file'}</div>
          <div className="small text-muted">Max 2000 rows, 5 MB</div>
          <input ref={input} type="file" hidden accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }} />
        </div>
        {result && (
          <div className="mt-3">
            <div className={`alert ${result.failed ? 'alert-warning' : 'alert-success'}`}>Imported <strong>{result.created}</strong> of {result.total} row(s). {result.failed > 0 && <>{result.failed} row(s) failed.</>}</div>
            {result.errors.length > 0 && (
              <div className="border rounded-3 p-2 small" style={{ maxHeight: 200, overflow: 'auto' }}>
                {result.errors.map((e, i) => <div key={i}><strong>Row {e.row}:</strong> {e.message}</div>)}
              </div>
            )}
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <button type="button" className="btn btn-light" onClick={close}>Close</button>
        <button type="button" className="btn btn-primary" onClick={run} disabled={!file || busy}>{busy && <Spinner size="sm" />} Import</button>
      </Modal.Footer>
    </Modal>
  );
}

export default function CertificatesPage() {
  const { can } = useAuth();
  const [qr, setQr] = useState<Cert | null>(null);
  const [importing, setImporting] = useState(false);

  const statusOptions = [{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }, { value: 'REVOKED', label: 'Revoked' }];
  const cfg: ResourceConfig<Cert> = {
    endpoint: '/admin/certificates',
    title: 'Certificates',
    singular: 'Certificate',
    subtitle: 'Only Active certificates verify on the public verification page.',
    searchPlaceholder: 'Search name, certificate no., code…',
    writeRoles: ['ADMIN', 'EDITOR'],
    deleteRoles: ['ADMIN'],
    filters: [{ key: 'status', label: 'Status', options: statusOptions }],
    headerActions: (
      <>
        {can(['ADMIN']) && <button type="button" className="btn btn-outline-secondary" onClick={() => downloadFile('/admin/certificates/export', 'certificates.csv').catch((e) => toast.error(e.message))}><BsDownload /> Export CSV</button>}
        {can(['ADMIN']) && <button type="button" className="btn btn-outline-secondary" onClick={() => setImporting(true)}><BsFileEarmarkArrowUp /> Import</button>}
      </>
    ),
    extraActions: (r) => <button type="button" className="btn btn-sm btn-light" onClick={() => setQr(r)} aria-label="QR code" title="QR code"><BsQrCode /></button>,
    columns: [
      { key: 'studentName', label: 'Student', sortable: true, render: (r) => <><div className="fw-semibold">{r.studentName}</div>{r.fatherName && <div className="small text-muted">S/D/o {r.fatherName}</div>}</> },
      { key: 'course', label: 'Course', render: (r) => <span className="small">{(r.course?.title ?? r.courseNameSnapshot).split(':')[0]}</span> },
      { key: 'certificateNumber', label: 'Certificate no.', sortable: true, render: (r) => <span className="font-monospace small">{r.certificateNumber}</span> },
      { key: 'verificationCode', label: 'Verify code', render: (r) => <span className="font-monospace small fw-bold">{r.verificationCode}</span> },
      { key: 'issueDate', label: 'Issued', sortable: true, render: (r) => formatDate(r.issueDate) },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    ],
    schema: z
      .object({
        studentName: zs.req('Student name', 150),
        fatherName: zs.opt(150),
        courseId: zs.uuidOrEmpty(),
        courseName: zs.opt(200),
        enrollmentNumber: zs.opt(60),
        certificateNumber: zs.opt(60),
        issueDate: z.string().min(1, 'Issue date is required'),
        grade: zs.opt(20),
        status: z.enum(['ACTIVE', 'INACTIVE', 'REVOKED']),
      })
      .refine((v) => v.courseId || v.courseName, { path: ['courseId'], message: 'Select a course or type a course name' }),
    defaults: { studentName: '', fatherName: '', courseId: '', courseName: '', enrollmentNumber: '', certificateNumber: '', issueDate: new Date().toISOString().slice(0, 10), grade: '', status: 'ACTIVE' },
    toForm: (r: any) => ({ ...r, courseId: r.courseId ?? '', courseName: r.courseId ? '' : r.courseNameSnapshot, issueDate: toDateInput(r.issueDate) }),
    fields: [
      { name: 'studentName', label: 'Student name', type: 'text', required: true, col: 6 },
      { name: 'fatherName', label: 'Father’s name', type: 'text', col: 6 },
      { name: 'courseId', label: 'Course', type: 'select', col: 6, emptyOption: '— Select course —', optionsFrom: ['/admin/courses', 'title'] },
      { name: 'courseName', label: 'Or course name (if not listed)', type: 'text', col: 6 },
      { name: 'enrollmentNumber', label: 'Enrollment number', type: 'text', col: 4 },
      { name: 'certificateNumber', label: 'Certificate number', type: 'text', col: 4, help: 'Leave blank to auto-generate (LCE/YYYY/00001).' },
      { name: 'issueDate', label: 'Issue date', type: 'date', required: true, col: 4 },
      { name: 'grade', label: 'Grade', type: 'text', col: 4 },
      { name: 'status', label: 'Status', type: 'select', col: 4, options: statusOptions },
    ],
  };
  return (
    <RequireRole roles={['ADMIN', 'EDITOR']}>
      <ResourceManager cfg={cfg} />
      <QrModal cert={qr} onHide={() => setQr(null)} />
      <ImportModal show={importing} onHide={() => setImporting(false)} />
    </RequireRole>
  );
}
