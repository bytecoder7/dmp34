import type { Metadata } from 'next';
import { ShieldAlert, Mail, FileWarning, CheckCircle2 } from 'lucide-react';
import Breadcrumb from '@/components/layout/Breadcrumb';
import { buildSeoMeta } from '@/lib/utils/seo';

export const metadata: Metadata = buildSeoMeta({
  title: 'DMCA & Copyright Takedown Policy – MelodX',
  description:
    'MelodX respects copyright law. Submit a DMCA takedown request or review our copyright compliance procedures.',
  url: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com'}/dmca`,
});

export default function DmcaPage() {
  return (
    <main className="container mx-auto px-4 py-10 max-w-4xl space-y-10">
      <Breadcrumb items={[{ label: 'DMCA Policy' }]} />

      <header className="space-y-3 border-b border-border pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 text-xs font-semibold">
          <ShieldAlert className="w-3.5 h-3.5" />
          Copyright Compliance
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
          DMCA &amp; Copyright Takedown Policy
        </h1>
        <p className="text-muted-foreground leading-relaxed">
          MelodX respects the intellectual property rights of artists, labels, and creators. We do
          not store copyrighted media on our servers and enforce strict source allowlisting. If you
          believe a page on MelodX links to or references your copyrighted work without
          authorization, we will remove it promptly upon receiving a valid DMCA notice.
        </p>
      </header>

      {/* Required elements */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-4">
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <FileWarning className="w-5 h-5 text-primary" />
          What to Include in Your Notice
        </h2>
        <ul className="space-y-2.5 text-sm text-muted-foreground">
          {[
            'Identification of the copyrighted work claimed to have been infringed.',
            'The exact MelodX URL(s) where the allegedly infringing reference appears.',
            'Your full legal name, organization (if applicable), and valid contact email address.',
            'A statement of good-faith belief that the disputed use is not authorized by the copyright owner, its agent, or the law.',
            'A statement under penalty of perjury that the information is accurate and that you are authorized to act on behalf of the owner.',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Static Form with mailto action */}
      <section className="rounded-xl border border-border bg-card p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-foreground">Submit a DMCA Takedown Request</h2>
          <p className="text-sm text-muted-foreground">
            Submitting this form opens your email client pre-addressed to our Designated Copyright
            Agent at <span className="font-medium text-foreground">dmca@melodx.com</span>.
          </p>
        </div>

        <form
          action="mailto:dmca@melodx.com"
          method="POST"
          encType="text/plain"
          className="space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="dmca-name" className="block text-sm font-medium text-foreground">
                Full Name / Rights Holder <span className="text-destructive">*</span>
              </label>
              <input
                id="dmca-name"
                name="name"
                type="text"
                required
                placeholder="e.g. Jane Doe / Music Label Inc."
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="dmca-email" className="block text-sm font-medium text-foreground">
                Email Address <span className="text-destructive">*</span>
              </label>
              <input
                id="dmca-email"
                name="email"
                type="email"
                required
                placeholder="you@label.com"
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dmca-url" className="block text-sm font-medium text-foreground">
              Infringing Content URL <span className="text-destructive">*</span>
            </label>
            <input
              id="dmca-url"
              name="contentUrl"
              type="url"
              required
              placeholder="https://melodx.com/song/example-mp3"
              className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dmca-description" className="block text-sm font-medium text-foreground">
              Description &amp; Proof of Ownership <span className="text-destructive">*</span>
            </label>
            <textarea
              id="dmca-description"
              name="description"
              rows={5}
              required
              placeholder="Describe the copyrighted work, include links to official releases, and confirm your good-faith statement..."
              className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gradient-primary text-white text-sm font-semibold shadow hover:opacity-90 transition-opacity"
          >
            <Mail className="w-4 h-4" />
            Send Takedown Request
          </button>
        </form>
      </section>
    </main>
  );
}
