import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrainCircuit, ArrowRight, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { CareerMarketSearchPanel } from '../components/CareerMarketSearchPanel';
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
            className="btn-primary text-xs px-4 py-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Analysing Profile...' : 'Re-run Career Analysis'}</span>
          </button>
        ) : undefined
      }
    >
      {loading ? (
        <div className="h-64 rounded-xl surface-card animate-pulse" />
      ) : (
        <div className="space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-200"
            >
              {error}
            </div>
          )}

          {!analysis ? (
            <div className="rounded-xl surface-card p-8 text-center max-w-2xl mx-auto space-y-4">
              <BrainCircuit className="w-10 h-10 text-indigo-600 dark:text-indigo-400 mx-auto" />
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                Generate Your Personalised Skill-Gap Analysis
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Devora combines your academic profile, existing skills, quiz results, and weekly hours to map exact gaps for your target career.
              </p>
              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={generating}
                className="btn-primary"
              >
                <span>{generating ? 'Analysing...' : 'Run Career Analysis Now'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Transparent Source Banner */}
              <div className="rounded-xl surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      Target Role: {analysis.career_title}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="text-slate-600 dark:text-slate-400">
                      Engine:{' '}
                      {analysis.source === 'gemini_ai'
                        ? 'Gemini AI (Live LLM)'
                        : 'Devora Rule-Based Fallback Engine'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{analysis.source_note}</p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/roadmap')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Build Learning Roadmap</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Suitability Insights & Existing Strengths */}
              <div className="grid lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 rounded-xl surface-card p-6 space-y-3">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                    Career Suitability & Guidance
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {analysis.suitability_insights}
                  </p>
                </section>

                <section className="lg:col-span-5 rounded-xl surface-card p-6 space-y-3">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                    Existing Strengths
                  </h2>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    {analysis.existing_strengths.map((s) => (
                      <li key={s} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span className="text-slate-900 dark:text-slate-100">{s}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* Missing Skills with Priority & Explanations */}
              <section className="space-y-3">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                  Missing Skills & Priority Gaps ({analysis.missing_skills.length})
                </h2>

                {analysis.missing_skills.length === 0 ? (
                  <div className="rounded-xl surface-card p-6 text-sm text-slate-600 dark:text-slate-400">
                    Your profile already covers the core required skills listed for {analysis.career_title}. Focus on building advanced portfolio projects!
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {analysis.missing_skills.map((gap) => (
                      <article
                        key={gap.skill}
                        className="rounded-xl surface-card p-5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                            {gap.skill}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-medium ${
                              gap.priority === 'High'
                                ? 'text-amber-600 dark:text-amber-400'
                                : gap.priority === 'Medium'
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{gap.priority} Priority</span>
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{gap.reason}</p>
                        <p className="text-xs text-slate-800 dark:text-slate-100 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                          <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Next action: </span>
                          {gap.next_action}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Learning Order & Next Steps */}
              <div className="grid md:grid-cols-2 gap-6">
                <section className="rounded-xl surface-card p-6 space-y-3">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                    Recommended Learning Order
                  </h2>
                  <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    {analysis.recommended_learning_order.map((skill, idx) => (
                      <li key={`${skill}-${idx}`} className="flex items-center gap-3">
                        <span className="font-mono-tabular text-xs text-indigo-600 dark:text-indigo-400 font-medium w-5">
                          0{idx + 1}.
                        </span>
                        <span className="text-slate-900 dark:text-slate-100">{skill}</span>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="rounded-xl surface-card p-6 space-y-3">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                    Personalised Next Steps
                  </h2>
                  <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                    {analysis.personalised_next_steps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-indigo-600 dark:text-indigo-400 font-mono-tabular text-xs font-medium mt-1">
                          {idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* Suggested Projects */}
              <section className="rounded-xl surface-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                    Recommended Practical Projects
                  </h2>
                  <Link
                    to="/projects"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <span>Open Project Discovery</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="grid md:grid-cols-3 gap-4">
                  {analysis.suggested_projects.map((proj) => (
                    <div
                      key={proj.title}
                      className="rounded-xl surface-subtle p-4 space-y-2"
                    >
                      <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                        {proj.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{proj.reason}</p>
                      <p className="text-xs text-teal-700 dark:text-teal-400 font-medium">
                        Skills: {proj.target_skills.join(', ')}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <CareerMarketSearchPanel careerTitle={analysis.career_title} />
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
