import { GridSkeleton, PageHeroSkeleton, Skeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <>
      <PageHeroSkeleton />
      <div className="container section pt-4">
        <div className="d-flex gap-2 mb-4">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} width={120} height={40} rounded />)}
        </div>
        <GridSkeleton count={6} />
      </div>
    </>
  );
}
