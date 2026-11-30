import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Music2, Tv, ArrowRight, Share2 } from 'lucide-react';
import { prisma, withDbFallback } from '@/lib/db/prisma';
import { mockSongs } from '@/lib/db/mock-data';
import {
  getSongByMp3Slug,
  getRelatedSongs,
  toIsoString,
} from '@/lib/db/song-queries';
import { slugify } from '@/lib/utils/slug';
import { buildSongMetadata } from '@/lib/utils/seo';
import SafeImage from '@/components/ui/SafeImage';
import Breadcrumb from '@/components/layout/Breadcrumb';
import StructuredData from '@/components/seo/StructuredData';
import SongGrid from '@/components/song/SongGrid';
import AudioPreview from '@/components/song/AudioPreview';
import DownloadButton from '@/components/download/DownloadButton';

interface PageProps {
  params: { slug: string };
}

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const song = await getSongByMp3Slug(params.slug);
  if (!song) return { title: 'Song Not Found' };

  return buildSongMetadata(
    { ...song, mp3Slug: song.mp3Slug ?? params.slug },
    'mp3'
  );
}

export async function generateStaticParams() {
  return withDbFallback(
    async () => {
      const songs = await prisma.song.findMany({
        where: { status: 'PUBLISHED', mp3Available: true },
        select: { mp3Slug: true },
      });
      return songs
        .filter((s): s is { mp3Slug: string } => Boolean(s.mp3Slug))
        .map((s) => ({ slug: s.mp3Slug }));
    },
    () =>
      mockSongs
        .filter((s) => s.mp3Slug)
        .map((s) => ({ slug: s.mp3Slug }))
  );
}

export default async function SongDetailPage({ params }: PageProps) {
  const song = await getSongByMp3Slug(params.slug);
  if (!song) notFound();

  const relatedSongs = await getRelatedSongs(song.id, song.category, song.language, 5);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com';
  const categoryName = song.category ?? song.language ?? 'Music';
  const categorySlug = slugify(categoryName);
  const artistSlug = slugify(song.artist);
  const albumSlug = song.album ? slugify(song.album) : null;
  const songSlug = song.mp3Slug ?? params.slug;
  const canonicalUrl = `${siteUrl}/song/${songSlug}`;
  const isDirectMp3 = Boolean(song.mp3Url?.toLowerCase().split('?')[0].endsWith('.mp3'));
  const downloadSource = song.mp3Url ?? '';

  const infoRows: Array<{ label: string; value?: string | number | null; href?: string }> = [
    { label: 'Artist', value: song.artist, href: `/artist/${artistSlug}` },
    ...(song.featuredArtists?.length
      ? [{ label: 'Featured', value: song.featuredArtists.join(', ') }]
      : []),
    ...(song.album
      ? [{ label: 'Album', value: song.album, href: albumSlug ? `/album/${albumSlug}` : undefined }]
      : []),
    { label: 'Category', value: categoryName, href: `/category/${categorySlug}` },
    { label: 'Language', value: song.language },
    { label: 'Genre', value: song.genre },
    { label: 'Year', value: song.releaseYear },
    { label: 'Label', value: song.recordLabel },
  ];

  return (
    <>
      <StructuredData
        type="MusicRecording"
        name={song.title}
        byArtist={song.artist}
        inAlbum={song.album ?? undefined}
        genre={song.genre ?? undefined}
        url={canonicalUrl}
        image={song.thumbnail ?? undefined}
        datePublished={song.releaseYear ? String(song.releaseYear) : toIsoString(song.publishedAt)}
      />
      <StructuredData
        type="BreadcrumbList"
        items={[
          { name: 'Home', url: siteUrl },
          { name: categoryName, url: `${siteUrl}/category/${categorySlug}` },
          { name: song.title, url: canonicalUrl },
          { name: 'MP3', url: canonicalUrl },
        ]}
      />

      <main className="container mx-auto px-4 py-8 max-w-5xl space-y-10">
        <Breadcrumb
          items={[
            { label: categoryName, href: `/category/${categorySlug}` },
            { label: song.title, href: `/song/${songSlug}` },
            { label: 'MP3' },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">
              {song.h1Mp3 ?? `${song.title} by ${song.artist} MP3 Download`}
            </h1>

            {/* Thumbnail */}
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-lg border border-border bg-muted">
              {song.thumbnail ? (
                <SafeImage
                  src={song.thumbnail}
                  alt={song.thumbnailAlt ?? `${song.title} by ${song.artist}`}
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 768px) 100vw, 66vw"
                  fallback={
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-500/20 to-violet-500/20">
                      <Music2 className="w-16 h-16 text-indigo-500" />
                    </div>
                  }
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-500/20 to-violet-500/20">
                  <Music2 className="w-16 h-16 text-indigo-500" />
                </div>
              )}
            </div>

            {/* Song Info Table */}
            <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-border">
                  {infoRows.map(({ label, value, href }) =>
                    value ? (
                      <tr key={label}>
                        <td className="px-4 py-3 font-medium text-muted-foreground w-32 sm:w-40">
                          {label}
                        </td>
                        <td className="px-4 py-3 text-foreground">
                          {href ? (
                            <Link href={href} className="text-primary hover:underline font-medium">
                              {value}
                            </Link>
                          ) : (
                            value
                          )}
                        </td>
                      </tr>
                    ) : null
                  )}
                </tbody>
              </table>
            </div>

            {/* Introduction */}
            {(song.introMp3 || song.description) && (
              <p className="text-muted-foreground leading-relaxed">
                {song.introMp3 ?? song.description}
              </p>
            )}

            {/* HTML5 Audio Preview (only when mp3Url is a direct .mp3 file) */}
            {isDirectMp3 && song.mp3Url && (
              <AudioPreview src={song.mp3Url} title={song.title} />
            )}

            {/* File info pills */}
            <div className="flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-1.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-semibold px-3 py-1.5 rounded-full">
                ✓ 320kbps MP3
              </span>
              <span className="inline-flex items-center gap-1.5 bg-muted text-muted-foreground text-xs font-semibold px-3 py-1.5 rounded-full">
                📁 ~8.2 MB
              </span>
              <span className="inline-flex items-center gap-1.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-xs font-semibold px-3 py-1.5 rounded-full">
                🎵 High Quality Audio
              </span>
            </div>

            {/* MP3 Download Button */}
            {song.mp3Available && downloadSource ? (
              <DownloadButton
                url={`/api/download?url=${encodeURIComponent(downloadSource)}&type=mp3&id=${encodeURIComponent(song.id)}`}
                filename={`${songSlug}.mp3`}
                label="Download MP3 (320kbps)"
                variant="indigo"
                size="lg"
              />
            ) : (
              <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm text-foreground">
                  <p className="font-semibold">Authorized MP3 File Not Linked Yet</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    YouTube links cannot be converted to direct downloads. {song.youtubeEmbedId ? 'Watch the official video stream instead or attach an authorized CDN MP3 URL in Admin.' : 'Attach an authorized CDN MP3 URL in Admin to enable downloads.'}
                  </p>
                </div>
                {song.youtubeEmbedId && song.mp4Slug && (
                  <Link
                    href={`/video/${song.mp4Slug}`}
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 shrink-0 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                  >
                    <Tv className="w-3.5 h-3.5" />
                    Watch Official Video
                  </Link>
                )}
              </div>
            )}

            {/* Prominent Crosslink to MP4 */}
            {song.mp4Available && song.mp4Slug && (
              <Link
                href={`/video/${song.mp4Slug}`}
                className="flex items-center gap-3 p-4 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-100/80 dark:hover:bg-violet-900/40 transition-colors group"
              >
                <span className="text-2xl shrink-0" aria-hidden="true">
                  📺
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-base">Also available as MP4 Video</div>
                  <div className="text-xs text-violet-600/80 dark:text-violet-400">
                    Watch &amp; download 1080p HD Music Video
                  </div>
                </div>
                <ArrowRight className="ml-auto w-5 h-5 shrink-0 group-hover:translate-x-1 transition-transform" />
              </Link>
            )}
          </div>

          {/* Sidebar */}
          <aside className="lg:col-span-1">
            <div className="sticky top-20 space-y-4">
              <div className="bg-card rounded-xl shadow-sm border border-border p-5 space-y-3">
                <h2 className="font-semibold text-foreground">Track Stats</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>MP3 Downloads</span>
                    <span className="font-semibold text-foreground">
                      {(song.mp3Downloads ?? 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Page Views</span>
                    <span className="font-semibold text-foreground">
                      {(song.pageViews ?? 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {song.mp4Available && song.mp4Slug && (
                <Link
                  href={`/video/${song.mp4Slug}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-4 text-sm font-medium text-foreground hover:border-violet-500/50 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Tv className="w-4 h-4 text-violet-500" />
                    Switch to Video (MP4)
                  </span>
                  <ArrowRight className="w-4 h-4 text-muted-foreground" />
                </Link>
              )}

              <div className="bg-card rounded-xl shadow-sm border border-border p-5 space-y-3">
                <h2 className="font-semibold text-foreground flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-primary" />
                  Share Song
                </h2>
                <div className="flex gap-2">
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(song.seoTitleMp3 ?? song.title)}&url=${encodeURIComponent(canonicalUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center text-xs font-medium py-2 px-3 bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 rounded-lg hover:bg-sky-200 dark:hover:bg-sky-900/50 transition-colors"
                  >
                    Twitter / X
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonicalUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center text-xs font-medium py-2 px-3 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
                  >
                    Facebook
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Related Songs */}
        {relatedSongs.length > 0 && (
          <section className="pt-4 space-y-5">
            <h2 className="text-xl font-bold text-foreground">
              Related {categoryName} Songs
            </h2>
            <SongGrid songs={relatedSongs} />
          </section>
        )}
      </main>
    </>
  );
}
