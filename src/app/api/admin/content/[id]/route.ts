import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireAdminSession } from '@/lib/auth/session';
import {
  songInputSchema,
  validateMediaUrlsAgainstAllowlist,
  resolveArtistAndCategory,
  resolveUniqueSlugs,
  normalizeEmbedId,
} from '@/lib/admin/song-schema';

interface RouteContext {
  params: { id: string };
}

export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const song = await prisma.song.findUnique({
      where: { id: params.id },
    });
    if (!song) {
      return NextResponse.json({ error: 'Song not found.' }, { status: 404 });
    }
    return NextResponse.json({ song });
  } catch (err) {
    console.error('[api/admin/content/[id] GET] Error:', err);
    return NextResponse.json(
      { error: 'Failed to load song.' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, { params }: RouteContext) {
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
    const existing = await prisma.song.findUnique({
      where: { id: params.id },
      select: { id: true, publishedAt: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Song not found.' }, { status: 404 });
    }

    const [{ mp3Slug, mp4Slug }, { artistId, categoryId }] =
      await Promise.all([
        resolveUniqueSlugs(data, params.id),
        resolveArtistAndCategory(data.artist, data.category ?? null),
      ]);

    const publishedAt =
      data.status === 'PUBLISHED'
        ? existing.publishedAt ?? new Date()
        : existing.publishedAt;

    const song = await prisma.song.update({
      where: { id: params.id },
      data: {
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
        publishedAt,
        artistId,
        categoryId,
      },
    });

    return NextResponse.json({ song });
  } catch (err) {
    console.error('[api/admin/content/[id] PUT] Error updating song:', err);
    return NextResponse.json(
      { error: 'Failed to update song.' },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const existing = await prisma.song.findUnique({
      where: { id: params.id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Song not found.' }, { status: 404 });
    }

    await prisma.song.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[api/admin/content/[id] DELETE] Error:', err);
    return NextResponse.json(
      { error: 'Failed to delete song.' },
      { status: 500 }
    );
  }
}
