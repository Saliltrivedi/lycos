import clsx from 'clsx';

export function Skeleton({ className, style, height, width, rounded }: { className?: string; style?: React.CSSProperties; height?: number | string; width?: number | string; rounded?: boolean }) {
  return <span aria-hidden="true" className={clsx('skeleton', className)} style={{ height: height ?? 16, width: width ?? '100%', borderRadius: rounded ? 999 : undefined, ...style }} />;
}

export function CardSkeleton({ media = true }: { media?: boolean }) {
  return (
    <div className="card-lift" aria-hidden="true">
      {media && <Skeleton height={0} style={{ aspectRatio: '16/10', height: 'auto', borderRadius: 0 }} />}
      <div className="p-4 d-grid gap-2">
        <Skeleton width="40%" height={14} />
        <Skeleton height={22} />
        <Skeleton width="80%" />
        <Skeleton width="60%" />
      </div>
    </div>
  );
}

export function PageHeroSkeleton() {
  return (
    <section className="page-hero mesh-bg" aria-busy="true">
      <div className="container">
        <Skeleton width={180} height={14} style={{ opacity: 0.25 }} />
        <Skeleton width="55%" height={48} style={{ opacity: 0.25, marginTop: 18 }} />
        <Skeleton width="40%" height={18} style={{ opacity: 0.2, marginTop: 18 }} />
      </div>
    </section>
  );
}

export function GridSkeleton({ count = 6, cols = 'col-md-6 col-lg-4' }: { count?: number; cols?: string }) {
  return (
    <div className="row g-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cols}>
          <CardSkeleton />
        </div>
      ))}
    </div>
  );
}
