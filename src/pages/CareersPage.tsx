import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Search } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import type { Career } from '../types/devora';

export default function CareersPage() {
  const { user, profile, setProfile } = useAuth();
  const { showToast } = useToast();

  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [selectingId, setSelectingId] = useState<number | null>(null);

  useEffect(() => {
    api
      .get('/careers')
      .then(({ data }) => setCareers(data.careers || []))
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load careers.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return careers.filter((c) => {
      const matchesDifficulty =
        difficultyFilter === 'All' || c.difficulty_level === difficultyFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.short_description.toLowerCase().includes(q) ||
        c.required_skills.some((s) => s.toLowerCase().includes(q));
      return matchesDifficulty && matchesSearch;
    });
  }, [careers, search, difficultyFilter]);

  async function handleSelectCareer(careerId: number) {
    setSelectingId(careerId);
    try {
      const { data } = await api.post(`/careers/${careerId}/select`);
      if (data.profile) setProfile(data.profile);
      showToast(`Target career set to ${data.career.title}.`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not set target career.'), 'error');
    } finally {
      setSelectingId(null);
    }
  }

  const content = (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Explore core technology career tracks. Recommendations are provided as structured guidance to help you focus—select a role to unlock targeted skill-gap analysis and project roadmaps.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search career or skill (e.g. Python, React)"
            aria-label="Search careers"
            className="input-field pl-10 py-2"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {['All', 'Beginner-Friendly', 'Intermediate', 'Advanced'].map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setDifficultyFilter(level)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                difficultyFilter === level
                  ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-56 rounded-xl surface-card animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-200">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl surface-card p-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">No careers match your current filter.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((career) => {
            const isSelected = profile?.selected_career_id === career.id;
            return (
              <article
                key={career.id}
                className={`rounded-xl bg-white dark:bg-[#111827] border p-6 flex flex-col justify-between shadow-sm dark:shadow-none transition-colors ${
                  isSelected
                    ? 'border-indigo-500 dark:border-indigo-400'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                      {career.title}
                    </h2>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 dark:text-teal-400 shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        <span>Target Role</span>
                      </span>
                    )}
                  </div>

                  {/* Unboxed zero-pill metadata */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3">
                    <span>{career.difficulty_level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">~{career.average_timeline_weeks} weeks</span>
                    <span aria-hidden="true">·</span>
                    <span>{career.popular_technologies.slice(0, 3).join(', ')}</span>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                    {career.short_description}
                  </p>

                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 mb-5">
                    <p>
                      <span className="text-slate-900 dark:text-slate-100 font-medium">Required skills: </span>
                      {career.required_skills.join(', ')}
                    </p>
                    <p>
                      <span className="text-slate-900 dark:text-slate-100 font-medium">Beginner project: </span>
                      {career.beginner_project_examples[0]}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800/80">
                  <Link
                    to={`/careers/${career.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                  >
                    <span>View full details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  {user ? (
                    <button
                      type="button"
                      disabled={selectingId === career.id || isSelected}
                      onClick={() => handleSelectCareer(career.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-default'
                          : 'bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white'
                      }`}
                    >
                      {isSelected
                        ? 'Selected Target'
                        : selectingId === career.id
                        ? 'Saving...'
                        : 'Set as Target Career'}
                    </button>
                  ) : (
                    <Link
                      to="/register"
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 text-white whitespace-nowrap"
                    >
                      Get Started
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-50 flex flex-col transition-colors duration-200">
        <header className="border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#090D16]/80">
          <div className="px-6 py-4 flex items-center justify-between max-w-7xl w-full mx-auto">
            <Link to="/" className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              DEVORA
            </Link>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Link to="/login" className="text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 text-white"
              >
                Get Started
              </Link>
            </div>
          </div>
        </header>
        <main className="max-w-7xl w-full mx-auto px-6 py-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 mb-4">
            Technology Career Explorer
          </h1>
          {content}
        </main>
      </div>
    );
  }

  return (
    <AppShell title="Career Explorer" breadcrumb="Discovery / 10 Technology Paths">
      {content}
    </AppShell>
  );
}
