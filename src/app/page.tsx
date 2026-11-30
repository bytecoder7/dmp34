import { Suspense } from 'react';
import Link from 'next/link';
import {
  Flame,
  Clock,
  Music,
  Video,
  Grid3X3,
  Sparkles,
  Download,
  ArrowRight,
  Disc3,
  Heart,
  Radio,
  Headphones,
  Mic2,
  Music2,
} from 'lucide-react';
import { prisma } from '@/lib/db/prisma';
import { mockSongs, mockCategories, mockArtists } from '@/lib/db/mock-data';
import { slugify } from '@/lib/utils/slug';
import Image from 'next/image';
import SearchBar from '@/components/ui/SearchBar';
import SongGrid from '@/components/song/SongGrid';
import VideoCard from '@/components/video/VideoCard';
import { SkeletonCardGrid, SkeletonVideoGrid } from '@/components/ui/SkeletonCard';
import StructuredData from '@/components/seo/StructuredData';

export const revalidate = 60;

// ---------------------------------------------------------------------------
// Shared Section Header
// ---------------------------------------------------------------------------

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  viewAllHref?: string;
  viewAllLabel?: string;
}

function SectionHeader({
  title,
  subtitle,
  icon,
  viewAllHref,
  viewAllLabel = 'View All',
}: SectionHeaderProps) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/15 to-violet-500/15 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
          {icon}
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {viewAllHref && (
        <Link
          href={viewAllHref}
          className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 shrink-0 group"
        >
          <span>{viewAllLabel}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Async Data Sections (Prisma with Mock Fallback)
// ---------------------------------------------------------------------------

async function TrendingSongsSection() {
  let songs;
  try {
    songs = await prisma.song.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { pageViews: 'desc' },
      take: 10,
    });
  } catch {
    songs = [...mockSongs].sort((a, b) => b.pageViews - a.pageViews).slice(0, 10);
  }

  return <SongGrid songs={songs} priorityCount={5} />;
}

async function LatestSongsSection() {
  let songs;
  try {
    songs = await prisma.song.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
      take: 10,
    });
  } catch {
    songs = [...mockSongs]
      .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
      .slice(0, 10);
  }

  return <SongGrid songs={songs} priorityCount={0} />;
}

async function PopularMp3Section() {
  let songs;
  try {
    songs = await prisma.song.findMany({
      where: { status: 'PUBLISHED', mp3Available: true },
      orderBy: { mp3Downloads: 'desc' },
      take: 8,
    });
  } catch {
    songs = [...mockSongs]
      .filter((s) => s.mp3Available)
      .sort((a, b) => b.mp3Downloads - a.mp3Downloads)
      .slice(0, 8);
  }

  return <SongGrid songs={songs} className="lg:grid-cols-4" priorityCount={0} />;
}

async function PopularVideosSection() {
  let videos;
  try {
    videos = await prisma.song.findMany({
      where: { status: 'PUBLISHED', mp4Available: true },
      orderBy: { mp4Downloads: 'desc' },
      take: 8,
    });
  } catch {
    videos = [...mockSongs]
      .filter((s) => s.mp4Available)
      .sort((a, b) => b.mp4Downloads - a.mp4Downloads)
      .slice(0, 8);
  }

  if (!videos || videos.length === 0) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-10">
        No videos available.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {videos.map((video) => (
        <VideoCard key={video.id} video={video} />
      ))}
    </div>
  );
}

const categoryVisuals: Record<string, { icon: React.ReactNode; gradient: string }> = {
  bollywood: {
    icon: <Sparkles className="w-5 h-5" />,
    gradient: 'from-rose-500/15 to-orange-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20',
  },
  'punjabi-pop': {
    icon: <Flame className="w-5 h-5" />,
    gradient: 'from-indigo-500/15 to-violet-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  },
  punjabi: {
    icon: <Disc3 className="w-5 h-5" />,
    gradient: 'from-amber-500/15 to-yellow-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  hindi: {
    icon: <Music2 className="w-5 h-5" />,
    gradient: 'from-sky-500/15 to-indigo-500/15 text-sky-600 dark:text-sky-400 border-sky-500/20',
  },
  romantic: {
    icon: <Heart className="w-5 h-5" />,
    gradient: 'from-pink-500/15 to-rose-500/15 text-pink-600 dark:text-pink-400 border-pink-500/20',
  },
  'party-anthems': {
    icon: <Headphones className="w-5 h-5" />,
    gradient: 'from-violet-500/15 to-purple-500/15 text-violet-600 dark:text-violet-400 border-violet-500/20',
  },
  bhangra: {
    icon: <Radio className="w-5 h-5" />,
    gradient: 'from-emerald-500/15 to-teal-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  haryanvi: {
    icon: <Mic2 className="w-5 h-5" />,
    gradient: 'from-cyan-500/15 to-blue-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
  },
};

async function CategoriesSection() {
  let categories;
  try {
    categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      take: 12,
    });
  } catch {
    categories = mockCategories;
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
      {categories.map((cat) => {
        const visual = categoryVisuals[cat.slug] ?? {
          icon: <Music className="w-5 h-5" />,
          gradient:
            'from-indigo-500/15 to-violet-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
        };
        return (
          <Link
            key={cat.id}
            href={`/category/${cat.slug}`}
            className="group flex items-center gap-3.5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
          >
            <div
              className={`w-11 h-11 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${visual.gradient}`}
            >
              {visual.icon}
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-sm sm:text-base text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate transition-colors">
                {cat.name}
              </h3>
              {cat.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {cat.description}
                </p>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

async function RecentlyAddedSection() {
  let songs;
  try {
    songs = await prisma.song.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { createdAt: 'desc' },
      take: 6,
    });
  } catch {
    songs = [...mockSongs]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 6);
  }

  return <SongGrid songs={songs} className="lg:grid-cols-3 xl:grid-cols-6" priorityCount={0} />;
}

async function MostDownloadedSection() {
  let songs;
  try {
    const candidates = await prisma.song.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: [{ mp3Downloads: 'desc' }, { mp4Downloads: 'desc' }],
      take: 24,
    });
    songs = [...candidates]
      .sort(
        (a, b) =>
          b.mp3Downloads + b.mp4Downloads - (a.mp3Downloads + a.mp4Downloads)
      )
      .slice(0, 6);
  } catch {
    songs = [...mockSongs]
      .sort(
        (a, b) =>
          b.mp3Downloads + b.mp4Downloads - (a.mp3Downloads + a.mp4Downloads)
      )
      .slice(0, 6);
  }

  return <SongGrid songs={songs} className="lg:grid-cols-3 xl:grid-cols-6" priorityCount={0} />;
}

function SkeletonCategoryGrid() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="h-20 rounded-xl border border-slate-200 dark:border-slate-800 skeleton"
        />
      ))}
    </div>
  );
}

async function FeaturedArtistsSection() {
  let artists;
  try {
    artists = await prisma.artist.findMany({
      orderBy: { name: 'asc' },
      take: 7,
    });
  } catch {
    artists = mockArtists.slice(0, 7);
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
      {artists.map((artist) => (
        <Link
          key={artist.id}
          href={`/artist/${artist.slug}`}
          className="group flex flex-col items-center text-center p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
        >
          <div className="relative w-20 h-20 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 mb-3">
            {artist.image ? (
              <Image
                src={artist.image}
                alt={artist.name}
                fill
                sizes="80px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500/20 to-violet-500/20">
                <Mic2 className="w-7 h-7 text-indigo-500" />
              </div>
            )}
          </div>
          <span className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate w-full transition-colors">
            {artist.name}
          </span>
        </Link>
      ))}
    </div>
  );
}

async function RelatedAlbumsSection() {
  interface AlbumItem {
    name: string;
    slug: string;
    artist: string;
    cover: string | null;
    year: number | null;
  }

  let songs;
  try {
    songs = await prisma.song.findMany({
      where: { status: 'PUBLISHED', album: { not: null } },
      orderBy: { pageViews: 'desc' },
      take: 30,
      select: { album: true, artist: true, thumbnail: true, releaseYear: true },
    });
  } catch {
    songs = mockSongs.map((s) => ({
      album: s.album,
      artist: s.artist,
      thumbnail: s.thumbnail,
      releaseYear: s.releaseYear,
    }));
  }

  const albumMap = new Map<string, AlbumItem>();
  for (const s of songs) {
    if (!s.album || s.album.toLowerCase() === 'single') continue;
    const albumSlug = slugify(s.album);
    if (!albumSlug || albumMap.has(albumSlug)) continue;
    albumMap.set(albumSlug, {
      name: s.album,
      slug: albumSlug,
      artist: s.artist,
      cover: s.thumbnail ?? null,
      year: s.releaseYear ?? null,
    });
    if (albumMap.size >= 6) break;
  }

  const albums = Array.from(albumMap.values());
  if (albums.length === 0) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {albums.map((album) => (
        <Link
          key={album.slug}
          href={`/album/${album.slug}`}
          className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
        >
          <div className="relative aspect-square bg-slate-100 dark:bg-slate-800 overflow-hidden">
            {album.cover ? (
              <Image
                src={album.cover}
                alt={album.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500/20 to-violet-500/20">
                <Disc3 className="w-9 h-9 text-indigo-500" />
              </div>
            )}
          </div>
          <div className="p-3">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate transition-colors">
              {album.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {album.artist}
              {album.year ? ` · ${album.year}` : ''}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Quick hero search tags
// ---------------------------------------------------------------------------

const quickSearches = [
  { label: 'Punjabi Songs', href: '/category/punjabi' },
  { label: 'Bollywood Hits', href: '/category/bollywood' },
  { label: 'Arijit Singh', href: '/artist/arijit-singh' },
  { label: 'AP Dhillon', href: '/artist/ap-dhillon' },
  { label: 'Diljit Dosanjh', href: '/artist/diljit-dosanjh' },
];

// ---------------------------------------------------------------------------
// Homepage Component
// ---------------------------------------------------------------------------

export default function HomePage() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com';
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? 'MelodX';

  return (
    <>
      <StructuredData type="WebSite" name={siteName} url={siteUrl} />

      {/* 1. Hero Search Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800/80 bg-gradient-to-br from-indigo-50 via-white to-violet-50 dark:from-slate-950 dark:via-indigo-950/30 dark:to-violet-950/30">
        {/* Decorative ambient glow */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-violet-500/10 blur-3xl" />
        </div>

        <div className="relative container mx-auto px-4 max-w-5xl py-14 sm:py-20 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100/80 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-5">
            <Music2 className="w-3.5 h-3.5" />
            <span>320kbps MP3 &amp; 1080p HD MP4 Downloads</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4 text-balance">
            Discover &amp; Download{' '}
            <span className="gradient-primary-text">Trending Music</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-8">
            Stream and download the latest Punjabi, Hindi, and Bollywood songs in crisp MP3
            audio and full HD MP4 music videos.
          </p>

          {/* Large centered Hero Search Bar */}
          <div className="max-w-2xl mx-auto">
            <SearchBar
              placeholder="Search songs, artists, albums..."
              className="shadow-lg shadow-indigo-500/10 rounded-xl"
            />
          </div>

          {/* Quick search suggestions */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            <span className="text-xs text-slate-500 dark:text-slate-400">Popular:</span>
            {quickSearches.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-3 py-1 rounded-full text-xs font-medium bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-7xl py-10 space-y-14">
        {/* 2. Trending Songs (10 items) */}
        <section>
          <SectionHeader
            title="Trending Songs"
            subtitle="Most viewed tracks right now"
            icon={<Flame className="w-5 h-5" />}
            viewAllHref="/trending"
          />
          <Suspense fallback={<SkeletonCardGrid count={10} />}>
            <TrendingSongsSection />
          </Suspense>
        </section>

        {/* 3. Latest Songs (10 items) */}
        <section>
          <SectionHeader
            title="Latest Songs"
            subtitle="Fresh releases added to MelodX"
            icon={<Clock className="w-5 h-5" />}
            viewAllHref="/latest"
          />
          <Suspense fallback={<SkeletonCardGrid count={10} />}>
            <LatestSongsSection />
          </Suspense>
        </section>

        {/* 4. Popular MP3 Downloads (8 items) */}
        <section>
          <SectionHeader
            title="Popular MP3 Downloads"
            subtitle="High-bitrate 320kbps audio tracks"
            icon={<Music className="w-5 h-5" />}
            viewAllHref="/popular"
          />
          <Suspense fallback={<SkeletonCardGrid count={8} />}>
            <PopularMp3Section />
          </Suspense>
        </section>

        {/* 5. Popular Video Downloads (8 items) */}
        <section>
          <SectionHeader
            title="Popular Video Downloads"
            subtitle="Full HD 1080p MP4 music videos"
            icon={<Video className="w-5 h-5" />}
            viewAllHref="/popular"
          />
          <Suspense fallback={<SkeletonVideoGrid count={8} />}>
            <PopularVideosSection />
          </Suspense>
        </section>

        {/* 6. Music Categories */}
        <section id="categories" className="scroll-mt-20">
          <SectionHeader
            title="Music Categories"
            subtitle="Browse by language, mood, and genre"
            icon={<Grid3X3 className="w-5 h-5" />}
            viewAllHref="/search"
            viewAllLabel="Explore All"
          />
          <Suspense fallback={<SkeletonCategoryGrid />}>
            <CategoriesSection />
          </Suspense>
        </section>

        {/* 7. Recently Added (6 items) */}
        <section>
          <SectionHeader
            title="Recently Added"
            subtitle="Just uploaded to the catalog"
            icon={<Sparkles className="w-5 h-5" />}
            viewAllHref="/latest"
          />
          <Suspense fallback={<SkeletonCardGrid count={6} />}>
            <RecentlyAddedSection />
          </Suspense>
        </section>

        {/* 8. Most Downloaded (6 items) */}
        <section>
          <SectionHeader
            title="Most Downloaded"
            subtitle="All-time fan favorites across MP3 & MP4"
            icon={<Download className="w-5 h-5" />}
            viewAllHref="/popular"
          />
          <Suspense fallback={<SkeletonCardGrid count={6} />}>
            <MostDownloadedSection />
          </Suspense>
        </section>

        {/* 9. Featured Artists */}
        <section>
          <SectionHeader
            title="Featured Artists"
            subtitle="Explore discographies by top Punjabi & Hindi singers"
            icon={<Mic2 className="w-5 h-5" />}
            viewAllHref="/search"
            viewAllLabel="Browse All"
          />
          <Suspense fallback={<SkeletonCategoryGrid />}>
            <FeaturedArtistsSection />
          </Suspense>
        </section>

        {/* 10. Related Albums */}
        <section>
          <SectionHeader
            title="Related Albums"
            subtitle="Popular soundtracks, EPs, and album collections"
            icon={<Disc3 className="w-5 h-5" />}
            viewAllHref="/search"
            viewAllLabel="Explore Albums"
          />
          <Suspense fallback={<SkeletonCardGrid count={6} />}>
            <RelatedAlbumsSection />
          </Suspense>
        </section>
      </div>
    </>
  );
}
