'use client';

import type { FC } from 'react';
import type { SearchBoxProps, SearchSectionProps, SearchSuggestionsResponse } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { Clock, Hash, Search, Star, TrendingUp, X } from 'lucide-react';
import Link from 'next/link';
import uniq from 'lodash/uniq';
import { usePathname, useRouter } from 'next/navigation';
import { type FormEvent, type MouseEvent, useEffect, useMemo, useRef, useState, useTransition } from 'react';

const RECENT_SEARCHES_KEY = 'celestia:recent-searches';
const emptySuggestions: SearchSuggestionsResponse = { posts: [], tags: [] };

const getStoredRecentSearches = (): string[] => {
  if (typeof window === 'undefined') return [];

  try {
    const storedSearches = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!storedSearches) return [];

    const parsedSearches: unknown = JSON.parse(storedSearches);
    return Array.isArray(parsedSearches) && parsedSearches.every(search => typeof search === 'string') ? parsedSearches : [];
  } catch {
    return [];
  }
};

const getSnippet = (body: string) => {
  const clean = body.replace(/\s+/g, ' ').trim();
  return clean.length > 82 ? `${clean.slice(0, 82)}...` : clean;
};

const SearchBox: FC<SearchBoxProps> = ({ trending, communities }) => {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(getStoredRecentSearches);
  const [suggestionResults, setSuggestionResults] = useState<SearchSuggestionsResponse>(emptySuggestions);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isNavigating, startNavigation] = useTransition();

  const trimmedQuery = query.trim();
  const typedSuggestions = useMemo(() => {
    if (!trimmedQuery) return [];

    const base = [
      trimmedQuery,
      `${trimmedQuery} discussion`,
      `${trimmedQuery} question`,
      `${trimmedQuery} updates`,
      `${trimmedQuery} advice`,
    ];

    return uniq(base).slice(0, 5);
  }, [trimmedQuery]);
  const suggestions = trimmedQuery ? suggestionResults : emptySuggestions;

  useEffect(() => {
    queueMicrotask(() => {
      setQuery(new URLSearchParams(window.location.search).get('q') ?? '');
    });
  }, []);

  useEffect(() => {
    if (!trimmedQuery) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setIsLoadingSuggestions(true);
      try {
        const response = await fetch(`/api/search/suggestions?q=${encodeURIComponent(trimmedQuery)}`, {
          signal: controller.signal,
        });
        if (response.ok) setSuggestionResults(await response.json() as SearchSuggestionsResponse);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') setSuggestionResults(emptySuggestions);
      } finally {
        if (!controller.signal.aborted) setIsLoadingSuggestions(false);
      }
    }, 180);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [trimmedQuery]);

  const updateRecentSearches = (updater: (current: string[]) => string[]) => {
    setRecentSearches(current => {
      const next = updater(current);

      try {
        window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // Storage may be disabled or full; keep the in-memory recent searches.
      }

      return next;
    });
  };

  const saveRecentSearch = (term: string) => {
    updateRecentSearches(current =>
      uniq([term, ...current.filter(item => item.toLowerCase() !== term.toLowerCase())]).slice(0, 6)
    );
  };

  const runSearch = (term = trimmedQuery) => {
    const nextQuery = term.trim();
    if (!nextQuery) return;

    saveRecentSearch(nextQuery);
    setQuery(nextQuery);
    setIsOpen(false);
    const community = pathname.match(/^\/r\/([^/]+)/)?.[1];
    const params = new URLSearchParams({ q: nextQuery });
    if (community) params.set('community', decodeURIComponent(community));
    startNavigation(() => {
      router.push(`/search?${params.toString()}`);
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runSearch();
  };

  const clearQuery = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  const removeRecentSearch = (event: MouseEvent<HTMLButtonElement>, term: string) => {
    event.preventDefault();
    event.stopPropagation();
    updateRecentSearches(current => current.filter(item => item !== term));
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverAnchor asChild>
        <div className='mx-auto min-w-0 max-w-2xl flex-1'>
      <form
        onSubmit={handleSubmit}
        aria-busy={isNavigating}
        className={cn(
          'group/search flex h-10 items-center overflow-hidden rounded-lg border bg-background text-sm transition-colors',
          isOpen ? 'border-ring ring-2 ring-ring/20' : 'border-border hover:border-foreground/40'
        )}
      >
        <button
          type='button'
          onClick={() => router.push('/')}
          className='grid size-10 shrink-0 place-items-center text-primary transition-colors hover:bg-muted'
          aria-label='Go home'
        >
          <Star className='size-4 fill-current' />
        </button>
        <input
          ref={inputRef}
          value={query}
          onChange={event => setQuery(event.target.value)}
          onFocus={() => setIsOpen(true)}
          placeholder='Find anything'
          aria-label='Search posts'
          className='h-full min-w-0 flex-1 bg-transparent px-3 text-[15px] text-foreground outline-none placeholder:text-muted-foreground'
        />
        {query ? (
          <button
            type='button'
            onClick={clearQuery}
            className='grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            aria-label='Clear search'
          >
            <X className='size-4' />
          </button>
        ) : null}
        <span className='h-6 w-px bg-border/80' aria-hidden />
      </form>

      {isOpen ? (
        <PopoverContent
          align='start'
          side='bottom'
          sideOffset={6}
          onOpenAutoFocus={event => event.preventDefault()}
          className='z-50 w-(--radix-popover-trigger-width) overflow-hidden rounded-lg border border-border bg-popover py-1 text-sm text-popover-foreground shadow-lg shadow-foreground/10'
        >
          {!trimmedQuery ? (
            <div className='max-h-[min(72vh,720px)] overflow-y-auto'>
              <SearchSection title='Recent'>
                {recentSearches.length ? (
                  recentSearches.map(term => (
                    <div
                      key={term}
                      className='flex items-center gap-4 px-5 py-3 text-[15px] text-popover-foreground celestia-hover-surface'
                    >
                      <button
                        type='button'
                        onClick={() => runSearch(term)}
                        className='flex min-w-0 flex-1 items-center gap-4 text-left'
                      >
                        <Clock className='size-5 shrink-0 text-muted-foreground' />
                        <span className='min-w-0 flex-1 truncate'>{term}</span>
                      </button>
                      <button
                        type='button'
                        onClick={event => removeRecentSearch(event, term)}
                        className='grid size-7 place-items-center text-muted-foreground transition-colors hover:text-foreground'
                        aria-label={`Remove ${term} from recent searches`}
                      >
                        <X className='size-4' />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className='px-5 py-3 text-sm text-muted-foreground'>No recent searches yet.</p>
                )}
              </SearchSection>

              <SearchSection title='Trending'>
                {trending.map(item => (
                  <button
                    key={item.rank}
                    type='button'
                    onClick={() => runSearch(item.title)}
                    className='flex w-full items-center gap-4 px-5 py-3 text-left celestia-hover-surface'
                  >
                    <TrendingUp className='size-5 shrink-0 text-popover-foreground' />
                    <span className='min-w-0'>
                      <span className='block truncate text-[15px] text-popover-foreground'>{item.title}</span>
                      <span className='block truncate text-xs text-muted-foreground'>
                        Based on what people are discussing
                      </span>
                    </span>
                  </button>
                ))}
              </SearchSection>

              <SearchSection title='Trending communities'>
                {communities.map(community => (
                  <Link
                    key={community.slug}
                    href={`/r/${encodeURIComponent(community.slug)}`}
                    onClick={() => setIsOpen(false)}
                    className='flex items-center gap-4 px-5 py-2.5 celestia-hover-surface'
                  >
                    <span
                      className='grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold text-primary-foreground'
                      style={{ backgroundColor: community.hashColor }}
                    >
                      {community.label.slice(0, 1).toUpperCase()}
                    </span>
                    <span className='min-w-0'>
                      <span className='block truncate text-[15px] text-popover-foreground'>r/{community.slug}</span>
                      <span className='block truncate text-xs text-muted-foreground'>
                        {community.postCount} posts in this topic
                      </span>
                    </span>
                  </Link>
                ))}
              </SearchSection>
            </div>
          ) : (
            <div className='max-h-[min(68vh,620px)] overflow-y-auto'>
              <div className='border-b border-border/60 pb-2'>
                {typedSuggestions.map(term => (
                  <button
                    key={term}
                    type='button'
                    onClick={() => runSearch(term)}
                    className='flex w-full items-center gap-4 px-5 py-3 text-left celestia-hover-surface'
                  >
                    <Search className='size-5 shrink-0 text-popover-foreground' />
                    <span className='truncate text-[15px] font-semibold text-popover-foreground'>{term}</span>
                  </button>
                ))}
              </div>

              <SearchSection title='Communities'>
                {isLoadingSuggestions ? <p className='px-5 py-2 text-xs text-muted-foreground'>Searching…</p> : null}
                {suggestions.tags.map(tag => (
                  <Link
                    key={tag.slug}
                    href={`/r/${encodeURIComponent(tag.slug)}?q=${encodeURIComponent(trimmedQuery)}`}
                    onClick={() => {
                      saveRecentSearch(trimmedQuery);
                      setIsOpen(false);
                    }}
                    className='flex items-center gap-4 px-5 py-2.5 celestia-hover-surface'
                  >
                    <span
                      className='grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold text-primary-foreground'
                      style={{ backgroundColor: tag.hashColor }}
                    >
                      {tag.label.slice(0, 1).toUpperCase()}
                    </span>
                    <span className='min-w-0'>
                      <span className='block truncate text-[15px] text-popover-foreground'>r/{tag.slug}</span>
                      <span className='block truncate text-xs text-muted-foreground'>
                        {tag.postCount} posts in this topic
                      </span>
                    </span>
                  </Link>
                ))}
                {suggestions.posts.map(post => (
                  <Link
                    key={post.id}
                    href={`/post/${post.id}`}
                    onClick={() => {
                      saveRecentSearch(trimmedQuery);
                      setIsOpen(false);
                    }}
                    className='flex items-start gap-4 px-5 py-3 celestia-hover-surface'
                  >
                    <Hash className='mt-0.5 size-5 shrink-0 text-popover-foreground' />
                    <span className='min-w-0'>
                      <span className='block truncate text-[15px] font-semibold text-popover-foreground'>
                        {post.title}
                      </span>
                      <span className='block truncate text-xs text-muted-foreground'>{getSnippet(post.body)}</span>
                    </span>
                  </Link>
                ))}
                {suggestions.tags.length === 0 && suggestions.posts.length === 0 ? (
                  <button
                    type='button'
                    onClick={() => runSearch()}
                    className='flex w-full items-center gap-4 px-5 py-3 text-left celestia-hover-surface'
                  >
                    <Search className='size-5 shrink-0 text-popover-foreground' />
                    <span className='text-[15px] text-popover-foreground'>Search for &quot;{trimmedQuery}&quot;</span>
                  </button>
                ) : null}
              </SearchSection>
            </div>
          )}
        </PopoverContent>
      ) : null}
        </div>
      </PopoverAnchor>
    </Popover>
  );
};

const SearchSection: FC<SearchSectionProps> = ({ title, children }) => (
  <section className='py-1'>
    <h2 className='px-5 py-2 text-xs font-semibold text-muted-foreground'>{title}</h2>
    {children}
  </section>
);

export default SearchBox;
