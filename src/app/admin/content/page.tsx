import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth/options';
import { prisma } from '@/lib/db/prisma';
import ContentTable, { type ContentRow } from '@/components/admin/ContentTable';

export const dynamic = 'force-dynamic';

export default async function AdminContentPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/admin/login');

  let initialSongs: ContentRow[] = [];

  try {
    const rows = await prisma.song.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        artist: true,
        album: true,
        category: true,
        status: true,
        thumbnail: true,
        mp3Available: true,
        mp4Available: true,
        mp3Slug: true,
        mp4Slug: true,
        mp3Downloads: true,
        mp4Downloads: true,
        publishedAt: true,
        createdAt: true,
      },
    });

    initialSongs = rows.map((r) => ({
      ...r,
      publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (err) {
    console.error('[admin/content] Failed to fetch songs:', err);
  }

  return (
    <div className="max-w-7xl mx-auto">
      <ContentTable initialSongs={initialSongs} />
    </div>
  );
}
