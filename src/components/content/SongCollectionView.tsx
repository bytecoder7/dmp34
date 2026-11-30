import type { ReactNode } from 'react';
import Breadcrumb from '@/components/layout/Breadcrumb';
import SongGrid from '@/components/song/SongGrid';
import Pagination from '@/components/content/Pagination';
import type { PublicSong } from '@/lib/db/song-queries';

interface SongCollectionViewProps {
  breadcrumbLabel: string;
  badgeText: string;
  badgeIcon: ReactNode;
  title: string;
  description: string;
  songs: PublicSong[];
  currentPage: number;
  totalPages: number;
  total: number;
  basePath: string;
}

export default function SongCollectionView({
  breadcrumbLabel,
  badgeText,
  badgeIcon,
  title,
  description,
  songs,
  currentPage,
  totalPages,
  total,
  basePath,
}: SongCollectionViewProps) {
  return (
    <main className="container mx-auto px-4 py-8 max-w-7xl space-y-8">
      <Breadcrumb items={[{ label: breadcrumbLabel }]} />

      <header className="rounded-2xl border border-border bg-gradient-to-r from-indigo-600/10 via-violet-600/5 to-transparent p-6 sm:p-8 space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-wider">
          {badgeIcon}
          {badgeText} · {total} {total === 1 ? 'Track' : 'Tracks'}
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">{title}</h1>
        <p className="text-muted-foreground max-w-2xl">{description}</p>
      </header>

      <SongGrid songs={songs} />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        basePath={basePath}
      />
    </main>
  );
}
