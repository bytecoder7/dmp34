'use client';

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';

interface SafeImageProps extends ImageProps {
  fallback?: React.ReactNode;
}

export default function SafeImage({
  fallback = null,
  alt,
  src,
  unoptimized,
  priority,
  onError,
  ...props
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <>{fallback}</>;
  }

  // Local pre-compressed WebP thumbnails are already optimized — skip /_next/image CPU transcoding
  const isPrecompressedLocal =
    typeof src === 'string' && src.startsWith('/thumbnails/');

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      priority={priority}
      loading={priority ? undefined : props.loading ?? 'lazy'}
      unoptimized={unoptimized ?? isPrecompressedLocal}
      onError={(e) => {
        setFailed(true);
        onError?.(e);
      }}
    />
  );
}
