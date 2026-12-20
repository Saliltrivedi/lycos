'use client';

import { useEnquiry } from './EnquiryProvider';

export default function EnquireButton({
  children,
  className = 'btn btn-brand',
  courseId,
  title,
}: {
  children: React.ReactNode;
  className?: string;
  courseId?: string;
  title?: string;
}) {
  const { open } = useEnquiry();
  return (
    <button type="button" className={className} onClick={() => open(courseId, title)}>
      {children}
    </button>
  );
}
