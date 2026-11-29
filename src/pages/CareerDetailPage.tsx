import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, BrainCircuit } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ThemeToggle } from '../components/ThemeToggle';
import { CareerMarketSearchPanel } from '../components/CareerMarketSearchPanel';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import type { Career } from '../types/devora';

export default function CareerDetailPage() {
  const { id } = useParams();
  const { user, profile, setProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [career, setCareer] = useState<Career | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selecting, setSelecting] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get(`/careers/${id}`)
      .then(({ data }) => setCareer(data.career))
      .catch((err) => setError(getApiErrorMessage(err, 'Career not found.')))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSelectTarget() {
    if (!career) return;
    setSelecting(true);
    try {
      const { data } = await api.post(`/careers/${career.id}/select`);
      if (data.profile) setProfile(data.profile);
      showToast(`${career.title} selected as your target career.`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update target career.'), 'error');
    } finally {
      setSelecting(false);
    }
  }

  const isSelected = career && profile?.selected_career_id === career.id;

  const body = loading ? (
    <div className="h-64 rounded-xl surface-card animate-pulse" />
  ) : error || !career ? (
    <div className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-200">
      {error || 'Career not found.'}
    </div>
  ) : (
    <div className="space-y-6 max-w-4xl">
      <Link
        to="/careers"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to all careers</span>
      </Link>

      <div className="rounded-xl surface-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium mb-2">
              <span>{career.difficulty_level}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">Typical ramp: {career.average_timeline_weeks} weeks</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{career.title}</h2>
          </div>

          {user ? (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={selecting || Boolean(isSelected)}
                onClick={handleSelectTarget}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30'
                    : 'bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white'
                }`}
              >
                {isSelected ? 'Current Target Career' : selecting ? 'Saving...' : 'Set as Target Career'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/analysis')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-800 dark:text-slate-100 whitespace-nowrap"
              >
                <BrainCircuit className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Run Skill-Gap Analysis</span>
              </button>
            </div>
          ) : (
            <Link
              to="/register"
              className="btn-primary text-xs px-4 py-2.5"
            >
              Get Started with This Path
            </Link>
          )}
        </div>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">{career.overview}</p>

        <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 mb-3">
              Core Required Skills
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {career.required_skills.map((skill) => (
                <li key={skill} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span>{skill}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 mb-3">
              Day-to-Day Responsibilities
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {career.responsibilities.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-indigo-600 dark:text-indigo-400 mt-0.5">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 mb-2">
              Popular Technologies
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">{career.popular_technologies.join(' · ')}</p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 mb-2">
              Beginner Project Examples
            </h3>
            <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
              {career.beginner_project_examples.map((ex) => (
                <li key={ex}>· {ex}</li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-500 pt-2">
          Note: Career information and recommendations serve as structured learning guidance rather than guaranteed employment outcomes.
        </p>
      </div>

      <CareerMarketSearchPanel careerTitle={career.title} careerSlug={career.slug} />
    </div>
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-50 transition-colors duration-200">
        <header className="border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#090D16]/80">
          <div className="px-6 py-4 flex items-center justify-between max-w-7xl mx-auto">
            <Link to="/" className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              DEVORA
            </Link>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 text-white"
              >
                Get Started
              </Link>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-6 py-8">{body}</main>
      </div>
    );
  }

  return (
    <AppShell title={career?.title || 'Career Details'} breadcrumb="Career Explorer / Role Overview">
      {body}
    </AppShell>
  );
}
