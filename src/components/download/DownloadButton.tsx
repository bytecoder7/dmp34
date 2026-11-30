'use client';

import { useState, useRef, useCallback } from 'react';
import { DownloadManager, type ProgressEvent } from './DownloadManager';

interface DownloadButtonProps {
  url: string;
  filename: string;
  label?: string;
  variant?: 'indigo' | 'violet';
  size?: 'md' | 'lg';
}

type DownloadState = 'idle' | 'downloading' | 'success' | 'error';

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function formatSpeed(bytesPerSec: number): string {
  return `${formatBytes(bytesPerSec)}/s`;
}

export default function DownloadButton({
  url,
  filename,
  label = 'Download',
  variant = 'indigo',
  size = 'lg',
}: DownloadButtonProps) {
  const [state, setState] = useState<DownloadState>('idle');
  const [progress, setProgress] = useState<ProgressEvent>({
    downloaded: 0,
    total: 0,
    speed: 0,
    percent: 0,
  });
  const [errorMsg, setErrorMsg] = useState('');
  const managerRef = useRef<DownloadManager | null>(null);

  const variantClasses = {
    indigo: {
      btn: 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-indigo-200 dark:shadow-indigo-900',
      bar: 'bg-indigo-500',
      barBg: 'bg-indigo-100 dark:bg-indigo-900/40',
      cancel: 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 border-indigo-300 dark:border-indigo-700',
      success: 'bg-green-500 text-white',
    },
    violet: {
      btn: 'bg-violet-600 hover:bg-violet-700 active:bg-violet-800 text-white shadow-violet-200 dark:shadow-violet-900',
      bar: 'bg-violet-500',
      barBg: 'bg-violet-100 dark:bg-violet-900/40',
      cancel: 'text-violet-700 dark:text-violet-300 hover:text-violet-900 border-violet-300 dark:border-violet-700',
      success: 'bg-green-500 text-white',
    },
  }[variant];

  const sizeClasses = size === 'lg'
    ? 'w-full py-4 text-lg font-bold rounded-xl'
    : 'w-full py-3 text-base font-semibold rounded-lg';

  const handleDownload = useCallback(async () => {
    setState('downloading');
    setErrorMsg('');
    setProgress({ downloaded: 0, total: 0, speed: 0, percent: 0 });

    const manager = new DownloadManager();
    managerRef.current = manager;

    manager.on('progress', (evt: ProgressEvent) => {
      setProgress(evt);
    });

    try {
      await manager.start(url, filename);
      setState('success');
      setTimeout(() => setState('idle'), 3000);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        setState('idle');
      } else {
        setState('error');
        const rawMsg = err instanceof Error ? err.message : 'Download failed. Please try again.';
        setErrorMsg(
          url.includes('cdn.melodx.com')
            ? 'This sample track uses a placeholder CDN URL (cdn.melodx.com). Update its media URL in Admin Panel or try one of the live CC0 tracks.'
            : rawMsg
        );
      }
    } finally {
      managerRef.current = null;
    }
  }, [url, filename]);

  const handleCancel = useCallback(() => {
    managerRef.current?.cancel();
    setState('idle');
    setProgress({ downloaded: 0, total: 0, speed: 0, percent: 0 });
  }, []);

  /* ── Success State ── */
  if (state === 'success') {
    return (
      <div className={`${sizeClasses} ${variantClasses.success} flex items-center justify-center gap-3 shadow-lg`}>
        <svg className="w-6 h-6 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
        Download Complete!
      </div>
    );
  }

  /* ── Error State ── */
  if (state === 'error') {
    return (
      <div className="space-y-3">
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-sm">
          <div className="flex items-center gap-2 font-semibold mb-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            Download Failed
          </div>
          <p>{errorMsg}</p>
        </div>
        <button
          onClick={handleDownload}
          className={`${sizeClasses} ${variantClasses.btn} flex items-center justify-center gap-3 shadow-lg transition-all duration-200`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Retry Download
        </button>
      </div>
    );
  }

  /* ── Downloading State ── */
  if (state === 'downloading') {
    const { downloaded, total, speed, percent } = progress;
    const displayPercent = Math.round(percent);
    const hasTotal = total > 0;

    return (
      <div className="space-y-3">
        {/* Progress Bar */}
        <div className={`${variantClasses.barBg} rounded-full h-3 overflow-hidden`}>
          <div
            className={`${variantClasses.bar} h-3 rounded-full transition-all duration-300 ease-out`}
            style={{ width: hasTotal ? `${displayPercent}%` : '100%' }}
            role="progressbar"
            aria-valuenow={displayPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {!hasTotal && (
              <div className="h-full w-1/3 bg-white/40 animate-pulse rounded-full" />
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
          <span>
            {hasTotal
              ? `Downloading... ${displayPercent}% (${formatBytes(downloaded)} / ${formatBytes(total)})`
              : `Downloading... ${formatBytes(downloaded)}`}
          </span>
          {speed > 0 && (
            <span className="font-medium">@ {formatSpeed(speed)}</span>
          )}
        </div>

        {/* Cancel Button */}
        <button
          onClick={handleCancel}
          className={`w-full py-2 text-sm font-medium border rounded-lg transition-colors ${variantClasses.cancel}`}
        >
          ✕ Cancel Download
        </button>
      </div>
    );
  }

  /* ── Idle State ── */
  return (
    <button
      onClick={handleDownload}
      className={`${sizeClasses} ${variantClasses.btn} flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0`}
    >
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
      {label}
    </button>
  );
}
