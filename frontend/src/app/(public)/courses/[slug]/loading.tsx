import { PageHeroSkeleton, Skeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <>
      <PageHeroSkeleton />
      <div className="container section">
        <div className="row g-4">
          <div className="col-lg-8 d-grid gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="detail-block d-grid gap-2">
                <Skeleton width="30%" height={24} />
                <Skeleton />
                <Skeleton width="90%" />
                <Skeleton width="70%" />
              </div>
            ))}
          </div>
          <div className="col-lg-4">
            <div className="detail-block d-grid gap-3">
              <Skeleton height={180} />
              <Skeleton width="50%" height={32} />
              <Skeleton height={44} rounded />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
