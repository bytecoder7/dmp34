import React from 'react';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface MusicRecordingProps {
  type: 'MusicRecording';
  name: string;
  byArtist: string;
  inAlbum?: string;
  genre?: string;
  url: string;
  image?: string;
  datePublished?: string;
}

export interface VideoObjectProps {
  type: 'VideoObject';
  name: string;
  description?: string;
  thumbnailUrl: string;
  uploadDate: string;
  url: string;
  embedUrl?: string;
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface BreadcrumbListProps {
  type: 'BreadcrumbList';
  items: BreadcrumbItem[];
}

export interface WebSiteProps {
  type: 'WebSite';
  name: string;
  url: string;
  potentialAction?: {
    target?: string;
    queryInput?: string;
  };
}

export interface OrganizationProps {
  type: 'Organization';
  name: string;
  url: string;
  logo?: string;
}

export type StructuredDataProps =
  | MusicRecordingProps
  | VideoObjectProps
  | BreadcrumbListProps
  | WebSiteProps
  | OrganizationProps;

// ── JSON-LD Builders ───────────────────────────────────────────────────────────

function buildMusicRecording(props: MusicRecordingProps) {
  return {
    '@context': 'https://schema.org',
    '@type': 'MusicRecording',
    name: props.name,
    byArtist: {
      '@type': 'MusicGroup',
      name: props.byArtist,
    },
    ...(props.inAlbum && {
      inAlbum: {
        '@type': 'MusicAlbum',
        name: props.inAlbum,
      },
    }),
    ...(props.genre && { genre: props.genre }),
    url: props.url,
    ...(props.image && { image: props.image }),
    ...(props.datePublished && { datePublished: props.datePublished }),
  };
}

function buildVideoObject(props: VideoObjectProps) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: props.name,
    ...(props.description && { description: props.description }),
    thumbnailUrl: props.thumbnailUrl,
    uploadDate: props.uploadDate,
    url: props.url,
    ...(props.embedUrl && { embedUrl: props.embedUrl }),
  };
}

function buildBreadcrumbList(props: BreadcrumbListProps) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: props.items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function buildWebSite(props: WebSiteProps) {
  const baseUrl = props.url.replace(/\/+$/, '');
  const targetTemplate =
    props.potentialAction?.target ?? `${baseUrl}/search?q={search_term}`;
  const queryInput =
    props.potentialAction?.queryInput ?? 'required name=search_term';

  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: props.name,
    url: baseUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: targetTemplate,
      },
      'query-input': queryInput,
    },
  };
}

function buildOrganization(props: OrganizationProps) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: props.name,
    url: props.url,
    ...(props.logo && {
      logo: {
        '@type': 'ImageObject',
        url: props.logo,
      },
    }),
  };
}

// ── Component ──────────────────────────────────────────────────────────────────

export function StructuredData(props: StructuredDataProps) {
  let jsonLd: Record<string, unknown>;

  switch (props.type) {
    case 'MusicRecording':
      jsonLd = buildMusicRecording(props);
      break;
    case 'VideoObject':
      jsonLd = buildVideoObject(props);
      break;
    case 'BreadcrumbList':
      jsonLd = buildBreadcrumbList(props);
      break;
    case 'WebSite':
      jsonLd = buildWebSite(props);
      break;
    case 'Organization':
      jsonLd = buildOrganization(props);
      break;
    default:
      return null;
  }

  // Escape '<' to prevent closing </script> injection inside inline JSON-LD
  const serialized = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  );
}

export default StructuredData;
