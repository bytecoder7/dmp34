'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { SessionProvider, signOut } from 'next-auth/react';
import type { Session } from 'next-auth';
import Link from 'next/link';
import {
  Music,
  LayoutDashboard,
  FileText,
  PlusCircle,
  BarChart3,
  Image as ImageIcon,
  Menu,
  X,
  LogOut,
  ChevronRight,
  User,
} from 'lucide-react';

const navItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/content', label: 'Content', icon: FileText },
  { href: '/admin/content/new', label: 'Add New', icon: PlusCircle },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/media', label: 'Media', icon: ImageIcon },
];

function isItemActive(pathname: string, href: string): boolean {
  if (href === '/admin/dashboard') return pathname === '/admin/dashboard';
  if (href === '/admin/content') {
    return (
      pathname === '/admin/content' ||
      (pathname.startsWith('/admin/content/') && !pathname.startsWith('/admin/content/new'))
    );
  }
  return pathname.startsWith(href);
}

function SidebarContent({
  pathname,
  userName,
  userEmail,
  onClose,
}: {
  pathname: string;
  userName: string;
  userEmail: string;
  onClose?: () => void;
}) {
  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-white/10">
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="flex items-center justify-center w-9 h-9 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl shadow-lg">
          <Music className="w-5 h-5 text-white" />
        </div>
        <div>
          <span className="text-white font-bold text-lg leading-none">MelodX</span>
          <p className="text-slate-400 text-xs mt-0.5">Admin Studio</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="ml-auto text-slate-400 hover:text-white transition lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = isItemActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                active
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25'
                  : 'text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.label}</span>
              {active && <ChevronRight className="w-4 h-4 ml-auto" />}
            </Link>
          );
        })}
      </nav>

      {/* User & Logout */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5 mb-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center flex-shrink-0">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium truncate">{userName}</p>
            <p className="text-slate-400 text-xs truncate">{userEmail}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/admin/login' })}
          className="flex items-center gap-3 w-full px-4 py-2.5 text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

export function AdminAuthProvider({
  session,
  children,
}: {
  session: Session | null;
  children: React.ReactNode;
}) {
  return <SessionProvider session={session}>{children}</SessionProvider>;
}

export default function AdminShell({
  session,
  children,
}: {
  session: Session;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const userName = session.user?.name ?? 'Admin';
  const userEmail = session.user?.email ?? 'admin@melodx.local';
  const activeNav = navItems.find((item) => isItemActive(pathname, item.href));

  return (
    <SessionProvider session={session}>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:w-64 lg:flex-shrink-0">
          <div className="sticky top-16 h-[calc(100vh-4rem)]">
            <SidebarContent
              pathname={pathname}
              userName={userName}
              userEmail={userEmail}
            />
          </div>
        </aside>

        {/* Mobile Drawer Backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Mobile Drawer */}
        <aside
          className={`fixed inset-y-0 left-0 z-[60] w-64 transform transition-transform duration-300 ease-in-out lg:hidden ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <SidebarContent
            pathname={pathname}
            userName={userName}
            userEmail={userEmail}
            onClose={() => setSidebarOpen(false)}
          />
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Admin Top Bar */}
          <header className="sticky top-16 z-30 flex items-center gap-4 px-6 py-3.5 bg-slate-950/95 backdrop-blur border-b border-white/10">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="text-slate-400 hover:text-white transition lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="flex-1 min-w-0">
              <h2 className="text-white font-semibold text-sm truncate">
                {activeNav?.label ?? 'Admin Panel'}
              </h2>
            </div>

            <div className="hidden sm:flex items-center gap-2.5 text-sm">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center">
                <User className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-medium text-white">{userName}</span>
            </div>

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/admin/login' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition text-sm"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </header>

          <div className="flex-1 p-6">{children}</div>
        </div>
      </div>
    </SessionProvider>
  );
}
