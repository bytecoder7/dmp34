import type { Metadata } from 'next';
import { Clock } from 'lucide-react';
import { prisma } from '@/lib/db/prisma';
import { mockSongs } from '@/lib/db/mock-data';
import { paginate, toEpochMs, type PublicSong } from '@/lib/db/song-queries';
import { buildSeoMeta } from '@/lib/utils/seo';
import SongCollectionView from '@/components/content/SongCollectionView';

const PER_PAGE = 24;

interface PageProps {
  searchParams: { page?: string };
}

export const metadata: Metadata = buildSeoMeta({
  title: 'Latest Songs & Music Videos – New Releases | MelodX',
  description:
    'Discover and download the latest Punjabi, Hindi, and Bollywood songs in 320kbps MP3 and 1080p MP4 formats on MelodX.',
  url: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com'}/latest`,
});

export default async function LatestPage({ searchParams }: PageProps) {
  const requestedPage = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);
  let songs: PublicSong[];

  try {
    songs = (await prisma.song.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    })) as unknown as PublicSong[];
  } catch {
    songs = [...mockSongs].sort(
      (a, b) =>
        toEpochMs(b.publishedAt ?? b.createdAt) - toEpochMs(a.publishedAt ?? a.createdAt)
    );
  }

  const paged = paginate(songs, requestedPage, PER_PAGE);

  return (
    <SongCollectionView
      breadcrumbLabel="Latest Releases"
      badgeText="Fresh Drops"
      badgeIcon={<Clock className="w-4 h-4" />}
      title="Latest Releases"
      description="Newly published MP3 audio tracks and HD MP4 music videos, sorted by release date."
      songs={paged.items}
      currentPage={paged.currentPage}
      totalPages={paged.totalPages}
      total={paged.total}
      basePath="/latest"
    />
  );
}
