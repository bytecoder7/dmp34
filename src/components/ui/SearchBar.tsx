'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Search, X, Loader2, Clock, Music2, ArrowUpRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils/cn';

interface SearchSuggestion {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  mp3Slug: string | null;
  mp4Slug: string | null;
  thumbnail: string | null;
}

interface SearchBarProps {
  placeholder?: string;
  compact?: boolean;
  autoFocus?: boolean;
  defaultValue?: string;
  onSearch?: (query: string) => void;
  className?: string;
}

const HISTORY_STORAGE_KEY = 'melodx_recent_searches';
const MAX_HISTORY_ITEMS = 6;

function readSearchHistory(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX_HISTORY_ITEMS)
      : [];
  } catch {
    return [];
  }
}

function saveSearchHistory(term: string): string[] {
  if (typeof window === 'undefined') return [];
  const trimmed = term.trim();
  if (!trimmed) return readSearchHistory();
  try {
    const current = readSearchHistory().filter(
      (item) => item.toLowerCase() !== trimmed.toLowerCase()
    );
    const updated = [trimmed, ...current].slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export default function SearchBar({
  placeholder = 'Search songs, artists, albums…',
  compact = false,
  autoFocus = false,
  defaultValue = '',
  onSearch,
  className,
}: SearchBarProps) {
  const [query, setQuery] = useState(defaultValue);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    setHistory(readSearchHistory());
  }, []);

  // Ctrl+K / Cmd+K global shortcut to focus
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Debounced instant suggestions from /api/search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) {
      setSuggestions([]);
      setSuggestLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSuggestLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { suggestions?: SearchSuggestion[] };
        setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSuggestions([]);
        }
      } finally {
        setSuggestLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleSearch = useCallback(
    async (q: string) => {
      const trimmed = q.trim();
      if (!trimmed) return;
      setHistory(saveSearchHistory(trimmed));
      setFocused(false);
      setLoading(true);
      try {
        if (onSearch) {
          onSearch(trimmed);
        } else {
          router.push(`/search?q=${encodeURIComponent(trimmed)}`);
        }
      } finally {
        setLoading(false);
      }
    },
    [onSearch, router]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch(query);
    }
    if (e.key === 'Escape') {
      setFocused(false);
      inputRef.current?.blur();
    }
  };

  const clear = () => {
    setQuery('');
    setSuggestions([]);
    inputRef.current?.focus();
  };

  const clearHistory = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    }
    setHistory([]);
  };

  const trimmedQuery = query.trim();
  const showSuggestions = focused && trimmedQuery.length >= 2;
  const showHistory = focused && trimmedQuery.length < 2 && history.length > 0;
  const dropdownOpen = showSuggestions || showHistory;

  return (
    <div ref={containerRef} className={cn('relative group', className)}>
      <div className="relative flex items-center">
        {/* Search icon */}
        <span className="absolute left-3.5 text-slate-400 group-focus-within:text-indigo-500 transition-colors pointer-events-none">
          {loading || suggestLoading ? (
            <Loader2 className={cn('animate-spin', compact ? 'w-4 h-4' : 'w-5 h-5')} />
          ) : (
            <Search className={cn(compact ? 'w-4 h-4' : 'w-5 h-5')} />
          )}
        </span>

        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setFocused(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setFocused(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            'w-full bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 transition-all',
            compact ? 'h-9 pl-9 pr-14' : 'h-12 sm:h-14 pl-11 pr-24 text-base shadow-sm'
          )}
          aria-label="Search"
          aria-expanded={dropdownOpen}
          autoComplete="off"
        />

        {/* Clear button */}
        {query && (
          <button
            onClick={clear}
            className={cn(
              'absolute p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors',
              compact ? 'right-2.5' : 'right-20'
            )}
            aria-label="Clear search"
            type="button"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Search submit button on full-size SearchBar */}
        {!compact && query && (
          <button
            type="button"
            onClick={() => handleSearch(query)}
            className="absolute right-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold hover:from-indigo-700 hover:to-violet-700 transition-all"
          >
            Search
          </button>
        )}

        {/* Shortcut hint */}
        {!compact && !query && (
          <span className="absolute right-3.5 hidden sm:flex items-center gap-0.5 text-[11px] text-slate-400 select-none pointer-events-none">
            <kbd className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono">
              Ctrl
            </kbd>
            <kbd className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono">
              K
            </kbd>
          </span>
        )}

        {compact && !query && (
          <span className="absolute right-2.5 text-[10px] text-slate-400 select-none pointer-events-none hidden sm:block font-mono">
            Ctrl+K
          </span>
        )}
      </div>

      {/* Instant Suggestions / Search History Dropdown */}
      {dropdownOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden text-left">
          {showSuggestions ? (
            <>
              {suggestions.length > 0 ? (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {suggestions.map((item) => {
                    const href = item.mp3Slug
                      ? `/song/${item.mp3Slug}`
                      : item.mp4Slug
                        ? `/video/${item.mp4Slug}`
                        : `/search?q=${encodeURIComponent(item.title)}`;
                    return (
                      <li key={item.id}>
                        <Link
                          href={href}
                          onClick={() => {
                            setHistory(saveSearchHistory(item.title));
                            setFocused(false);
                          }}
                          className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
                            {item.thumbnail ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.thumbnail}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Music2 className="w-4 h-4 text-indigo-500" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {item.artist}
                              {item.album ? ` · ${item.album}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {item.mp3Slug && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300">
                                MP3
                              </span>
                            )}
                            {item.mp4Slug && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-violet-50 dark:bg-violet-950 text-violet-600 dark:text-violet-300">
                                MP4
                              </span>
                            )}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                !suggestLoading && (
                  <p className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                    No instant matches — press Enter for AI-enhanced search
                  </p>
                )
              )}

              <button
                type="button"
                onClick={() => handleSearch(trimmedQuery)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-slate-50/80 dark:bg-slate-800/40 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border-t border-slate-100 dark:border-slate-800 transition-colors"
              >
                <span>Search all results for &ldquo;{trimmedQuery}&rdquo;</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <div className="py-1">
              <div className="flex items-center justify-between px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Recent Searches</span>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 normal-case font-medium"
                >
                  Clear
                </button>
              </div>
              <ul>
                {history.map((term) => (
                  <li key={term}>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        handleSearch(term);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{term}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
