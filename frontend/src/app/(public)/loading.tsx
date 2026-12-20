import { GridSkeleton, PageHeroSkeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <>
      <PageHeroSkeleton />
      <div className="container section">
        <GridSkeleton count={6} />
      </div>
    </>
  );
}
