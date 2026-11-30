'use client';

import { useRouter } from 'next/navigation';
import { Filter, RotateCcw } from 'lucide-react';

interface SearchFiltersProps {
  query: string;
  selectedLanguages: string[];
  selectedGenres: string[];
  selectedYears: number[];
  availableLanguages: string[];
  availableGenres: string[];
  availableYears: number[];
}

export default function SearchFilters({
  query,
  selectedLanguages,
  selectedGenres,
  selectedYears,
  availableLanguages,
  availableGenres,
  availableYears,
}: SearchFiltersProps) {
  const router = useRouter();

  const updateFilter = (
    key: 'lang' | 'genre' | 'year',
    value: string,
    checked: boolean
  ) => {
    const nextLangs =
      key === 'lang'
        ? checked
          ? [...selectedLanguages, value]
          : selectedLanguages.filter((v) => v !== value)
        : selectedLanguages;

    const nextGenres =
      key === 'genre'
        ? checked
          ? [...selectedGenres, value]
          : selectedGenres.filter((v) => v !== value)
        : selectedGenres;

    const numVal = Number(value);
    const nextYears =
      key === 'year'
        ? checked
          ? [...selectedYears, numVal]
          : selectedYears.filter((v) => v !== numVal)
        : selectedYears;

    const params = new URLSearchParams();
    if (query) params.set('q', query);
    nextLangs.forEach((l) => params.append('lang', l));
    nextGenres.forEach((g) => params.append('genre', g));
    nextYears.forEach((y) => params.append('year', String(y)));

    const qs = params.toString();
    router.push(qs ? `/search?${qs}` : '/search');
  };

  const clearAll = () => {
    router.push(query ? `/search?q=${encodeURIComponent(query)}` : '/search');
  };

  const hasFilters =
    selectedLanguages.length > 0 || selectedGenres.length > 0 || selectedYears.length > 0;

  return (
    <aside className="rounded-xl border border-border bg-card p-5 space-y-6 h-fit">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-foreground flex items-center gap-2 text-sm uppercase tracking-wider">
          <Filter className="w-4 h-4 text-primary" />
          Filters
        </h2>
        {hasFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>

      {/* Language checkboxes */}
      {availableLanguages.length > 0 && (
        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-foreground">Language</legend>
          <div className="space-y-2">
            {availableLanguages.map((lang) => {
              const checked = selectedLanguages.includes(lang);
              return (
                <label
                  key={lang}
                  className="flex items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => updateFilter('lang', lang, e.target.checked)}
                    className="h-4 w-4 rounded border-border text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{lang}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Genre checkboxes */}
      {availableGenres.length > 0 && (
        <fieldset className="space-y-2.5 border-t border-border pt-4">
          <legend className="text-sm font-semibold text-foreground">Genre</legend>
          <div className="space-y-2">
            {availableGenres.map((genre) => {
              const checked = selectedGenres.includes(genre);
              return (
                <label
                  key={genre}
                  className="flex items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => updateFilter('genre', genre, e.target.checked)}
                    className="h-4 w-4 rounded border-border text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{genre}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Year checkboxes */}
      {availableYears.length > 0 && (
        <fieldset className="space-y-2.5 border-t border-border pt-4">
          <legend className="text-sm font-semibold text-foreground">Release Year</legend>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {availableYears.map((year) => {
              const checked = selectedYears.includes(year);
              return (
                <label
                  key={year}
                  className="flex items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => updateFilter('year', String(year), e.target.checked)}
                    className="h-4 w-4 rounded border-border text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{year}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
    </aside>
  );
}
