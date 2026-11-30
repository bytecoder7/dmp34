'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Music2, Twitter, Instagram, Youtube, Facebook } from 'lucide-react';

const footerLinks = {
  Company: [
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/contact' },
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
    { label: 'DMCA', href: '/dmca' },
  ],
  Categories: [
    { label: 'Punjabi Songs', href: '/category/punjabi' },
    { label: 'Hindi Songs', href: '/category/hindi' },
    { label: 'Bollywood', href: '/category/bollywood' },
    { label: 'Punjabi Pop', href: '/category/punjabi-pop' },
    { label: 'Romantic', href: '/category/romantic' },
    { label: 'Haryanvi', href: '/category/haryanvi' },
  ],
  Discover: [
    { label: 'Latest Songs', href: '/latest' },
    { label: 'Trending Songs', href: '/trending' },
    { label: 'Most Downloaded', href: '/popular' },
    { label: 'Search Music', href: '/search' },
    { label: 'Party Anthems', href: '/category/party-anthems' },
  ],
};

const socials = [
  { icon: Twitter, label: 'Twitter', href: 'https://twitter.com' },
  { icon: Instagram, label: 'Instagram', href: 'https://instagram.com' },
  { icon: Youtube, label: 'YouTube', href: 'https://youtube.com' },
  { icon: Facebook, label: 'Facebook', href: 'https://facebook.com' },
];

export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 mt-16">
      <div className="container mx-auto px-4 max-w-7xl py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 group mb-3">
              <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center shadow">
                <Music2 className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-lg gradient-primary-text">MelodX</span>
            </Link>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
              Your one-stop destination for free Punjabi, Hindi &amp; Bollywood MP3 and MP4 music
              downloads.
            </p>
            <div className="flex items-center gap-3">
              {socials.map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="p-2 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([heading, links]) => (
            <div key={heading}>
              <h3 className="font-semibold text-sm uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-4">
                {heading}
              </h3>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      prefetch={false}
                      className="text-sm text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p>© {year} MelodX. All rights reserved.</p>
          <p>
            Made with ♪ for music lovers · For promotional use only · Authorized sources
          </p>
        </div>
      </div>
    </footer>
  );
}
