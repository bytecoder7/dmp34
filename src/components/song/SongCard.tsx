import Link from 'next/link';
import { Music2, Download, Play } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import SafeImage from '@/components/ui/SafeImage';
import { cn } from '@/lib/utils/cn';

export interface SongCardData {
  id: string;
  title: string;
  artist: string;
  language?: string | null;
  thumbnail?: string | null;
  thumbnailAlt?: string | null;
  mp3Available?: boolean;
  mp4Available?: boolean;
  youtubeEmbedId?: string | null;
  mp3Slug?: string | null;
  mp4Slug?: string | null;
  mp3Downloads?: number;
  mp4Downloads?: number;
}

interface SongCardProps {
  song: SongCardData;
  className?: string;
  priority?: boolean;
}

function formatDownloads(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function SongCard({ song, className, priority = false }: SongCardProps) {
  const totalDownloads = (song.mp3Downloads ?? 0) + (song.mp4Downloads ?? 0);
  const primaryHref =
    song.mp3Available && song.mp3Slug
      ? `/song/${song.mp3Slug}`
      : song.mp4Slug
        ? `/video/${song.mp4Slug}`
        : song.mp3Slug
          ? `/song/${song.mp3Slug}`
          : '#';

  return (
    <div
      className={cn(
        'group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200',
        className
      )}
    >
      {/* Thumbnail */}
      <Link
        href={primaryHref}
        prefetch={false}
        className="block relative aspect-square bg-slate-100 dark:bg-slate-800 overflow-hidden"
      >
        {song.thumbnail ? (
          <SafeImage
            src={song.thumbnail}
            alt={song.thumbnailAlt ?? song.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            priority={priority}
            fallback={
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-100 to-violet-100 dark:from-indigo-900/40 dark:to-violet-900/40">
                <Music2 className="w-10 h-10 text-indigo-400" />
              </div>
            }
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-100 to-violet-100 dark:from-indigo-950/60 dark:to-violet-950/60">
            <Music2 className="w-10 h-10 text-indigo-400" />
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
            <Play className="w-5 h-5 text-white fill-white translate-x-0.5" />
          </div>
        </div>
      </Link>

      {/* Info */}
      <div className="p-3 space-y-1.5">
        <Link
          href={primaryHref}
          prefetch={false}
          className="block font-semibold text-sm text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          {song.title}
        </Link>

        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{song.artist}</p>

        {/* Badges row */}
        <div className="flex flex-wrap gap-1.5 items-center pt-0.5">
          {song.language && (
            <Badge variant="primary" size="xs">
              {song.language}
            </Badge>
          )}
          {song.mp3Available && song.mp3Slug && (
            <Link href={`/song/${song.mp3Slug}`} prefetch={false}>
              <Badge
                variant="success"
                size="xs"
                className="cursor-pointer hover:opacity-80 transition-opacity"
              >
                MP3
              </Badge>
            </Link>
          )}
          {song.mp4Available && song.mp4Slug && (
            <Link href={`/video/${song.mp4Slug}`} prefetch={false}>
              <Badge
                variant="secondary"
                size="xs"
                className="cursor-pointer hover:opacity-80 transition-opacity"
              >
                MP4
              </Badge>
            </Link>
          )}
          {!song.mp3Available && !song.mp4Available && song.youtubeEmbedId && song.mp4Slug && (
            <Link href={`/video/${song.mp4Slug}`} prefetch={false}>
              <Badge
                variant="warning"
                size="xs"
                className="cursor-pointer hover:opacity-80 transition-opacity"
              >
                Stream
              </Badge>
            </Link>
          )}

          {totalDownloads > 0 && (
            <span className="ml-auto flex items-center gap-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              <Download className="w-3 h-3" />
              {formatDownloads(totalDownloads)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
