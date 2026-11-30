import { getServerSession } from 'next-auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth/options';
import AdminShell, { AdminAuthProvider } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  const headersList = headers();
  const pathname = headersList.get('x-pathname') ?? '';

  if (!session) {
    if (pathname === '/admin/login') {
      return <AdminAuthProvider session={null}>{children}</AdminAuthProvider>;
    }
    redirect('/admin/login');
  }

  if (pathname === '/admin/login') {
    redirect('/admin/dashboard');
  }

  return <AdminShell session={session}>{children}</AdminShell>;
}
