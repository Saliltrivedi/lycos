import { BsShieldCheck } from 'react-icons/bs';

/** Static heading of the verification card (server-rendered so it paints before any JS runs). */
export default function VerifyIntro() {
  return (
    <div className="text-center mb-4 no-print">
      <div className="icon-tile mx-auto mb-3" style={{ width: 68, height: 68, borderRadius: 22 }}>
        <BsShieldCheck size={32} />
      </div>
      <h2 className="h3 fw-800">Verify a certificate</h2>
      <p className="text-muted mb-0">Enter the certificate number or the verification code printed on the certificate (or scan its QR code).</p>
    </div>
  );
}
