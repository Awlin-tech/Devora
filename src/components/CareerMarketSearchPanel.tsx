import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Globe,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import {
  deleteSavedMarketInsight,
  saveMarketInsightToFirestore,
  subscribeSavedMarketInsights,
  type FirestoreSavedInsight,
} from '../services/firestoreService';
import type { MarketSearchResult } from '../types/devora';

interface CareerMarketSearchPanelProps {
  careerTitle: string;
  careerSlug?: string;
}

export function CareerMarketSearchPanel({
  careerTitle,
  careerSlug,
}: CareerMarketSearchPanelProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const resolvedSlug =
    careerSlug ||
    careerTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    'career';

  const [focusQuery, setFocusQuery] = useState(
    '2026 entry-level requirements, essential frameworks, and portfolio expectations'
  );
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<MarketSearchResult | null>(null);
  const [savedInsights, setSavedInsights] = useState<FirestoreSavedInsight[]>([]);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);

  if (firestoreError) {
    throw firestoreError;
  }

  useEffect(() => {
    if (!user?.uid) {
      setSavedInsights([]);
      return;
    }

    const unsubscribe = subscribeSavedMarketInsights(
      user.uid,
      (items) => {
        setSavedInsights(items);
      },
      (err) => {
        setFirestoreError(err);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  async function handleRunSearch(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSearching(true);
    try {
      const { data } = await api.post('/ai/market-search', {
        careerTitle,
        focusQuery: focusQuery.trim(),
      });
      setResult(data.insight as MarketSearchResult);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to fetch live market insights right now.'));
    } finally {
      setSearching(false);
    }
  }

  async function handleSaveInsight() {
    if (!user?.uid || !result) return;
    setSaving(true);
    try {
      await saveMarketInsightToFirestore({
        uid: user.uid,
        careerSlug: resolvedSlug,
        insight: result,
      });
      showToast('Market insight saved to your synced bookmarks.', 'success');
    } catch (err) {
      if (err instanceof Error) {
        setFirestoreError(err);
      } else {
        showToast('Could not save market insight.', 'error');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSaved(insightId: string) {
    if (!user?.uid) return;
    try {
      await deleteSavedMarketInsight(user.uid, insightId);
      showToast('Removed saved insight.', 'info');
    } catch (err) {
      if (err instanceof Error) {
        setFirestoreError(err);
      }
    }
  }

  const careerSpecificSaved = savedInsights.filter(
    (item) => item.careerSlug === resolvedSlug
  );

  return (
    <section
      aria-label="Live Career Market Search"
      className="rounded-xl surface-card p-6 sm:p-8 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-400 mb-1">
            <Globe className="w-3.5 h-3.5" />
            <span>Live Google Search Grounding</span>
          </div>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
            Real-Time Market Trends for {careerTitle}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Query live web sources for current hiring expectations, frameworks, and project benchmarks with verifiable source citations.
          </p>
        </div>
      </div>

      <form onSubmit={handleRunSearch} className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="market-focus-query" className="sr-only">
          Research focus query
        </label>
        <input
          id="market-focus-query"
          type="text"
          value={focusQuery}
          onChange={(e) => setFocusQuery(e.target.value)}
          maxLength={240}
          placeholder="e.g., 2026 entry-level skills and portfolio expectations"
          className="input-field flex-1 text-sm"
        />
        <button
          type="submit"
          disabled={searching}
          className="btn-primary px-5 py-2.5 text-xs shrink-0"
        >
          <Search className="w-3.5 h-3.5" />
          <span>{searching ? 'Searching Web...' : 'Search Live Market'}</span>
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {result && (
        <div className="rounded-xl surface-subtle p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Grounded Summary · {new Date(result.generatedAt).toLocaleTimeString()}</span>
            </div>
            {user?.uid && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveInsight}
                className="btn-secondary !px-3.5 !py-1.5 !text-xs self-start sm:self-auto"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Insight'}</span>
              </button>
            )}
          </div>

          <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {result.summary}
          </div>

          {result.webSearchQueries.length > 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-300">Search queries: </span>
              {result.webSearchQueries.join(' · ')}
            </p>
          )}

          {result.sources.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Verified Web Sources ({result.sources.length})
              </h4>
              <ul className="grid sm:grid-cols-2 gap-2">
                {result.sources.map((source) => (
                  <li key={source.uri}>
                    <a
                      href={source.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090D16] px-3 py-2 text-xs text-indigo-600 dark:text-indigo-400 hover:border-indigo-400 transition-colors"
                    >
                      <span className="truncate font-medium">{source.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {user?.uid && careerSpecificSaved.length > 0 && (
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
            Saved Market Insights ({careerSpecificSaved.length})
          </h4>
          <div className="space-y-3">
            {careerSpecificSaved.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#090D16]/70 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {item.query}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleDeleteSaved(item.id)}
                    aria-label="Delete saved insight"
                    className="text-slate-400 hover:text-red-500 transition-colors p-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-4 whitespace-pre-line">
                  {item.summary}
                </p>
                {item.sourceUrls.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {item.sourceUrls.map((url, idx) => (
                      <a
                        key={`${url}-${idx}`}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-teal-700 dark:text-teal-400 hover:underline"
                      >
                        <span>{item.sourceTitles[idx] || 'Source'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
