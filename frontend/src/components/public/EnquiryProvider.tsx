'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Modal } from 'react-bootstrap';

// The form (react-hook-form + zod) is only downloaded when the modal is first opened.
const EnquiryForm = dynamic(() => import('./EnquiryForm'), {
  ssr: false,
  loading: () => <div className="py-5 text-center text-muted">Loading form…</div>,
});

interface CourseOption {
  id: string;
  title: string;
}
interface Ctx {
  open: (courseId?: string, title?: string) => void;
  courses: CourseOption[];
}

const EnquiryContext = createContext<Ctx>({ open: () => undefined, courses: [] });
export const useEnquiry = () => useContext(EnquiryContext);

/**
 * Global enquiry modal. Any element can open it via useEnquiry().open(), and any link
 * whose href is "#enquire" (e.g. banner buttons configured in the admin) opens it too.
 */
export default function EnquiryProvider({ courses, children }: { courses: CourseOption[]; children: React.ReactNode }) {
  const [state, setState] = useState<{ show: boolean; courseId?: string; title?: string }>({ show: false });
  const open = useCallback((courseId?: string, title?: string) => setState({ show: true, courseId, title }), []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href$="#enquire"]');
      if (a) {
        e.preventDefault();
        open();
      }
    };
    document.addEventListener('click', onClick);
    if (window.location.hash === '#enquire') open();
    return () => document.removeEventListener('click', onClick);
  }, [open]);

  return (
    <EnquiryContext.Provider value={{ open, courses }}>
      {children}
      <Modal show={state.show} onHide={() => setState({ show: false })} centered size="lg" className="enquiry-modal" aria-labelledby="enquiry-modal-title">
        <Modal.Header closeButton>
          <div>
            <span className="eyebrow mb-2">Free counselling</span>
            <h2 id="enquiry-modal-title" className="h3 fw-800 mb-0">
              {state.title ?? 'Enquire about admission'}
            </h2>
          </div>
        </Modal.Header>
        <Modal.Body>
          <p className="text-muted">Share your details and our counsellor will call you back shortly.</p>
          <EnquiryForm courses={courses} defaultCourseId={state.courseId} source="enquiry-modal" onDone={() => setTimeout(() => setState({ show: false }), 2200)} />
        </Modal.Body>
      </Modal>
    </EnquiryContext.Provider>
  );
}
