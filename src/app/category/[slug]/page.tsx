import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FileMusic } from 'lucide-react';
import { prisma, withDbFallback } from '@/lib/db/prisma';
import { mockSongs, mockCategories } from '@/lib/db/mock-data';
import {
  matchCategorySlug,
  paginate,
  type PublicSong,
} from '@/lib/db/song-queries';
import { buildCategoryMetadata } from '@/lib/utils/seo';
import Breadcrumb from '@/components/layout/Breadcrumb';
import SongGrid from '@/components/song/SongGrid';
import Pagination from '@/components/content/Pagination';

const PER_PAGE = 24;
export const revalidate = 300;

interface CategoryPageProps {
  params: { slug: string };
  searchParams: { page?: string };
}

const EXTRA_CATEGORY_DESCRIPTIONS: Record<string, { name: string; description: string }> = {
  tamil: {
    name: 'Tamil',
    description: 'Top Tamil film soundtracks and independent releases in MP3 and MP4.',
  },
  telugu: {
    name: 'Telugu',
    description: 'Trending Telugu hits in high quality audio and video.',
  },
};

async function getCategoryData(slug: string, page: number) {
  const normalized = slug.toLowerCase();

  return withDbFallback(
    async () => {
      const category = await prisma.category.findUnique({ where: { slug: normalized } });
      const allPublished = (await prisma.song.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: { publishedAt: 'desc' },
      })) as unknown as PublicSong[];

      const matched = allPublished.filter(
        (s) => s.categoryId === category?.id || matchCategorySlug(s, normalized)
      );

      const mockMeta =
        mockCategories.find((c) => c.slug === normalized) ??
        EXTRA_CATEGORY_DESCRIPTIONS[normalized];
      const meta = category ?? mockMeta;
      if (!meta && matched.length === 0) return null;

      const name =
        meta?.name ??
        normalized
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
      const description =
        meta?.description ?? `Browse and download ${name} MP3 songs and MP4 videos on MelodX.`;

      return {
        name,
        description,
        ...paginate(matched, page, PER_PAGE),
      };
    },
    () => {
      const matched = mockSongs.filter((s) => matchCategorySlug(s, normalized));
      const meta =
        mockCategories.find((c) => c.slug === normalized) ??
        EXTRA_CATEGORY_DESCRIPTIONS[normalized];

      if (!meta && matched.length === 0) return null;

      const name =
        meta?.name ??
        normalized
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
      const description =
        meta?.description ?? `Browse and download ${name} MP3 songs and MP4 videos on MelodX.`;

      return {
        name,
        description,
        ...paginate(matched, page, PER_PAGE),
      };
    }
  );
}

export async function generateMetadata({ params, searchParams }: CategoryPageProps): Promise<Metadata> {
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);
  const data = await getCategoryData(params.slug, page);
  if (!data) return { title: 'Category Not Found' };

  return buildCategoryMetadata({
    slug: params.slug,
    name: data.name,
    description: data.description,
  });
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const requestedPage = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);
  const data = await getCategoryData(params.slug, requestedPage);
  if (!data) notFound();

  return (
    <main className="container mx-auto px-4 py-8 max-w-7xl space-y-8">
      <Breadcrumb
        items={[
          { label: 'Categories', href: '/search' },
          { label: data.name },
        ]}
      />

      <header className="rounded-2xl border border-border bg-gradient-to-r from-indigo-600/10 via-violet-600/5 to-transparent p-6 sm:p-8 space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-wider">
          <FileMusic className="w-4 h-4" />
          Music Category · {data.total} {data.total === 1 ? 'track' : 'tracks'}
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">{data.name}</h1>
        <p className="text-muted-foreground max-w-2xl">{data.description}</p>
      </header>

      {data.items.length > 0 ? (
        <>
          <SongGrid songs={data.items} />
          <Pagination
            currentPage={data.currentPage}
            totalPages={data.totalPages}
            basePath={`/category/${params.slug}`}
            searchParams={searchParams}
          />
        </>
      ) : (
        <div className="rounded-xl border border-border bg-card p-10 text-center space-y-3">
          <p className="text-foreground font-medium">No tracks published in this category yet.</p>
          <p className="text-sm text-muted-foreground">
            Explore our{' '}
            <Link href="/trending" className="text-primary hover:underline">
              trending tracks
            </Link>{' '}
            or{' '}
            <Link href="/search" className="text-primary hover:underline">
              search the full catalog
            </Link>
            .
          </p>
        </div>
      )}
    </main>
  );
}
