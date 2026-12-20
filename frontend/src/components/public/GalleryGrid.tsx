'use client';

import { useCallback, useMemo, useState } from 'react';
import Lightbox from 'yet-another-react-lightbox';
import Captions from 'yet-another-react-lightbox/plugins/captions';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import Video from 'yet-another-react-lightbox/plugins/video';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/captions.css';
import { BsPlayFill, BsImages } from 'react-icons/bs';
import { Spinner } from 'react-bootstrap';
import type { GalleryCategory, GalleryItem, PageMeta } from '@/types';
import { youtubeId } from '@/lib/utils';
import EmptyState from '@/components/ui/EmptyState';

type Slide = any;

function toSlide(item: GalleryItem): Slide {
  const base = { title: item.title ?? undefined, description: item.caption ?? undefined };
  if (item.type === 'VIDEO') {
    const yt = youtubeId(item.url);
    if (yt) return { ...base, type: 'youtube', ytId: yt, src: item.thumbnail ?? `https://img.youtube.com/vi/${yt}/hqdefault.jpg` };
    return { ...base, type: 'video', poster: item.thumbnail ?? undefined, sources: [{ src: item.url, type: 'video/mp4' }] };
  }
  return { ...base, src: item.url, width: item.width ?? undefined, height: item.height ?? undefined };
}

export default function GalleryGrid({
  initialItems,
  initialMeta,
  categories,
  preview,
}: {
  initialItems: GalleryItem[];
  initialMeta?: PageMeta;
  categories?: GalleryCategory[];
  preview?: boolean;
}) {
  const [items, setItems] = useState(initialItems);
  const [meta, setMeta] = useState(initialMeta);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [index, setIndex] = useState(-1);

  const load = useCallback(async (cat: string, page: number) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: '12', ...(cat ? { category: cat } : {}) });
      const res = await fetch(`/api/v1/gallery?${qs}`);
      const json = await res.json();
      setItems((prev) => (page === 1 ? json.data : [...prev, ...json.data]));
      setMeta(json.meta);
    } finally {
      setLoading(false);
    }
  }, []);

  const slides = useMemo(() => items.map(toSlide), [items]);

  const render = {
    slide: ({ slide }: { slide: Slide }) =>
      slide.type === 'youtube' ? (
        <div style={{ width: '100%', maxWidth: 1000, aspectRatio: '16/9' }}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${slide.ytId}?autoplay=1&rel=0`}
            title={slide.title ?? 'Video'}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            style={{ width: '100%', height: '100%', border: 0, borderRadius: 12 }}
          />
        </div>
      ) : undefined,
  };

  return (
    <>
      {categories && categories.length > 0 && (
        <div className="filter-pills justify-content-lg-center mb-4" role="tablist" aria-label="Filter gallery">
          {[{ name: 'All', slug: '' }, ...categories].map((c) => (
            <button
              key={c.slug || 'all'}
              type="button"
              role="tab"
              aria-selected={category === c.slug}
              className={`pill ${category === c.slug ? 'active' : ''}`}
              onClick={() => {
                setCategory(c.slug);
                void load(c.slug, 1);
              }}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {items.length === 0 && !loading ? (
        <EmptyState icon={<BsImages size={40} />} title="No photos here yet" message="Check back soon. We add new photos after every event." />
      ) : (
        <div className={preview ? 'gallery-preview-grid' : 'gallery-masonry'} aria-busy={loading}>
          {items.map((item, i) => (
            <button key={item.id} type="button" className="gallery-tile" onClick={() => setIndex(i)} aria-label={`Open ${item.title ?? 'image'}`}>
              <img
                src={item.type === 'VIDEO' ? (item.thumbnail ?? '') : item.url}
                alt=""
                loading="lazy"
                decoding="async"
                width={item.width ?? 1200}
                height={item.height ?? 800}
              />
              {item.type === 'VIDEO' && (
                <span className="play-badge" aria-hidden="true">
                  <span>
                    <BsPlayFill size={34} />
                  </span>
                </span>
              )}
              <span className="tile-overlay">
                {item.category && <span className="small text-uppercase fw-bold opacity-75" style={{ letterSpacing: '0.1em' }}>{item.category.name}</span>}
                <strong>{item.title}</strong>
              </span>
            </button>
          ))}
        </div>
      )}

      {!preview && meta && meta.page < meta.totalPages && (
        <div className="text-center mt-4">
          <button type="button" className="btn btn-outline-primary btn-lg" disabled={loading} onClick={() => load(category, meta.page + 1)}>
            {loading && <Spinner size="sm" />} Load more
          </button>
        </div>
      )}

      <Lightbox open={index >= 0} index={index} close={() => setIndex(-1)} slides={slides} plugins={[Captions, Zoom, Video]} render={render} carousel={{ finite: false }} />
    </>
  );
}
