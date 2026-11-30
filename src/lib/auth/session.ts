import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from './options';

export async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return {
      session: null,
      unauthorizedResponse: NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      ),
    };
  }
  return { session, unauthorizedResponse: null };
}
