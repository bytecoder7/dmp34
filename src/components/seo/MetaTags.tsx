import React from 'react';

export interface MetaTagsProps {
  /** Open Graph / page title */
  title: string;
  /** Open Graph / page description */
  description: string;
  /** Absolute URL of the OG image (1200x630 recommended) */
  image?: string;
  /** OG type — defaults to 'website' */
  type?: 'website' | 'music.song' | 'video.other' | 'article';
  /** Canonical URL for this page */
  url: string;
}

/**
 * MetaTags renders Open Graph, Twitter Card (summary_large_image), and canonical link tags.
 */
export function MetaTags({
  title,
  description,
  image,
  type = 'website',
  url,
}: MetaTagsProps) {
  return (
    <>
      <link rel="canonical" href={url} />

      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      {image && <meta property="og:image" content={image} />}
      {image && <meta property="og:image:width" content="1200" />}
      {image && <meta property="og:image:height" content="630" />}
      {image && <meta property="og:image:alt" content={title} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {image && <meta name="twitter:image" content={image} />}
    </>
  );
}

export default MetaTags;
