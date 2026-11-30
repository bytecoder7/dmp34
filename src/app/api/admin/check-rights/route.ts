import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAdminSession } from '@/lib/auth/session';
import { checkRightsInfo } from '@/lib/gemini/rights-checker';

const checkRightsSchema = z.object({
  licenseInfo: z.string().trim().default(''),
  sourceUrl: z.string().trim().default(''),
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

  const parsed = checkRightsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await checkRightsInfo(
      parsed.data.licenseInfo || 'No license information provided.',
      parsed.data.sourceUrl || 'Not specified'
    );

    return NextResponse.json(result);
  } catch (err) {
    console.error('[api/admin/check-rights] Error:', err);
    return NextResponse.json(
      { error: 'Failed to check rights information.' },
      { status: 500 }
    );
  }
}
