import type { Metadata } from 'next';
import Link from 'next/link';
import { Music2, ShieldCheck, Zap, Sparkles, Globe, Users } from 'lucide-react';
import Breadcrumb from '@/components/layout/Breadcrumb';
import { buildSeoMeta } from '@/lib/utils/seo';

export const metadata: Metadata = buildSeoMeta({
  title: 'About MelodX – Our Mission & Music Discovery Platform',
  description:
    'Learn about MelodX, our story, our mission to help listeners discover and access allowlisted MP3 audio and MP4 music videos seamlessly.',
  url: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com'}/about`,
});

const values = [
  {
    icon: Zap,
    title: 'Fast & Reliable Access',
    description:
      'Multi-chunk streaming downloads and cleanly organized track metadata ensure a frictionless experience on desktop and mobile.',
  },
  {
    icon: ShieldCheck,
    title: 'Rights & Allowlist First',
    description:
      'Every media link published on MelodX passes strict source allowlist checks and automated licensing review.',
  },
  {
    icon: Sparkles,
    title: 'AI-Assisted Discovery',
    description:
      'Powered by intelligent search normalization and semantic recommendations to help you find the exact song or music video you love.',
  },
  {
    icon: Globe,
    title: 'Multi-Language Catalog',
    description:
      'Celebrating Punjabi, Hindi, Bollywood, Haryanvi, Tamil, Telugu, and independent music cultures from around the globe.',
  },
];

const teamMembers = [
  {
    name: 'Aarav Sharma',
    role: 'Founder & Product Lead',
    bio: 'Music technologist focused on fast, accessible media discovery and clean web architecture.',
  },
  {
    name: 'Simran Kaur',
    role: 'Catalog & Rights Curator',
    bio: 'Oversees Punjabi and Hindi catalog quality, metadata accuracy, and rights-holder partnerships.',
  },
  {
    name: 'Rohan Mehta',
    role: 'Lead Platform Engineer',
    bio: 'Architects high-throughput search, streaming download tooling, and SEO-first Next.js systems.',
  },
];

export default function AboutPage() {
  return (
    <main className="container mx-auto px-4 py-10 max-w-5xl space-y-12">
      <Breadcrumb items={[{ label: 'About' }]} />

      {/* Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-indigo-600/10 via-violet-600/10 to-transparent border border-border p-8 sm:p-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-4">
          <Music2 className="w-3.5 h-3.5" />
          About MelodX
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
          Built for Music Lovers, Designed for Speed & Clarity
        </h1>
        <p className="text-muted-foreground text-base sm:text-lg leading-relaxed max-w-3xl">
          MelodX is a modern music and music-video discovery platform created to make browsing
          Punjabi, Hindi, Bollywood, and regional tracks simple, clean, and clutter-free. Each song
          features structured metadata, instant audio/video previews, and dual-format MP3 &amp; MP4
          pages backed by allowlisted sources.
        </p>
      </section>

      {/* Story & Mission */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="rounded-xl border border-border bg-card p-6 space-y-3">
          <h2 className="text-xl font-bold text-foreground">Our Story</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Traditional song portals are often cluttered with confusing redirects, broken links, and
            poor metadata. We started MelodX to build a clean, modern alternative — uniting rich
            discography pages, accurate artist and album indexing, and transparent download tooling
            in one responsive web app.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-6 space-y-3">
          <h2 className="text-xl font-bold text-foreground">Our Mission</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Our mission is to empower listeners to discover tracks across languages effortlessly
            while respecting creators and copyright holders. We never host unauthorized files on
            our servers and enforce an explicit CDN allowlist and fast DMCA takedown process.
          </p>
        </div>
      </section>

      {/* Core Values */}
      <section className="space-y-6">
        <h2 className="text-2xl font-bold text-foreground">What Sets MelodX Apart</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {values.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-xl border border-border bg-card p-6 flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold text-foreground">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Team Section */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <Users className="w-6 h-6 text-primary" />
          <h2 className="text-2xl font-bold text-foreground">Our Team</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {teamMembers.map((member) => (
            <div
              key={member.name}
              className="rounded-xl border border-border bg-card p-6 space-y-3"
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white font-bold text-lg">
                {member.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')}
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{member.name}</h3>
                <p className="text-xs font-medium text-primary">{member.role}</p>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{member.bio}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="rounded-xl border border-border bg-muted/40 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">Have questions or feedback?</h2>
          <p className="text-sm text-muted-foreground">
            Reach out to our editorial team or review our copyright &amp; DMCA policy.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/contact"
            className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Contact Us
          </Link>
          <Link
            href="/dmca"
            className="px-4 py-2 rounded-lg border border-border bg-card text-foreground text-sm font-medium hover:bg-muted transition-colors"
          >
            DMCA Policy
          </Link>
        </div>
      </section>
    </main>
  );
}
