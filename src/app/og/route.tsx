import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';

export const runtime = 'edge';

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'MelodX';
const SITE_HOST = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://melodx.com').host;
  } catch {
    return 'melodx.com';
  }
})();

function isSafeImageUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function fetchThumbnailDataUri(url: string): Promise<string | null> {
  if (!url || !isSafeImageUrl(url)) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) return null;

    const contentType = res.headers.get('content-type')?.split(';')[0].trim() || '';
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/gif'].includes(contentType)) {
      return null;
    }

    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > 4 * 1024 * 1024) {
      return null;
    }

    return `data:${contentType};base64,${arrayBufferToBase64(buf)}`;
  } catch {
    return null;
  }
}

function clampText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3).trimEnd()}...`;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const rawTitle = searchParams.get('title') || `${SITE_NAME} Music & Videos`;
  const rawArtist = searchParams.get('artist') || 'High-Quality Audio & Video';
  const rawType = (searchParams.get('type') || 'mp3').toLowerCase();
  const type = rawType === 'mp4' ? 'mp4' : 'mp3';
  const thumbnailParam = searchParams.get('thumbnail') || '';

  const title = clampText(rawTitle, 72);
  const artist = clampText(rawArtist, 48);
  const thumbnailUri = await fetchThumbnailDataUri(thumbnailParam);

  const isMp4 = type === 'mp4';
  const badgeLabel = isMp4 ? 'MP4 VIDEO' : 'MP3 AUDIO';
  const badgeBg = isMp4 ? 'rgba(244, 63, 94, 0.25)' : 'rgba(16, 185, 129, 0.25)';
  const badgeBorder = isMp4 ? 'rgba(251, 113, 133, 0.65)' : 'rgba(52, 211, 153, 0.65)';
  const badgeColor = isMp4 ? '#fecdd3' : '#a7f3d0';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '52px 64px',
          background: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 42%, #6d28d9 78%, #7c3aed 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Top Row: MelodX Logo (top-left) + Format Badge (top-right) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                border: '2px solid rgba(255, 255, 255, 0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span
                style={{
                  fontSize: '32px',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: '#ffffff',
                }}
              >
                {SITE_NAME}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 24px',
              borderRadius: '9999px',
              background: badgeBg,
              border: `2px solid ${badgeBorder}`,
              color: badgeColor,
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '0.06em',
            }}
          >
            {badgeLabel}
          </div>
        </div>

        {/* Center Row: Song Info + Optional Thumbnail */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '48px',
            flex: 1,
            marginTop: '24px',
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              flex: 1,
              maxWidth: thumbnailUri ? '660px' : '960px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: title.length > 40 ? '44px' : '54px',
                fontWeight: 800,
                lineHeight: 1.14,
                letterSpacing: '-0.02em',
                color: '#ffffff',
              }}
            >
              {title}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginTop: '20px',
                fontSize: '30px',
                fontWeight: 500,
                color: '#e0e7ff',
              }}
            >
              <span>{artist}</span>
            </div>
          </div>

          {thumbnailUri ? (
            <div
              style={{
                display: 'flex',
                width: isMp4 ? '380px' : '320px',
                height: isMp4 ? '240px' : '320px',
                borderRadius: '24px',
                overflow: 'hidden',
                border: '3px solid rgba(255, 255, 255, 0.25)',
                boxShadow: '0 24px 54px rgba(15, 10, 45, 0.5)',
                flexShrink: 0,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnailUri}
                alt={title}
                width={isMp4 ? 380 : 320}
                height={isMp4 ? 240 : 320}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
              />
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                width: '280px',
                height: '280px',
                borderRadius: '24px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '2px solid rgba(255, 255, 255, 0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg
                width="104"
                height="104"
                viewBox="0 0 24 24"
                fill="none"
                stroke="rgba(255,255,255,0.85)"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {isMp4 ? (
                  <>
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </>
                ) : (
                  <>
                    <path d="M9 18V5l12-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="16" r="3" />
                  </>
                )}
              </svg>
            </div>
          )}
        </div>

        {/* Footer Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255, 255, 255, 0.18)',
            paddingTop: '18px',
            fontSize: '20px',
            color: '#c7d2fe',
          }}
        >
          <span>
            {isMp4 ? 'Full HD Music Video Download' : 'High Quality 320kbps Audio Download'}
          </span>
          <span style={{ fontWeight: 700, color: '#ffffff' }}>{SITE_HOST}</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
