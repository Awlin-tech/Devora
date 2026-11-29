import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrainCircuit, ArrowRight, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import type { CareerAnalysisData } from '../types/devora';

export default function AnalysisPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [analysis, setAnalysis] = useState<CareerAnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/ai/latest-analysis')
      .then(({ data }) => setAnalysis(data.analysis ?? null))
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load career analysis.')))
      .finally(() => setLoading(false));
  }, []);

  async function handleRunAnalysis() {
    setError('');
    setGenerating(true);
    try {
      const { data } = await api.post('/ai/career-analysis', {
        career_id: profile?.selected_career_id ?? undefined,
      });
      setAnalysis(data.analysis);
      showToast('Career skill-gap analysis updated.', 'success');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to generate career analysis.'));
    } finally {
      setGenerating(false);
    }
  }

  return (
    <AppShell
      title="AI Career Intelligence"
      breadcrumb="Analysis / Strengths, Missing Skills & Next Steps"
      action={
        analysis ? (
          <button
            type="button"
            onClick={handleRunAnalysis}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Analysing Profile...' : 'Re-run Career Analysis'}</span>
          </button>
        ) : undefined
      }
    >
      {loading ? (
        <div className="h-64 rounded-xl bg-[#151C30] border border-slate-800 animate-pulse" />
      ) : (
        <div className="space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          {!analysis ? (
            <div className="rounded-xl bg-[#151C30] border border-slate-800 p-8 text-center max-w-2xl mx-auto space-y-4">
              <BrainCircuit className="w-10 h-10 text-[#22D3EE] mx-auto" />
              <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                Generate Your Personalised Skill-Gap Analysis
              </h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Devora combines your academic profile, existing skills, quiz results, and weekly hours to map exact gaps for your target career.
              </p>
              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={generating}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] disabled:opacity-60"
              >
                <span>{generating ? 'Analysing...' : 'Run Career Analysis Now'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Transparent Source Banner */}
              <div className="rounded-xl bg-[#151C30] border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#22D3EE]">
                      Target Role: {analysis.career_title}
                    </span>
                    <span aria-hidden="true" className="text-[#64748B]">·</span>
                    <span className="text-[#94A3B8]">
                      Engine:{' '}
                      {analysis.source === 'gemini_ai'
                        ? 'Gemini AI (Live LLM)'
                        : 'Devora Rule-Based Fallback Engine'}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8]">{analysis.source_note}</p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/roadmap')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#3B82F6] text-white hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Build Learning Roadmap</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Suitability Insights & Existing Strengths */}
              <div className="grid lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-3">
                  <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                    Career Suitability & Guidance
                  </h2>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    {analysis.suitability_insights}
                  </p>
                </section>

                <section className="lg:col-span-5 rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-3">
                  <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                    Existing Strengths
                  </h2>
                  <ul className="space-y-2 text-sm text-[#94A3B8]">
                    {analysis.existing_strengths.map((s) => (
                      <li key={s} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-[#F8FAFC]">{s}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* Missing Skills with Priority & Explanations */}
              <section className="space-y-3">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Missing Skills & Priority Gaps ({analysis.missing_skills.length})
                </h2>

                {analysis.missing_skills.length === 0 ? (
                  <div className="rounded-xl bg-[#151C30] border border-slate-800 p-6 text-sm text-[#94A3B8]">
                    Your profile already covers the core required skills listed for {analysis.career_title}. Focus on building advanced portfolio projects!
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {analysis.missing_skills.map((gap) => (
                      <article
                        key={gap.skill}
                        className="rounded-xl bg-[#151C30] border border-slate-800 p-5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                            {gap.skill}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-medium ${
                              gap.priority === 'High'
                                ? 'text-amber-400'
                                : gap.priority === 'Medium'
                                ? 'text-[#22D3EE]'
                                : 'text-[#94A3B8]'
                            }`}
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{gap.priority} Priority</span>
                          </span>
                        </div>
                        <p className="text-sm text-[#94A3B8] leading-relaxed">{gap.reason}</p>
                        <p className="text-xs text-[#F8FAFC] pt-1 border-t border-slate-800/80">
                          <span className="text-[#22D3EE] font-medium">Next action: </span>
                          {gap.next_action}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Learning Order & Next Steps */}
              <div className="grid md:grid-cols-2 gap-6">
                <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-3">
                  <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                    Recommended Learning Order
                  </h2>
                  <ol className="space-y-2 text-sm text-[#94A3B8]">
                    {analysis.recommended_learning_order.map((skill, idx) => (
                      <li key={`${skill}-${idx}`} className="flex items-center gap-3">
                        <span className="font-mono-tabular text-xs text-[#22D3EE] w-5">
                          0{idx + 1}.
                        </span>
                        <span className="text-[#F8FAFC]">{skill}</span>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-3">
                  <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                    Personalised Next Steps
                  </h2>
                  <ul className="space-y-2.5 text-sm text-[#94A3B8]">
                    {analysis.personalised_next_steps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-[#22D3EE] font-mono-tabular text-xs mt-1">
                          {idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* Suggested Projects */}
              <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                    Recommended Practical Projects
                  </h2>
                  <Link
                    to="/projects"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22D3EE] hover:underline"
                  >
                    <span>Open Project Discovery</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="grid md:grid-cols-3 gap-4">
                  {analysis.suggested_projects.map((proj) => (
                    <div
                      key={proj.title}
                      className="rounded-xl bg-[#0B1020] border border-slate-800 p-4 space-y-2"
                    >
                      <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                        {proj.title}
                      </h3>
                      <p className="text-xs text-[#94A3B8] leading-relaxed">{proj.reason}</p>
                      <p className="text-xs text-[#22D3EE]">
                        Skills: {proj.target_skills.join(', ')}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
