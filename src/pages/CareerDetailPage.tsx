import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, BrainCircuit } from 'lucide-react';
import { AppShell } from '../components/AppShell';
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
    <div className="h-64 rounded-xl bg-[#151C30] border border-slate-800 animate-pulse" />
  ) : error || !career ? (
    <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-6 text-sm text-red-200">
      {error || 'Career not found.'}
    </div>
  ) : (
    <div className="space-y-6 max-w-4xl">
      <Link
        to="/careers"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to all careers</span>
      </Link>

      <div className="rounded-xl bg-[#151C30] border border-slate-800 p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#22D3EE] mb-2">
              <span>{career.difficulty_level}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">Typical ramp: {career.average_timeline_weeks} weeks</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">{career.title}</h2>
          </div>

          {user ? (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={selecting || Boolean(isSelected)}
                onClick={handleSelectTarget}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-slate-800 text-[#22D3EE] border border-[#22D3EE]/40'
                    : 'bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8]'
                }`}
              >
                {isSelected ? 'Current Target Career' : selecting ? 'Saving...' : 'Set as Target Career'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/analysis')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium bg-[#0B1020] border border-slate-700 hover:border-slate-500 text-[#F8FAFC] whitespace-nowrap"
              >
                <BrainCircuit className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Run Skill-Gap Analysis</span>
              </button>
            </div>
          ) : (
            <Link
              to="/register"
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] whitespace-nowrap"
            >
              Get Started with This Path
            </Link>
          )}
        </div>

        <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">{career.overview}</p>

        <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-800/80">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC] mb-3">
              Core Required Skills
            </h3>
            <ul className="space-y-2 text-sm text-[#94A3B8]">
              {career.required_skills.map((skill) => (
                <li key={skill} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#22D3EE] shrink-0" />
                  <span>{skill}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC] mb-3">
              Day-to-Day Responsibilities
            </h3>
            <ul className="space-y-2 text-sm text-[#94A3B8]">
              {career.responsibilities.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-[#3B82F6] mt-0.5">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-800/80">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC] mb-2">
              Popular Technologies
            </h3>
            <p className="text-sm text-[#94A3B8]">{career.popular_technologies.join(' · ')}</p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC] mb-2">
              Beginner Project Examples
            </h3>
            <ul className="space-y-1 text-sm text-[#94A3B8]">
              {career.beginner_project_examples.map((ex) => (
                <li key={ex}>· {ex}</li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-xs text-[#64748B] pt-2">
          Note: Career information and recommendations serve as structured learning guidance rather than guaranteed employment outcomes.
        </p>
      </div>
    </div>
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0B1020] text-[#F8FAFC]">
        <header className="border-b border-slate-800/80 px-6 py-4 flex items-center justify-between max-w-7xl mx-auto">
          <Link to="/" className="font-display text-xl font-bold tracking-tight text-[#F8FAFC]">
            DEVORA
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#22D3EE] text-[#0B1020]"
          >
            Get Started
          </Link>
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
