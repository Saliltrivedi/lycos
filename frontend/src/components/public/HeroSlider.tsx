'use client';

import { useRef } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade, Pagination, A11y, Keyboard } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import 'swiper/css/effect-fade';
import 'swiper/css/pagination';
import { useReducedMotion } from '@/hooks/useMotion';
import { BsArrowLeft, BsArrowRight, BsCodeSlash, BsCpu, BsLaptop, BsStars, BsTelephone, BsLightningCharge } from 'react-icons/bs';
import Image from 'next/image';
import type { Banner } from '@/types';
import { SHIMMER, telLink } from '@/lib/utils';
import SmartLink from './SmartLink';
import { useEnquiry } from './EnquiryProvider';

const shapes = [
  { icon: <BsCodeSlash size={24} />, style: { top: '22%', right: '8%', animationDelay: '0s' } },
  { icon: <BsCpu size={24} />, style: { top: '58%', right: '44%', animationDelay: '1.2s' } },
  { icon: <BsLaptop size={24} />, style: { top: '30%', right: '36%', animationDelay: '2.1s' } },
  { icon: <BsStars size={22} />, style: { top: '70%', right: '6%', animationDelay: '0.6s' } },
];

export default function HeroSlider({ banners, phone, glassTitle, glassText }: { banners: Banner[]; phone?: string | null; glassTitle?: string; glassText?: string }) {
  const swiperRef = useRef<SwiperType | null>(null);
  const reduce = useReducedMotion();
  const { open } = useEnquiry();
  if (!banners.length) return null;

  return (
    <section className="hero" aria-roledescription="carousel" aria-label="Highlights">
      <Swiper
        modules={[Autoplay, EffectFade, Pagination, A11y, Keyboard]}
        effect="fade"
        loop={banners.length > 1}
        speed={900}
        keyboard={{ enabled: true }}
        autoplay={reduce ? false : { delay: 6000, pauseOnMouseEnter: true, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        onSwiper={(s) => (swiperRef.current = s)}
        a11y={{ prevSlideMessage: 'Previous slide', nextSlideMessage: 'Next slide' }}
      >
        {banners.map((b, i) => (
          <SwiperSlide key={b.id}>
            {() => (
              <div className="hero-slide">
                <picture>
                  <Image
                    src={b.image}
                    alt=""
                    fill
                    priority={i === 0}
                    sizes="100vw"
                    quality={60}
                    className={`hero-bg ${b.mobileImage ? 'd-none d-md-block' : ''}`}
                    placeholder="blur"
                    blurDataURL={SHIMMER}
                  />
                  {b.mobileImage && <Image src={b.mobileImage} alt="" fill priority={i === 0} sizes="100vw" quality={60} className="hero-bg d-md-none" />}
                </picture>
                <div className="hero-overlay" style={b.overlayColor ? { backgroundColor: b.overlayColor } : undefined} />
                <div className="floating-shapes d-none d-lg-block" aria-hidden="true">
                  {shapes.map((s, k) => (
                    <span key={k} className="shape" style={s.style}>
                      {s.icon}
                    </span>
                  ))}
                </div>
                <div className="container">
                  {/* Visible in the server HTML (good LCP); once Swiper initialises, inactive slides fade out via CSS. */}
                  <div className="hero-content">
                    {b.subheading && (
                      <span className="hero-subheading mb-4">
                        <span className="dot">
                          <BsLightningCharge size={13} />
                        </span>
                        {b.subheading}
                      </span>
                    )}
                    {i === 0 ? <h1 className="hero-title mb-4">{b.heading}</h1> : <h2 className="hero-title mb-4">{b.heading}</h2>}
                    {b.description && <p className="hero-desc mb-4 pb-2">{b.description}</p>}
                    <div className="d-flex flex-wrap gap-3">
                      {b.button1Text && b.button1Link && (
                        <SmartLink href={b.button1Link} className="btn btn-accent btn-lg">
                          {b.button1Text} <BsArrowRight />
                        </SmartLink>
                      )}
                      {b.button2Text && b.button2Link && (
                        <SmartLink href={b.button2Link} className="btn btn-glass btn-lg">
                          {b.button2Text}
                        </SmartLink>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </SwiperSlide>
        ))}
      </Swiper>

      <div className="glass-card hero-glass d-none d-xl-block">
        <div className="d-flex align-items-center gap-2 mb-2">
          <span className="badge rounded-pill text-bg-warning">Free</span>
          <strong>{glassTitle ?? 'Career counselling'}</strong>
        </div>
        <p className="small mb-3 text-white-75">{glassText ?? 'Not sure which course fits you? Talk to our counsellor today.'}</p>
        <div className="d-grid gap-2">
          <button type="button" className="btn btn-light fw-bold" onClick={() => open()}>
            Book a free session
          </button>
          {phone && (
            <a href={telLink(phone)} className="btn btn-glass btn-sm">
              <BsTelephone /> {phone}
            </a>
          )}
        </div>
      </div>

      {banners.length > 1 && (
        <div className="hero-nav d-none d-md-flex">
          <button type="button" aria-label="Previous slide" onClick={() => swiperRef.current?.slidePrev()}>
            <BsArrowLeft />
          </button>
          <button type="button" aria-label="Next slide" onClick={() => swiperRef.current?.slideNext()}>
            <BsArrowRight />
          </button>
        </div>
      )}
    </section>
  );
}
