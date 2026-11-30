import { getServerSession } from 'next-auth';
import { notFound, redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth/options';
import { prisma } from '@/lib/db/prisma';
import SongForm from '@/components/admin/SongForm';

export const dynamic = 'force-dynamic';

interface EditContentPageProps {
  params: { id: string };
}

export default async function EditContentPage({ params }: EditContentPageProps) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/admin/login');

  const song = await prisma.song.findUnique({
    where: { id: params.id },
  });

  if (!song) {
    notFound();
  }

  const allowedCdnHosts = (process.env.ALLOWED_CDN_HOSTS ?? '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  return (
    <SongForm
      mode="edit"
      allowedCdnHosts={allowedCdnHosts}
      initialData={{
        id: song.id,
        title: song.title,
        artist: song.artist,
        featuredArtists: song.featuredArtists,
        album: song.album,
        category: song.category,
        language: song.language,
        genre: song.genre,
        releaseYear: song.releaseYear,
        recordLabel: song.recordLabel,
        description: song.description,
        thumbnail: song.thumbnail,
        thumbnailAlt: song.thumbnailAlt,
        youtubeUrl: song.youtubeUrl,
        youtubeEmbedId: song.youtubeEmbedId,
        mp3Url: song.mp3Url,
        mp4Url: song.mp4Url,
        mp3Available: song.mp3Available,
        mp4Available: song.mp4Available,
        mp3Slug: song.mp3Slug,
        mp4Slug: song.mp4Slug,
        licenseInfo: song.licenseInfo,
        seoTitleMp3: song.seoTitleMp3,
        seoTitleMp4: song.seoTitleMp4,
        metaDescMp3: song.metaDescMp3,
        metaDescMp4: song.metaDescMp4,
        h1Mp3: song.h1Mp3,
        h1Mp4: song.h1Mp4,
        introMp3: song.introMp3,
        introMp4: song.introMp4,
        status: song.status,
      }}
    />
  );
}
