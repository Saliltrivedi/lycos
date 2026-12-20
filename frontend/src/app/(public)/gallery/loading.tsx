import { PageHeroSkeleton, Skeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <>
      <PageHeroSkeleton />
      <div className="container section pt-4">
        <div className="gallery-masonry">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="gallery-tile" style={{ cursor: 'default' }}>
              <Skeleton height={i % 3 === 1 ? 320 : 220} style={{ borderRadius: 18 }} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
