import { SkeletonCardGrid } from '@/components/ui/SkeletonCard';

export default function HomeLoading() {
  return (
    <div className="container mx-auto px-4 max-w-7xl py-10 space-y-12">
      <div className="h-56 rounded-2xl skeleton" />
      <SkeletonCardGrid count={10} />
      <SkeletonCardGrid count={10} />
    </div>
  );
}
