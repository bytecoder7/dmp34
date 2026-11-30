import Link from 'next/link';
import { Video, Download, Play } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import SafeImage from '@/components/ui/SafeImage';
import { cn } from '@/lib/utils/cn';

export interface VideoCardData {
  id: string;
  title: string;
  artist: string;
  thumbnail?: string | null;
  thumbnailAlt?: string | null;
  mp4Slug?: string | null;
  mp4Downloads?: number;
  language?: string | null;
  genre?: string | null;
}

interface VideoCardProps {
  video?: VideoCardData;
  song?: VideoCardData;
  className?: string;
  priority?: boolean;
}

function formatDownloads(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function VideoCard({
  video,
  song,
  className,
  priority = false,
}: VideoCardProps) {
  const item = video ?? song;
  if (!item) return null;

  const href = item.mp4Slug ? `/video/${item.mp4Slug}` : '#';

  return (
    <div
      className={cn(
        'group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200',
        className
      )}
    >
      {/* 16:9 Thumbnail */}
      <Link
        href={href}
        prefetch={false}
        className="block relative aspect-video bg-slate-100 dark:bg-slate-800 overflow-hidden"
      >
        {item.thumbnail ? (
          <SafeImage
            src={item.thumbnail}
            alt={item.thumbnailAlt ?? item.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            priority={priority}
            fallback={
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-violet-100 to-indigo-100 dark:from-violet-950/60 dark:to-indigo-950/60">
                <Video className="w-10 h-10 text-violet-400" />
              </div>
            }
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-violet-100 to-indigo-100 dark:from-violet-950/60 dark:to-indigo-950/60">
            <Video className="w-10 h-10 text-violet-400" />
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
          <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
            <Play className="w-6 h-6 text-white fill-white translate-x-0.5" />
          </div>
        </div>

        {/* Quality badge overlay */}
        <div className="absolute top-2 right-2">
          <Badge variant="default" size="xs" className="bg-black/75 text-white border-0">
            1080p HD
          </Badge>
        </div>
      </Link>

      {/* Info */}
      <div className="p-3 space-y-1.5">
        <Link
          href={href}
          prefetch={false}
          className="block font-semibold text-sm text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
        >
          {item.title}
        </Link>

        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.artist}</p>

        <div className="flex flex-wrap gap-1.5 items-center pt-0.5">
          {item.language && (
            <Badge variant="primary" size="xs">
              {item.language}
            </Badge>
          )}
          <Badge variant="secondary" size="xs">
            MP4
          </Badge>

          {(item.mp4Downloads ?? 0) > 0 && (
            <span className="ml-auto flex items-center gap-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              <Download className="w-3 h-3" />
              {formatDownloads(item.mp4Downloads!)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
