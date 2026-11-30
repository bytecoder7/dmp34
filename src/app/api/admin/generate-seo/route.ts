import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAdminSession } from '@/lib/auth/session';
import { generateSeoContent } from '@/lib/gemini/seo-generator';
import { analyzeThumbnail } from '@/lib/gemini/image-analyzer';

const generateSeoSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  artist: z.string().trim().min(1, 'Artist is required'),
  album: z.string().trim().optional(),
  genre: z.string().trim().optional(),
  language: z.string().trim().optional(),
  category: z.string().trim().optional(),
  thumbnail: z.string().trim().url().optional(),
});

export async function POST(req: NextRequest) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = generateSeoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const { thumbnail, ...songInput } = parsed.data;
    const [seo, thumbAnalysis] = await Promise.all([
      generateSeoContent(songInput),
      thumbnail ? analyzeThumbnail(thumbnail) : Promise.resolve(null),
    ]);

    return NextResponse.json({
      ...seo,
      ...(thumbAnalysis ? { thumbnailAlt: thumbAnalysis.altText } : {}),
    });
  } catch (err) {
    console.error('[api/admin/generate-seo] Error:', err);
    return NextResponse.json(
      { error: 'Failed to generate SEO content.' },
      { status: 500 }
    );
  }
}
