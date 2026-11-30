import { NextResponse, type NextRequest } from 'next/server';
import { requireAdminSession } from '@/lib/auth/session';
import {
  extractVideoId,
  fetchYouTubeMetadata,
  YouTubeApiError,
} from '@/lib/youtube/metadata';
import { parseYouTubeMetadata } from '@/lib/gemini/metadata-parser';
import { analyzeThumbnail } from '@/lib/gemini/image-analyzer';

export async function GET(req: NextRequest) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const urlParam = req.nextUrl.searchParams.get('url')?.trim() ?? '';
  if (!urlParam) {
    return NextResponse.json(
      { error: 'Missing required "url" query parameter.' },
      { status: 400 }
    );
  }

  const videoId = extractVideoId(urlParam);
  if (!videoId) {
    return NextResponse.json(
      { error: 'Invalid YouTube URL or video ID.' },
      { status: 400 }
    );
  }

  try {
    const yt = await fetchYouTubeMetadata(videoId);
    const thumbnail =
      yt.thumbnails.high?.url ||
      yt.thumbnails.medium?.url ||
      yt.thumbnails.default?.url ||
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    const [parsed, imageAnalysis] = await Promise.all([
      parseYouTubeMetadata(yt.title, yt.description, yt.channelTitle),
      thumbnail ? analyzeThumbnail(thumbnail) : Promise.resolve(null),
    ]);

    return NextResponse.json({
      title: yt.title,
      rawTitle: yt.title,
      artist: parsed.artist || yt.channelTitle || '',
      featuredArtists: parsed.featuredArtists,
      album: parsed.album,
      genre: parsed.genre,
      language: parsed.language,
      releaseYear: parsed.releaseYear,
      recordLabel: parsed.recordLabel,
      description: yt.description,
      thumbnail,
      thumbnailAlt: imageAnalysis?.altText ?? `${yt.title} thumbnail`,
      thumbnailQuality: imageAnalysis?.qualityScore ?? null,
      thumbnailWarnings: imageAnalysis?.warnings ?? [],
      embedId: yt.videoId,
      channelTitle: yt.channelTitle,
      publishedAt: yt.publishedAt,
      tags: yt.tags,
    });
  } catch (err) {
    if (err instanceof YouTubeApiError) {
      const statusMap: Record<YouTubeApiError['code'], number> = {
        INVALID_ID: 400,
        NOT_FOUND: 404,
        QUOTA_EXCEEDED: 429,
        API_ERROR: 502,
      };
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: statusMap[err.code] }
      );
    }

    console.error('[api/admin/youtube-meta] Unexpected error:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to fetch YouTube metadata.',
      },
      { status: 500 }
    );
  }
}
