'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Spinner } from 'react-bootstrap';
import { BsPatchCheckFill, BsPrinter, BsSearch, BsShieldX, BsTelephone, BsEnvelope } from 'react-icons/bs';
import VerifyIntro from './VerifyIntro';
import type { ContactSettings, VerifiedCertificate } from '@/types';
import { formatDate, telLink } from '@/lib/utils';

type Result = { state: 'valid'; data: VerifiedCertificate } | { state: 'invalid'; message: string } | null;

export default function VerifyCertificate({ contact }: { contact: ContactSettings | null }) {
  const params = useSearchParams();
  const router = useRouter();
  const [code, setCode] = useState(params.get('code') ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const verify = useCallback(
    async (value: string) => {
      const clean = value.trim().toUpperCase();
      if (clean.length < 4) {
        setError('Please enter a valid certificate number or verification code.');
        return;
      }
      setError('');
      setLoading(true);
      setResult(null);
      try {
        const res = await fetch(`/api/v1/certificates/verify/${encodeURIComponent(clean)}`, { cache: 'no-store' });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success) setResult({ state: 'valid', data: json.data });
        else if (res.status === 429) setResult({ state: 'invalid', message: json?.message ?? 'Too many attempts. Please wait a minute and try again.' });
        else setResult({ state: 'invalid', message: json?.message ?? 'We could not verify this certificate.' });
        router.replace(`/verify-certificate?code=${encodeURIComponent(clean)}`, { scroll: false });
      } catch {
        setResult({ state: 'invalid', message: 'Network error. Please check your connection and try again.' });
      } finally {
        setLoading(false);
        setTimeout(() => resultRef.current?.focus(), 50);
      }
    },
    [router],
  );

  useEffect(() => {
    const initial = params.get('code');
    if (initial) void verify(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="verify-card">
      <VerifyIntro />
      <form
        className="no-print"
        onSubmit={(e) => {
          e.preventDefault();
          void verify(code);
        }}
        noValidate
      >
        <label htmlFor="cert-code" className="form-label">
          Certificate number / verification code
        </label>
        <div className="d-flex flex-column flex-md-row gap-2">
          <input
            id="cert-code"
            className={`form-control code-input ${error ? 'is-invalid' : ''}`}
            placeholder="e.g. 7KQ2MXP9HT4C"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            maxLength={60}
            aria-invalid={!!error}
            aria-describedby={error ? 'cert-code-err' : undefined}
          />
          <button type="submit" className="btn btn-brand btn-lg px-4 flex-shrink-0" disabled={loading}>
            {loading ? <Spinner size="sm" aria-label="Verifying" /> : <BsSearch />} {loading ? 'Verifying…' : 'Verify Certificate'}
          </button>
        </div>
        {error && (
          <div id="cert-code-err" className="invalid-feedback d-block">
            {error}
          </div>
        )}
      </form>

      <div ref={resultRef} tabIndex={-1} aria-live="polite" className="mt-4" style={{ outline: 'none' }}>
        {result?.state === 'valid' && (
          <div className="result-card valid">
            <div className="result-head flex-wrap">
              <BsPatchCheckFill size={42} className="text-success flex-shrink-0" />
              <div className="flex-grow-1">
                <span className="verified-badge mb-1">
                  <BsPatchCheckFill /> VERIFIED
                </span>
                <div className="fw-semibold">This certificate is genuine and was issued by {result.data.instituteName}.</div>
              </div>
              <button type="button" className="btn btn-outline-primary btn-sm no-print" onClick={() => window.print()}>
                <BsPrinter /> Print / Save PDF
              </button>
            </div>
            <dl>
              <div className="field"><dt>Student name</dt><dd>{result.data.studentName}</dd></div>
              {result.data.fatherName && <div className="field"><dt>Father&rsquo;s name</dt><dd>{result.data.fatherName}</dd></div>}
              <div className="field"><dt>Course</dt><dd>{result.data.courseName}</dd></div>
              <div className="field"><dt>Certificate number</dt><dd className="font-monospace">{result.data.certificateNumber}</dd></div>
              {result.data.enrollmentNumber && <div className="field"><dt>Enrollment number</dt><dd className="font-monospace">{result.data.enrollmentNumber}</dd></div>}
              <div className="field"><dt>Issue date</dt><dd>{formatDate(result.data.issueDate, { day: 'numeric', month: 'long', year: 'numeric' })}</dd></div>
              {result.data.grade && <div className="field"><dt>Grade</dt><dd>{result.data.grade}</dd></div>}
              <div className="field"><dt>Status</dt><dd className="text-success">Active</dd></div>
              <div className="field"><dt>Issued by</dt><dd>{result.data.instituteName}</dd></div>
              <div className="field"><dt>Verified on</dt><dd>{formatDate(result.data.verifiedAt, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</dd></div>
            </dl>
          </div>
        )}
        {result?.state === 'invalid' && (
          <div className="result-card invalid p-4">
            <div className="d-flex gap-3 align-items-start">
              <BsShieldX size={40} className="text-danger flex-shrink-0" />
              <div>
                <h3 className="h5 fw-800 mb-2">Certificate not verified</h3>
                <p className="mb-3 text-body">{result.message}</p>
                {(contact?.phones?.[0] || contact?.emails?.[0]) && (
                  <div className="d-flex flex-wrap gap-2">
                    {contact?.phones?.[0] && (
                      <a href={telLink(contact.phones[0])} className="btn btn-sm btn-outline-primary">
                        <BsTelephone /> {contact.phones[0]}
                      </a>
                    )}
                    {contact?.emails?.[0] && (
                      <a href={`mailto:${contact.emails[0]}`} className="btn btn-sm btn-outline-primary">
                        <BsEnvelope /> {contact.emails[0]}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
