'use client';

import { useState } from 'react';
import { Disc } from 'lucide-react';

interface AudioPreviewProps {
  src: string;
  title: string;
}

export default function AudioPreview({ src, title }: AudioPreviewProps) {
  const [unavailable, setUnavailable] = useState(false);

  return (
    <div className="bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 rounded-xl p-4 space-y-2.5">
      <h2 className="text-sm font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
        <Disc
          className={`w-4 h-4 ${unavailable ? '' : 'animate-spin'}`}
          style={{ animationDuration: '6s' }}
        />
        Audio Preview
      </h2>
      {unavailable ? (
        <p className="text-xs text-muted-foreground">
          Inline preview unavailable for this demo URL ({title}). Connect your authorized CDN media URL in the Admin Panel to stream audio directly.
        </p>
      ) : (
        <audio
          controls
          className="w-full"
          preload="none"
          src={src}
          onError={() => setUnavailable(true)}
        />
      )}
    </div>
  );
}
