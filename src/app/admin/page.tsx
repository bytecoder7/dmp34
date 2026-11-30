import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth/options';

export const dynamic = 'force-dynamic';

export default async function AdminIndexPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/admin/login');
  }
  redirect('/admin/dashboard');
}
