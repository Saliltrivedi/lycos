import Link from 'next/link';
import { BsArrowRight, BsClock, BsMortarboard, BsPersonCheck } from 'react-icons/bs';
import type { CourseCard as CourseCardType } from '@/types';
import { formatINR, LEVEL_LABEL } from '@/lib/utils';
import Img from '@/components/ui/Img';

export default function CourseCard({ course, priority }: { course: CourseCardType; priority?: boolean }) {
  const hasDiscount = course.discountedFees != null && course.fees != null && course.discountedFees < course.fees;
  return (
    <article className="card-lift course-card position-relative">
      <div className="card-media">
        {course.category && <span className="category-badge">{course.category.name}</span>}
        <span className="level-badge">{LEVEL_LABEL[course.level]}</span>
        <Img src={course.thumbnail} alt={course.title} fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px" priority={priority} />
      </div>
      <div className="card-body">
        <h3 className="course-title">
          <Link href={`/courses/${course.slug}`}>{course.title}</Link>
        </h3>
        {course.shortDescription && <p className="text-muted mb-0 small" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{course.shortDescription}</p>}
        <div className="course-meta">
          {course.duration && (
            <span>
              <BsClock /> {course.duration}
            </span>
          )}
          {course.eligibility && (
            <span>
              <BsPersonCheck /> {course.eligibility}
            </span>
          )}
        </div>
        <div className="course-footer">
          <div>
            {course.fees != null || course.discountedFees != null ? (
              <>
                <span className="fee">{formatINR(hasDiscount ? course.discountedFees : course.fees ?? course.discountedFees)}</span>
                {hasDiscount && <span className="fee-old">{formatINR(course.fees)}</span>}
              </>
            ) : (
              <span className="text-muted small d-inline-flex align-items-center gap-1">
                <BsMortarboard /> Contact for fees
              </span>
            )}
          </div>
          <span className="link-arrow small" aria-hidden="true">
            View Details <BsArrowRight />
          </span>
        </div>
      </div>
    </article>
  );
}
