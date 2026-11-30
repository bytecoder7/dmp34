import type { Metadata } from 'next';
import { TrendingUp } from 'lucide-react';
import { prisma, withDbFallback } from '@/lib/db/prisma';
import { mockSongs } from '@/lib/db/mock-data';
import { paginate, type PublicSong } from '@/lib/db/song-queries';
import { buildSeoMeta } from '@/lib/utils/seo';
import SongCollectionView from '@/components/content/SongCollectionView';

const PER_PAGE = 24;
export const revalidate = 300;

interface PageProps {
  searchParams: { page?: string };
}

export const metadata: Metadata = buildSeoMeta({
  title: 'Trending Songs & Viral Music Videos | MelodX',
  description:
    'Stream and download the most-viewed trending Punjabi, Hindi, and Bollywood songs in MP3 and MP4 on MelodX.',
  url: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com'}/trending`,
});

export default async function TrendingPage({ searchParams }: PageProps) {
  const requestedPage = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);
  const songs = await withDbFallback(
    async () =>
      (await prisma.song.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: { pageViews: 'desc' },
      })) as unknown as PublicSong[],
    () => [...mockSongs].sort((a, b) => (b.pageViews ?? 0) - (a.pageViews ?? 0))
  );

  const paged = paginate(songs, requestedPage, PER_PAGE);

  return (
    <SongCollectionView
      breadcrumbLabel="Trending"
      badgeText="Top Viewed"
      badgeIcon={<TrendingUp className="w-4 h-4" />}
      title="Trending Songs"
      description="The hottest MP3 tracks and music videos ranked by listener views right now."
      songs={paged.items}
      currentPage={paged.currentPage}
      totalPages={paged.totalPages}
      total={paged.total}
      basePath="/trending"
    />
  );
}
