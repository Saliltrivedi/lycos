import Link from 'next/link';
import { BsArrowRight, BsPinAngleFill } from 'react-icons/bs';
import type { Announcement } from '@/types';
import { formatDate } from '@/lib/utils';
import Img from '@/components/ui/Img';

export default function AnnouncementCard({ item }: { item: Announcement }) {
  return (
    <article className="card-lift announcement-card position-relative">
      <div className="card-media">
        <span className="date-chip">{formatDate(item.publishDate)}</span>
        {item.isPinned && (
          <span className="pin badge rounded-pill text-bg-warning d-inline-flex align-items-center gap-1">
            <BsPinAngleFill /> Pinned
          </span>
        )}
        <Img src={item.image} alt="" fill sizes="(max-width: 768px) 100vw, 400px" />
      </div>
      <div className="p-4">
        <h3 className="h5 fw-800 mb-2">
          <Link href={`/announcements/${item.slug}`} className="stretched-link text-reset">
            {item.title}
          </Link>
        </h3>
        {item.excerpt && <p className="text-muted small mb-3">{item.excerpt}</p>}
        <span className="link-arrow small" aria-hidden="true">
          Read more <BsArrowRight />
        </span>
      </div>
    </article>
  );
}
