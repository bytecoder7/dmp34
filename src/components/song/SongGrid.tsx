import SongCard, { SongCardData } from './SongCard';
import { cn } from '@/lib/utils/cn';

interface SongGridProps {
  songs: SongCardData[];
  className?: string;
  priorityCount?: number;
}

export default function SongGrid({ songs, className, priorityCount = 2 }: SongGridProps) {
  if (!songs || songs.length === 0) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-10">
        No songs found.
      </p>
    );
  }

  return (
    <div
      className={cn(
        'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4',
        className
      )}
    >
      {songs.map((song, index) => (
        <SongCard key={song.id} song={song} priority={index < priorityCount} />
      ))}
    </div>
  );
}
