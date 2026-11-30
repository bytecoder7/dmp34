import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumb from '@/components/layout/Breadcrumb';
import { buildSeoMeta } from '@/lib/utils/seo';

export const metadata: Metadata = buildSeoMeta({
  title: 'Privacy Policy – MelodX',
  description:
    'Read the MelodX Privacy Policy explaining what data we collect, how cookies and analytics work, and your rights under GDPR and international privacy laws.',
  url: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com'}/privacy`,
});

const LAST_UPDATED = 'November 30, 2026';

export default function PrivacyPage() {
  return (
    <main className="container mx-auto px-4 py-10 max-w-4xl space-y-8">
      <Breadcrumb items={[{ label: 'Privacy Policy' }]} />

      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground">Last updated: {LAST_UPDATED}</p>
      </header>

      <div className="space-y-8 text-sm sm:text-base text-muted-foreground leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">1. Introduction</h2>
          <p>
            MelodX (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) respects your privacy
            and is committed to protecting your personal data. This Privacy Policy describes how we
            collect, use, store, and safeguard information when you visit{' '}
            <span className="text-foreground font-medium">melodx.com</span> and use our music and
            video discovery services, in compliance with the General Data Protection Regulation
            (GDPR) and applicable data protection laws.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">2. Information We Collect</h2>
          <p>We minimize personal data collection. Depending on how you interact with MelodX, we may process:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              <strong className="text-foreground">Technical &amp; Usage Data:</strong> IP address
              (anonymized or temporarily hashed for rate limiting and security), browser user-agent,
              referring URL, pages visited, and search queries submitted on the site.
            </li>
            <li>
              <strong className="text-foreground">Preferences:</strong> Theme preference
              (light/dark/system) stored locally in your browser via <code className="text-xs px-1.5 py-0.5 rounded bg-muted">localStorage</code>.
            </li>
            <li>
              <strong className="text-foreground">Voluntary Communications:</strong> Information you
              voluntarily send to us via our Contact or DMCA forms (such as your name, email
              address, and message content).
            </li>
            <li>
              <strong className="text-foreground">Administrator Accounts:</strong> Authentication
              session cookies exclusively for authorized site administrators signing into the
              editorial panel.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">
            3. Legal Basis for Processing (GDPR)
          </h2>
          <p>For visitors in the European Economic Area (EEA) and the United Kingdom, we rely on the following legal bases:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              <strong className="text-foreground">Legitimate Interests:</strong> Maintaining site
              security, preventing automated abuse or DDoS attacks, caching search results, and
              counting aggregate track views/downloads without tracking individuals.
            </li>
            <li>
              <strong className="text-foreground">Consent:</strong> Where optional analytics or
              third-party embeds (such as YouTube players) require consent, you may manage or
              withdraw consent at any time.
            </li>
            <li>
              <strong className="text-foreground">Legal Obligation:</strong> Responding to valid
              copyright takedown requests (DMCA) or lawful regulatory requests.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">
            4. Cookies &amp; Third-Party Services
          </h2>
          <p>
            MelodX uses strictly necessary cookies for session integrity and security. Video pages
            may embed players from YouTube (<code className="text-xs px-1.5 py-0.5 rounded bg-muted">youtube.com</code>),
            which operate under Google&apos;s Privacy Policy when played. Search query enhancement
            never sends your personal identity or IP address to external AI APIs — only the
            de-identified search phrase is processed.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">5. Data Retention</h2>
          <p>
            Transient server logs and rate-limiting keys in Redis expire automatically (typically
            within seconds to 24 hours). Contact or DMCA correspondence is retained only as long as
            needed to resolve your request and meet statutory compliance obligations.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">6. Your GDPR Rights</h2>
          <p>Under the GDPR and equivalent laws, you have the right to:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Access the personal data we hold about you.</li>
            <li>Request correction of inaccurate or incomplete data.</li>
            <li>Request erasure (&ldquo;right to be forgotten&rdquo;) of your personal data.</li>
            <li>Restrict or object to processing based on legitimate interests.</li>
            <li>Request data portability in a structured, machine-readable format.</li>
            <li>Lodge a complaint with your local data protection supervisory authority.</li>
          </ul>
          <p>
            To exercise any of these rights, please contact our privacy team via the{' '}
            <Link href="/contact" className="text-primary hover:underline">
              Contact page
            </Link>{' '}
            or email <span className="text-foreground font-medium">privacy@melodx.com</span>.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">7. Children&apos;s Privacy</h2>
          <p>
            MelodX is not directed at children under 13 (or 16 in jurisdictions where applicable),
            and we do not knowingly collect personal information from minors.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">8. Policy Updates</h2>
          <p>
            We may revise this Privacy Policy periodically to reflect changes in our practices or
            legal requirements. Material changes will be indicated by updating the &ldquo;Last
            updated&rdquo; date above.
          </p>
        </section>
      </div>
    </main>
  );
}
