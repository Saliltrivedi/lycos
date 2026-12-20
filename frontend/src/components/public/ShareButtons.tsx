'use client';

import { BsFacebook, BsLink45Deg, BsLinkedin, BsWhatsapp, BsTwitterX } from 'react-icons/bs';
import toast from 'react-hot-toast';

export default function ShareButtons({ url, title }: { url: string; title: string }) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: 'Share on WhatsApp', href: `https://wa.me/?text=${t}%20${u}`, icon: <BsWhatsapp /> },
    { label: 'Share on Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, icon: <BsFacebook /> },
    { label: 'Share on LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, icon: <BsLinkedin /> },
    { label: 'Share on X', href: `https://twitter.com/intent/tweet?url=${u}&text=${t}`, icon: <BsTwitterX /> },
  ];
  return (
    <div className="d-flex align-items-center gap-2 flex-wrap">
      <span className="small fw-semibold text-muted me-1">Share:</span>
      {links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label} className="btn btn-light btn-sm rounded-circle p-0" style={{ width: 36, height: 36 }}>
          {l.icon}
        </a>
      ))}
      <button
        type="button"
        aria-label="Copy link"
        className="btn btn-light btn-sm rounded-circle p-0"
        style={{ width: 36, height: 36 }}
        onClick={() => navigator.clipboard.writeText(url).then(() => toast.success('Link copied'))}
      >
        <BsLink45Deg />
      </button>
    </div>
  );
}
