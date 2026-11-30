import type { Metadata } from 'next';
import { Flame } from 'lucide-react';
import { prisma } from '@/lib/db/prisma';
import { mockSongs } from '@/lib/db/mock-data';
import { paginate, type PublicSong } from '@/lib/db/song-queries';
import { buildSeoMeta } from '@/lib/utils/seo';
import SongCollectionView from '@/components/content/SongCollectionView';

const PER_PAGE = 24;

interface PageProps {
  searchParams: { page?: string };
}

export const metadata: Metadata = buildSeoMeta({
  title: 'Most Popular & Top Downloaded Songs (MP3 & MP4) | MelodX',
  description:
    'Browse MelodX charts of the most downloaded MP3 audio tracks and HD MP4 music videos of all time.',
  url: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com'}/popular`,
});

function totalDownloads(song: PublicSong): number {
  return (song.mp3Downloads ?? 0) + (song.mp4Downloads ?? 0);
}

export default async function PopularPage({ searchParams }: PageProps) {
  const requestedPage = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);
  let songs: PublicSong[];

  try {
    songs = (await prisma.song.findMany({
      where: { status: 'PUBLISHED' },
    })) as unknown as PublicSong[];
  } catch {
    songs = [...mockSongs];
  }

  const sorted = [...songs].sort((a, b) => totalDownloads(b) - totalDownloads(a));
  const paged = paginate(sorted, requestedPage, PER_PAGE);

  return (
    <SongCollectionView
      breadcrumbLabel="Popular"
      badgeText="All-Time Charts"
      badgeIcon={<Flame className="w-4 h-4" />}
      title="Most Downloaded Songs"
      description="All-time fan favorites ranked by combined MP3 audio and MP4 music video downloads."
      songs={paged.items}
      currentPage={paged.currentPage}
      totalPages={paged.totalPages}
      total={paged.total}
      basePath="/popular"
    />
  );
}
