import Link from 'next/link';
import { BsArrowLeft, BsCompass } from 'react-icons/bs';

export default function NotFound() {
  return (
    <main className="maintenance mesh-bg">
      <div style={{ maxWidth: 560 }}>
        <div className="glass-card d-inline-grid mb-4" style={{ width: 88, height: 88, placeItems: 'center' }}>
          <BsCompass size={40} />
        </div>
        <p className="fw-800 text-accent mb-2" style={{ letterSpacing: '0.2em' }}>ERROR 404</p>
        <h1 className="display-5 fw-800 mb-3">Page not found</h1>
        <p className="lead text-white-75 mb-4">The page you&rsquo;re looking for doesn&rsquo;t exist or has been moved.</p>
        <div className="d-flex flex-wrap gap-3 justify-content-center">
          <Link href="/" className="btn btn-accent btn-lg">
            <BsArrowLeft /> Back to home
          </Link>
          <Link href="/courses" className="btn btn-glass btn-lg">
            Browse courses
          </Link>
        </div>
      </div>
    </main>
  );
}
