import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth/options';
import SongForm from '@/components/admin/SongForm';

export const dynamic = 'force-dynamic';

export default async function NewContentPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/admin/login');

  const allowedCdnHosts = (process.env.ALLOWED_CDN_HOSTS ?? '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  return <SongForm mode="create" allowedCdnHosts={allowedCdnHosts} />;
}
