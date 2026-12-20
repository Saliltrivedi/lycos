'use client';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, A11y, Keyboard } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import { useReducedMotion } from '@/hooks/useMotion';
import { BsQuote, BsStarFill, BsStar } from 'react-icons/bs';
import Image from 'next/image';
import type { Testimonial } from '@/types';
import { SHIMMER } from '@/lib/utils';

export default function TestimonialsSlider({ items }: { items: Testimonial[] }) {
  const reduce = useReducedMotion();
  return (
    <Swiper
      className="swiper-testimonials"
      modules={[Autoplay, Pagination, A11y, Keyboard]}
      spaceBetween={24}
      slidesPerView={1}
      keyboard={{ enabled: true }}
      breakpoints={{ 768: { slidesPerView: 2 }, 1200: { slidesPerView: 3 } }}
      autoplay={reduce ? false : { delay: 5500, pauseOnMouseEnter: true, disableOnInteraction: false }}
      pagination={{ clickable: true }}
      loop={items.length > 3}
    >
      {items.map((t) => (
        <SwiperSlide key={t.id}>
          <figure className="card-lift testimonial-card m-0">
            <BsQuote size={64} className="quote-icon" aria-hidden="true" />
            <div className="stars mb-3" role="img" aria-label={`Rated ${t.rating} out of 5`}>
              {Array.from({ length: 5 }).map((_, i) => (i < t.rating ? <BsStarFill key={i} aria-hidden="true" /> : <BsStar key={i} aria-hidden="true" />))}
            </div>
            <blockquote className="review mb-4">
              <p className="mb-0">“{t.review}”</p>
            </blockquote>
            <figcaption className="d-flex align-items-center gap-3">
              <span className="avatar">{t.photo && <Image src={t.photo} alt={t.studentName} fill sizes="54px" placeholder="blur" blurDataURL={SHIMMER} />}</span>
              <span>
                <strong className="d-block">{t.studentName}</strong>
                <span className="small text-muted">{t.course?.title?.split(':')[0] ?? t.courseName}</span>
              </span>
            </figcaption>
          </figure>
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
