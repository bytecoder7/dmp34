import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, MessageSquare, Clock, ShieldCheck } from 'lucide-react';
import Breadcrumb from '@/components/layout/Breadcrumb';
import { buildSeoMeta } from '@/lib/utils/seo';

export const metadata: Metadata = buildSeoMeta({
  title: 'Contact MelodX – Support, Song Requests & Feedback',
  description:
    'Get in touch with the MelodX team for song requests, broken link reports, partnerships, or general inquiries.',
  url: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com'}/contact`,
});

export default function ContactPage() {
  return (
    <main className="container mx-auto px-4 py-10 max-w-5xl space-y-10">
      <Breadcrumb items={[{ label: 'Contact' }]} />

      <header className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">Contact Us</h1>
        <p className="text-muted-foreground max-w-2xl">
          Have a song request, metadata correction, partnership inquiry, or technical issue? Send us
          a message and our team will respond as soon as possible.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Contact Form */}
        <section className="lg:col-span-2 rounded-xl border border-border bg-card p-6 sm:p-8 space-y-6">
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            Send a Message
          </h2>

          <form
            action="mailto:support@melodx.com"
            method="POST"
            encType="text/plain"
            className="space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="contact-name" className="block text-sm font-medium text-foreground">
                  Your Name <span className="text-destructive">*</span>
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-email" className="block text-sm font-medium text-foreground">
                  Email Address <span className="text-destructive">*</span>
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-subject" className="block text-sm font-medium text-foreground">
                Topic <span className="text-destructive">*</span>
              </label>
              <select
                id="contact-subject"
                name="subject"
                defaultValue="General Inquiry"
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="General Inquiry">General Inquiry</option>
                <option value="Song Request">Song / Music Video Request</option>
                <option value="Metadata Fix">Metadata or Track Correction</option>
                <option value="Broken Link">Report a Broken Download</option>
                <option value="Partnership">Artist / Label Partnership</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-message" className="block text-sm font-medium text-foreground">
                Message <span className="text-destructive">*</span>
              </label>
              <textarea
                id="contact-message"
                name="message"
                rows={5}
                required
                placeholder="Tell us how we can help..."
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gradient-primary text-white text-sm font-semibold shadow hover:opacity-90 transition-opacity"
            >
              <Mail className="w-4 h-4" />
              Send Message
            </button>
          </form>
        </section>

        {/* Info Sidebar */}
        <aside className="space-y-5">
          <div className="rounded-xl border border-border bg-card p-6 space-y-3">
            <div className="flex items-center gap-2 text-foreground font-semibold">
              <Mail className="w-4 h-4 text-primary" />
              Direct Email
            </div>
            <p className="text-sm text-muted-foreground">
              General support:{' '}
              <a href="mailto:support@melodx.com" className="text-primary hover:underline">
                support@melodx.com
              </a>
            </p>
            <p className="text-sm text-muted-foreground">
              Privacy inquiries:{' '}
              <a href="mailto:privacy@melodx.com" className="text-primary hover:underline">
                privacy@melodx.com
              </a>
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 space-y-2">
            <div className="flex items-center gap-2 text-foreground font-semibold">
              <Clock className="w-4 h-4 text-primary" />
              Response Time
            </div>
            <p className="text-sm text-muted-foreground">
              We typically respond to all inquiries within 24–48 business hours.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 space-y-2">
            <div className="flex items-center gap-2 text-foreground font-semibold">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Copyright Notice?
            </div>
            <p className="text-sm text-muted-foreground">
              For takedown requests, please use our dedicated{' '}
              <Link href="/dmca" className="text-primary hover:underline font-medium">
                DMCA Takedown form
              </Link>{' '}
              for expedited processing.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
