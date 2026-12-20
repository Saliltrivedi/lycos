import { BsAward, BsGraphUpArrow, BsShieldCheck } from 'react-icons/bs';
import { getSite } from '@/lib/public-api';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <div className="login-shell">
      <div className="login-art mesh-bg">
        <div>{site?.logoDark && <img src={site.logoDark} alt={site.instituteName} height={72} width={133} />}</div>
        <div style={{ maxWidth: 480 }}>
          <span className="eyebrow on-dark">ADMIN PANEL</span>
          <h1 className="display-6 fw-800 mb-3">Manage your entire website from one place.</h1>
          <p className="text-white-75 mb-4">Courses, banners, gallery, certificates, enquiries and settings. Every change goes live on the website instantly.</p>
          <div className="d-grid gap-3">
            {[
              [<BsGraphUpArrow key="a" />, 'Track enquiries and conversions'],
              [<BsAward key="b" />, 'Issue verifiable certificates with QR codes'],
              [<BsShieldCheck key="c" />, 'Secure, role-based access'],
            ].map(([icon, text], i) => (
              <div key={i} className="d-flex gap-3 align-items-center">
                <span className="glass-card d-grid" style={{ width: 42, height: 42, placeItems: 'center', borderRadius: 12 }}>{icon}</span>
                <span className="fw-semibold">{text}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="small text-white-75">{site?.copyrightText}</div>
      </div>
      <div className="login-form-wrap">
        <div className="login-card">{children}</div>
      </div>
    </div>
  );
}
