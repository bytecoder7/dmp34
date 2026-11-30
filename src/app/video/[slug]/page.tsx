import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Video, Music2, ArrowRight, Share2 } from 'lucide-react';
import { prisma, withDbFallback } from '@/lib/db/prisma';
import { mockSongs } from '@/lib/db/mock-data';
import {
  getSongByMp4Slug,
  getRelatedVideos,
  toIsoString,
} from '@/lib/db/song-queries';
import { slugify } from '@/lib/utils/slug';
import { buildSongMetadata } from '@/lib/utils/seo';
import SafeImage from '@/components/ui/SafeImage';
import Breadcrumb from '@/components/layout/Breadcrumb';
import StructuredData from '@/components/seo/StructuredData';
import VideoCard from '@/components/video/VideoCard';
import DownloadButton from '@/components/download/DownloadButton';

interface PageProps {
  params: { slug: string };
}

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const song = await getSongByMp4Slug(params.slug);
  if (!song) return { title: 'Video Not Found' };

  return buildSongMetadata(
    { ...song, mp4Slug: song.mp4Slug ?? params.slug },
    'mp4'
  );
}

export async function generateStaticParams() {
  return withDbFallback(
    async () => {
      const songs = await prisma.song.findMany({
        where: { status: 'PUBLISHED', mp4Available: true },
        select: { mp4Slug: true },
      });
      return songs
        .filter((s): s is { mp4Slug: string } => Boolean(s.mp4Slug))
        .map((s) => ({ slug: s.mp4Slug }));
    },
    () =>
      mockSongs
        .filter((s) => s.mp4Slug)
        .map((s) => ({ slug: s.mp4Slug }))
  );
}

export default async function VideoDetailPage({ params }: PageProps) {
  const song = await getSongByMp4Slug(params.slug);
  if (!song) notFound();

  const relatedVideos = await getRelatedVideos(song.id, song.category, song.language, 6);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com';
  const videoSlug = song.mp4Slug ?? params.slug;
  const canonicalUrl = `${siteUrl}/video/${videoSlug}`;
  const artistSlug = slugify(song.artist);
  const categoryName = song.category ?? song.language ?? 'Music';
  const categorySlug = slugify(categoryName);
  const downloadSource = song.mp4Url ?? '';

  const videoInfoRows: Array<{ label: string; value?: string | number | null; href?: string }> = [
    { label: 'Artist', value: song.artist, href: `/artist/${artistSlug}` },
    ...(song.album
      ? [{ label: 'Album', value: song.album, href: `/album/${slugify(song.album)}` }]
      : []),
    { label: 'Category', value: categoryName, href: `/category/${categorySlug}` },
    { label: 'Language', value: song.language },
    { label: 'Year', value: song.releaseYear },
    { label: 'Quality', value: '1080p MP4' },
    { label: 'File Size', value: '~250 MB' },
  ];

  return (
    <>
      <StructuredData
        type="VideoObject"
        name={song.seoTitleMp4 ?? `${song.title} MP4 Video`}
        description={song.metaDescMp4 ?? song.introMp4 ?? undefined}
        thumbnailUrl={song.thumbnail ?? `${siteUrl}/og-default.png`}
        uploadDate={toIsoString(song.publishedAt) ?? new Date().toISOString()}
        url={canonicalUrl}
        embedUrl={
          song.youtubeEmbedId
            ? `https://www.youtube.com/embed/${song.youtubeEmbedId}`
            : undefined
        }
      />
      <StructuredData
        type="BreadcrumbList"
        items={[
          { name: 'Home', url: siteUrl },
          { name: 'Videos', url: `${siteUrl}/popular` },
          { name: song.title, url: canonicalUrl },
          { name: 'MP4', url: canonicalUrl },
        ]}
      />

      <main className="container mx-auto px-4 py-8 max-w-5xl space-y-10">
        <Breadcrumb
          items={[
            { label: 'Videos', href: '/trending' },
            { label: song.title, href: `/video/${videoSlug}` },
            { label: 'MP4' },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">
              {song.h1Mp4 ?? `${song.title} by ${song.artist} MP4 Video Download`}
            </h1>

            {/* YouTube Embed OR Direct Video Player OR Thumbnail */}
            {song.youtubeEmbedId ? (
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-lg border border-border bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${song.youtubeEmbedId}?rel=0&modestbranding=1`}
                  title={`${song.title} – ${song.artist} Official Video`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  className="absolute inset-0 w-full h-full"
                />
              </div>
            ) : song.mp4Available && song.mp4Url && song.mp4Url.toLowerCase().endsWith('.mp4') && !song.mp4Url.includes('cdn.melodx.com') ? (
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-lg border border-border bg-black">
                <video
                  controls
                  preload="metadata"
                  poster={song.thumbnail ?? undefined}
                  className="w-full h-full object-contain"
                >
                  <source src={song.mp4Url} type="video/mp4" />
                </video>
              </div>
            ) : song.thumbnail ? (
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-lg border border-border bg-muted">
                <SafeImage
                  src={song.thumbnail}
                  alt={song.thumbnailAlt ?? `${song.title} – ${song.artist}`}
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 768px) 100vw, 66vw"
                  fallback={
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-violet-500/20 to-indigo-500/20">
                      <Video className="w-16 h-16 text-violet-500" />
                    </div>
                  }
                />
              </div>
            ) : (
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-border bg-gradient-to-br from-violet-500/20 to-indigo-500/20 flex items-center justify-center">
                <Video className="w-16 h-16 text-violet-500" />
              </div>
            )}

            {/* Video Info Table */}
            <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-border">
                  {videoInfoRows.map(({ label, value, href }) =>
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
            {(song.introMp4 || song.description) && (
              <p className="text-muted-foreground leading-relaxed">
                {song.introMp4 ?? song.description}
              </p>
            )}

            {/* File info pills */}
            <div className="flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-1.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-semibold px-3 py-1.5 rounded-full">
                ✓ 1080p MP4
              </span>
              <span className="inline-flex items-center gap-1.5 bg-muted text-muted-foreground text-xs font-semibold px-3 py-1.5 rounded-full">
                📁 ~250 MB
              </span>
              <span className="inline-flex items-center gap-1.5 bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 text-xs font-semibold px-3 py-1.5 rounded-full">
                🎬 Full Music Video
              </span>
            </div>

            {/* MP4 Download Button */}
            {song.mp4Available && downloadSource ? (
              <DownloadButton
                url={`/api/download?url=${encodeURIComponent(downloadSource)}&type=mp4&id=${encodeURIComponent(song.id)}`}
                filename={`${videoSlug}.mp4`}
                label="Download MP4 Video (1080p)"
                variant="violet"
                size="lg"
              />
            ) : (
              <div className="rounded-xl border border-violet-200 dark:border-violet-900 bg-violet-50/70 dark:bg-violet-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm text-foreground">
                  <p className="font-semibold">Official YouTube Video Stream</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    YouTube videos stream via the embedded player above. Link an authorized CDN MP4 URL in the Admin Panel to enable direct file downloads.
                  </p>
                </div>
                <Link
                  href="/popular"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 shrink-0 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition-colors"
                >
                  <Music2 className="w-3.5 h-3.5" />
                  Free Downloads
                </Link>
              </div>
            )}

            {/* Crosslink to MP3 */}
            {song.mp3Available && song.mp3Slug && (
              <Link
                href={`/song/${song.mp3Slug}`}
                className="flex items-center gap-3 p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/80 dark:hover:bg-indigo-900/40 transition-colors group"
              >
                <span className="text-2xl shrink-0" aria-hidden="true">
                  🎵
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-base">Download MP3 Audio</div>
                  <div className="text-xs text-indigo-600/80 dark:text-indigo-400">
                    320kbps High Quality Audio Format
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
                <h2 className="font-semibold text-foreground">Video Stats</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>MP4 Downloads</span>
                    <span className="font-semibold text-foreground">
                      {(song.mp4Downloads ?? 0).toLocaleString()}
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

              {song.mp3Available && song.mp3Slug && (
                <Link
                  href={`/song/${song.mp3Slug}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-4 text-sm font-medium text-foreground hover:border-indigo-500/50 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Music2 className="w-4 h-4 text-indigo-500" />
                    Switch to Audio (MP3)
                  </span>
                  <ArrowRight className="w-4 h-4 text-muted-foreground" />
                </Link>
              )}

              <div className="bg-card rounded-xl shadow-sm border border-border p-5 space-y-3">
                <h2 className="font-semibold text-foreground flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-primary" />
                  Share Video
                </h2>
                <div className="flex gap-2">
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(song.seoTitleMp4 ?? song.title)}&url=${encodeURIComponent(canonicalUrl)}`}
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

        {/* Related Videos */}
        {relatedVideos.length > 0 && (
          <section className="pt-4 space-y-5">
            <h2 className="text-xl font-bold text-foreground">
              Related {categoryName} Videos
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedVideos.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
