'use client';

import { useEffect, useState } from 'react';
import { BsArrowUp, BsWhatsapp } from 'react-icons/bs';

export default function FloatingActions({ whatsappHref }: { whatsappHref: string | null }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <button type="button" className={`back-to-top ${show ? 'show' : ''}`} aria-label="Back to top" tabIndex={show ? 0 : -1} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <BsArrowUp size={20} />
      </button>
      {whatsappHref && (
        <a href={whatsappHref} className="whatsapp-float" target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
          <BsWhatsapp size={30} />
        </a>
      )}
    </>
  );
}
