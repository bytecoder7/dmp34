import { cn } from '@/lib/utils/cn';

interface SkeletonCardProps {
  className?: string;
}

function SkeletonBox({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-lg', className)} />;
}

export default function SkeletonCard({ className }: SkeletonCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden',
        className
      )}
    >
      {/* Thumbnail placeholder */}
      <SkeletonBox className="w-full aspect-square rounded-none" />

      {/* Content */}
      <div className="p-3 space-y-2.5">
        <SkeletonBox className="h-4 w-full" />
        <SkeletonBox className="h-4 w-3/4" />
        <SkeletonBox className="h-3 w-1/2" />
        <div className="flex gap-2 pt-1">
          <SkeletonBox className="h-5 w-14 rounded-full" />
          <SkeletonBox className="h-5 w-10 rounded-full" />
          <SkeletonBox className="h-5 w-10 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonCardGrid({ count = 10 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonVideoGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
        >
          <SkeletonBox className="w-full aspect-video rounded-none" />
          <div className="p-3 space-y-2">
            <SkeletonBox className="h-4 w-full" />
            <SkeletonBox className="h-3 w-1/2" />
            <div className="flex gap-2 pt-1">
              <SkeletonBox className="h-5 w-14 rounded-full" />
              <SkeletonBox className="h-5 w-10 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
