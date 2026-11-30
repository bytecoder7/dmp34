import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumb from '@/components/layout/Breadcrumb';
import { buildSeoMeta } from '@/lib/utils/seo';

export const metadata: Metadata = buildSeoMeta({
  title: 'Terms & Conditions – MelodX',
  description:
    'Review the Terms and Conditions governing your use of MelodX, permitted personal use, download rules, and intellectual property notices.',
  url: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com'}/terms`,
});

const LAST_UPDATED = 'November 30, 2026';

export default function TermsPage() {
  return (
    <main className="container mx-auto px-4 py-10 max-w-4xl space-y-8">
      <Breadcrumb items={[{ label: 'Terms & Conditions' }]} />

      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">Terms &amp; Conditions</h1>
        <p className="text-sm text-muted-foreground">Effective date: {LAST_UPDATED}</p>
      </header>

      <div className="space-y-8 text-sm sm:text-base text-muted-foreground leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">1. Acceptance of Terms</h2>
          <p>
            By accessing or using MelodX, you agree to be bound by these Terms &amp; Conditions and
            our{' '}
            <Link href="/privacy" className="text-primary hover:underline">
              Privacy Policy
            </Link>
            . If you do not agree with any part of these terms, please discontinue use of the
            website immediately.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">2. Nature of the Service</h2>
          <p>
            MelodX is a music metadata directory and discovery interface. We index publicly
            available music information, embed authorized third-party players, and link only to
            explicitly allowlisted media distribution hosts. MelodX does not host copyrighted audio
            or video files on its own servers.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">3. Download &amp; Usage Rules</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              <strong className="text-foreground">Personal, Non-Commercial Use:</strong> Any media
              files accessed through allowlisted links are strictly for personal, offline
              listening or promotional evaluation where permitted by the rights holder.
            </li>
            <li>
              <strong className="text-foreground">No Redistribution or Commercial Exploitation:</strong>{' '}
              You may not sell, re-upload, broadcast, or commercially redistribute any tracks or
              music videos accessed via MelodX without express written authorization from the
              copyright owner.
            </li>
            <li>
              <strong className="text-foreground">No Automated Scraping or Abuse:</strong> Automated
              bulk downloading, rate-limit circumvention, hotlinking, or probing of{' '}
              <code className="text-xs px-1.5 py-0.5 rounded bg-muted">/api/download</code> is
              strictly prohibited and may result in IP blocking.
            </li>
            <li>
              <strong className="text-foreground">Support Artists:</strong> If you enjoy a track, we
              encourage you to support the creators through official streaming services, concert
              tickets, and licensed music stores.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">4. Intellectual Property</h2>
          <p>
            All track titles, artist names, album artwork, music compositions, and video recordings
            remain the exclusive property of their respective artists, record labels, and rights
            holders. The MelodX brand name, interface design, and editorial descriptions are
            protected under applicable copyright and trademark laws.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">5. Copyright &amp; DMCA</h2>
          <p>
            We honor valid copyright claims promptly. If you are a copyright owner or authorized
            agent and believe any listing infringes your rights, please submit a notice on our{' '}
            <Link href="/dmca" className="text-primary hover:underline">
              DMCA Takedown page
            </Link>
            .
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">6. Disclaimer &amp; Liability</h2>
          <p>
            MelodX is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis
            without warranties of any kind, whether express or implied. To the fullest extent
            permitted by law, MelodX shall not be liable for any indirect, incidental, or
            consequential damages arising out of your use of the platform or third-party links.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">7. Changes to Terms</h2>
          <p>
            We reserve the right to update these Terms &amp; Conditions at any time. Continued use
            of MelodX after updates are published constitutes acceptance of the revised terms.
          </p>
        </section>
      </div>
    </main>
  );
}
