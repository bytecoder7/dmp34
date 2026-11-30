import { NextResponse, type NextRequest } from 'next/server';
import { Prisma, type Status } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { requireAdminSession } from '@/lib/auth/session';
import {
  songInputSchema,
  validateMediaUrlsAgainstAllowlist,
  resolveArtistAndCategory,
  resolveUniqueSlugs,
  normalizeEmbedId,
} from '@/lib/admin/song-schema';

export async function GET(req: NextRequest) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const { searchParams } = req.nextUrl;
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(searchParams.get('limit') ?? '20') || 20)
  );
  const statusParam = searchParams.get('status')?.toUpperCase();
  const search = searchParams.get('search')?.trim();
  const category = searchParams.get('category')?.trim();
  const language = searchParams.get('language')?.trim();

  const where: Prisma.SongWhereInput = {};
  if (
    statusParam &&
    statusParam !== 'ALL' &&
    ['DRAFT', 'PUBLISHED', 'UNLISTED', 'REMOVED'].includes(statusParam)
  ) {
    where.status = statusParam as Status;
  }
  if (category) {
    where.category = category;
  }
  if (language) {
    where.language = language;
  }
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { artist: { contains: search, mode: 'insensitive' } },
      { album: { contains: search, mode: 'insensitive' } },
    ];
  }

  try {
    const [songs, total] = await Promise.all([
      prisma.song.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.song.count({ where }),
    ]);

    return NextResponse.json({
      songs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error('[api/admin/content GET] Database error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch songs.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = songInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const allowCheck = validateMediaUrlsAgainstAllowlist(data);
  if (!allowCheck.valid) {
    return NextResponse.json({ error: allowCheck.error }, { status: 400 });
  }

  try {
    const [{ slug, mp3Slug, mp4Slug }, { artistId, categoryId }] =
      await Promise.all([
        resolveUniqueSlugs(data),
        resolveArtistAndCategory(data.artist, data.category ?? null),
      ]);

    const song = await prisma.song.create({
      data: {
        slug,
        title: data.title,
        artist: data.artist,
        featuredArtists: data.featuredArtists,
        album: data.album,
        category: data.category,
        language: data.language,
        genre: data.genre,
        releaseYear: data.releaseYear ?? null,
        recordLabel: data.recordLabel,
        description: data.description,
        thumbnail: data.thumbnail,
        thumbnailAlt: data.thumbnailAlt,
        youtubeUrl: data.youtubeUrl,
        youtubeEmbedId: normalizeEmbedId(data),
        mp3Url: data.mp3Url,
        mp4Url: data.mp4Url,
        mp3Available: data.mp3Available,
        mp4Available: data.mp4Available,
        mp3Slug,
        mp4Slug,
        licenseInfo: data.licenseInfo,
        sourceAllowlisted: allowCheck.sourceAllowlisted,
        seoTitleMp3: data.seoTitleMp3,
        seoTitleMp4: data.seoTitleMp4,
        metaDescMp3: data.metaDescMp3,
        metaDescMp4: data.metaDescMp4,
        h1Mp3: data.h1Mp3,
        h1Mp4: data.h1Mp4,
        introMp3: data.introMp3,
        introMp4: data.introMp4,
        status: data.status,
        publishedAt: data.status === 'PUBLISHED' ? new Date() : null,
        artistId,
        categoryId,
      },
    });

    return NextResponse.json({ song }, { status: 201 });
  } catch (err) {
    console.error('[api/admin/content POST] Error creating song:', err);
    return NextResponse.json(
      { error: 'Failed to create song.' },
      { status: 500 }
    );
  }
}
