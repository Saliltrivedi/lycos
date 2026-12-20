import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BsQrCodeScan, BsShieldLock, BsLightningCharge } from 'react-icons/bs';
import { getContact } from '@/lib/public-api';
import { buildMetadata } from '@/lib/seo';
import PageHero from '@/components/public/PageHero';
import VerifyCertificate from '@/components/public/VerifyCertificate';
import VerifyIntro from '@/components/public/VerifyIntro';
import { Skeleton } from '@/components/ui/Skeleton';

export const revalidate = 300;

export function generateMetadata(): Promise<Metadata> {
  return buildMetadata('verify', '/verify-certificate');
}

export default async function VerifyPage() {
  const contact = await getContact();
  return (
    <>
      <PageHero title="Certificate Verification" subtitle="Instantly confirm that a certificate was genuinely issued by our institute." crumbs={[{ label: 'Verify Certificate' }]} eyebrow="AUTHENTICITY CHECK" />
      <section className="section section-soft pt-0">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-9 col-xl-8">
              <Suspense
                fallback={
                  <div className="verify-card">
                    <VerifyIntro />
                    <Skeleton height={56} />
                  </div>
                }
              >
                <VerifyCertificate contact={contact} />
              </Suspense>
              <div className="row g-3 mt-4 no-print">
                {[
                  { icon: <BsQrCodeScan size={22} />, t: 'Scan the QR code', d: 'Every certificate carries a QR code that opens this page with the result.' },
                  { icon: <BsShieldLock size={22} />, t: 'Tamper-proof codes', d: 'Verification codes are random and unique to each certificate.' },
                  { icon: <BsLightningCharge size={22} />, t: 'Instant result', d: 'Employers and institutions can verify in seconds, 24×7.' },
                ].map((f) => (
                  <div key={f.t} className="col-md-4">
                    <div className="d-flex gap-3">
                      <span className="text-brand">{f.icon}</span>
                      <div>
                        <div className="fw-800">{f.t}</div>
                        <div className="small text-muted">{f.d}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
