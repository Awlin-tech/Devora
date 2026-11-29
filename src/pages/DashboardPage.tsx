import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Hammer, CheckCircle2, Compass, Award } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api, getApiErrorMessage } from '../services/api';
import type { DashboardSummary } from '../types/devora';

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard')
      .then(({ data }) => setSummary(data))
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  const firstActive = summary?.projects.active[0];

  return (
    <AppShell
      title={`Welcome back, ${summary?.profile?.full_name || user?.name || 'Student'}`}
      breadcrumb="Dashboard / Career-to-Project Overview"
      action={
        <div className="flex items-center gap-2">
          <Link
            to="/roadmap"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#151C30] border border-slate-700 hover:border-slate-500 text-[#F8FAFC] whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Continue Learning</span>
          </Link>
          <Link
            to={firstActive ? `/workspace/${firstActive.id}` : '/projects'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] whitespace-nowrap"
          >
            <Hammer className="w-3.5 h-3.5" />
            <span>Continue Building</span>
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 rounded-xl bg-[#151C30] border border-slate-800 animate-pulse" />
            ))}
          </div>
          <div className="h-64 rounded-xl bg-[#151C30] border border-slate-800 animate-pulse" />
        </div>
      ) : error || !summary ? (
        <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-6 text-sm text-red-200">
          {error || 'Unable to load dashboard.'}
        </div>
      ) : (
        <div className="space-y-6">
          {/* 3 Core Questions Row */}
          <section className="grid lg:grid-cols-3 gap-5">
            {/* 1. Where am I now? */}
            <article className="rounded-xl bg-[#151C30] border border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#22D3EE] mb-1">01. Where am I now?</p>
                <h2 className="font-display text-lg font-semibold text-[#F8FAFC] mb-2">
                  {summary.profile?.programming_experience || 'Beginner'} ·{' '}
                  {summary.profile?.degree || 'Student'}{' '}
                  {summary.profile?.academic_year ? `(${summary.profile.academic_year})` : ''}
                </h2>
                <p className="text-xs text-[#94A3B8] leading-relaxed mb-3">
                  <span className="text-[#F8FAFC] font-medium">Current skills: </span>
                  {summary.profile?.existing_skills?.length
                    ? summary.profile.existing_skills.join(', ')
                    : 'Not added yet'}
                </p>
                {summary.latestAssessment ? (
                  <p className="text-xs text-[#94A3B8] font-mono-tabular">
                    Latest quiz score: {summary.latestAssessment.quiz_score_percentage}% (
                    {summary.latestAssessment.correct_count}/
                    {summary.latestAssessment.total_questions})
                  </p>
                ) : (
                  <p className="text-xs text-[#94A3B8]">No skill quiz submitted yet.</p>
                )}
              </div>
              <div className="pt-4 mt-4 border-t border-slate-800/80">
                <Link
                  to="/assessment"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22D3EE] hover:underline"
                >
                  <span>{summary.latestAssessment ? 'View or retake assessment' : 'Take skill assessment'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>

            {/* 2. Where do I want to go? */}
            <article className="rounded-xl bg-[#151C30] border border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#3B82F6] mb-1">02. Where do I want to go?</p>
                <h2 className="font-display text-lg font-semibold text-[#F8FAFC] mb-2">
                  {summary.selectedCareer?.title || 'Target Career Not Set'}
                </h2>
                <p className="text-xs text-[#94A3B8] leading-relaxed mb-3">
                  {summary.profile?.career_goal ||
                    summary.selectedCareer?.short_description ||
                    'Select a career path to align your roadmap and project builds.'}
                </p>
                <p className="text-xs text-[#94A3B8] font-mono-tabular">
                  Pace: {summary.profile?.weekly_hours || 8} hrs/week · Timeline:{' '}
                  {summary.profile?.target_timeline_weeks || 12} weeks
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-800/80">
                <Link
                  to="/careers"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22D3EE] hover:underline"
                >
                  <span>{summary.selectedCareer ? 'Change or inspect target career' : 'Explore 10 careers'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>

            {/* 3. What should I do next? */}
            <article className="rounded-xl bg-[#151C30] border border-[#22D3EE]/40 p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#22D3EE] mb-1">03. What should I do next?</p>
                <h2 className="font-display text-lg font-semibold text-[#F8FAFC] mb-2">
                  {summary.recommendedNextAction.title}
                </h2>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {summary.recommendedNextAction.description}
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-800/80">
                <Link
                  to={summary.recommendedNextAction.ctaPath}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] transition-colors"
                >
                  <span>{summary.recommendedNextAction.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          </section>

          {/* Key Progress Metrics */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#151C30] border border-slate-800 p-5">
              <p className="text-xs text-[#94A3B8]">Roadmap Completion</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#F8FAFC] mt-1">
                {summary.roadmap.completionPercentage}%
              </p>
              <p className="text-xs text-[#94A3B8] font-mono-tabular mt-1">
                {summary.roadmap.completedTasks}/{summary.roadmap.totalTasks} tasks
              </p>
            </div>
            <div className="rounded-xl bg-[#151C30] border border-slate-800 p-5">
              <p className="text-xs text-[#94A3B8]">Active Project Builds</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#22D3EE] mt-1">
                {summary.projects.active.length}
              </p>
              <p className="text-xs text-[#94A3B8] mt-1">Guided checklists in progress</p>
            </div>
            <div className="rounded-xl bg-[#151C30] border border-slate-800 p-5">
              <p className="text-xs text-[#94A3B8]">Completed Builds</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#F8FAFC] mt-1">
                {summary.projects.completed.length}
              </p>
              <p className="text-xs text-[#94A3B8] mt-1">100% task completion</p>
            </div>
            <div className="rounded-xl bg-[#151C30] border border-slate-800 p-5">
              <p className="text-xs text-[#94A3B8]">Portfolio Showcase</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#F8FAFC] mt-1">
                {summary.portfolioCount}
              </p>
              <p className="text-xs text-[#94A3B8] mt-1">Published project proofs</p>
            </div>
          </section>

          {/* Skill Gaps & Active Projects */}
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Skill-Gap Summary */}
            <section className="lg:col-span-5 rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Skill-Gap Summary
                </h2>
                <Link to="/analysis" className="text-xs font-medium text-[#22D3EE] hover:underline">
                  Full analysis
                </Link>
              </div>

              {!summary.latestAnalysis ? (
                <div className="py-6 text-center space-y-3">
                  <Compass className="w-8 h-8 text-[#94A3B8] mx-auto" />
                  <p className="text-xs text-[#94A3B8]">
                    Run AI Career Intelligence to identify prioritized missing skills for your target role.
                  </p>
                  <Link
                    to="/analysis"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#22D3EE] text-[#0B1020]"
                  >
                    <span>Analyse Skill Gaps</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-[#94A3B8]">
                    Top gaps for <span className="text-[#F8FAFC] font-medium">{summary.latestAnalysis.career_title}</span>:
                  </p>
                  <ul className="divide-y divide-slate-800/80">
                    {summary.latestAnalysis.missing_skills.slice(0, 5).map((gap) => (
                      <li
                        key={gap.skill}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <span className="text-[#F8FAFC] font-medium truncate">{gap.skill}</span>
                        <span
                          className={`shrink-0 ${
                            gap.priority === 'High'
                              ? 'text-amber-400'
                              : gap.priority === 'Medium'
                              ? 'text-[#22D3EE]'
                              : 'text-[#94A3B8]'
                          }`}
                        >
                          {gap.priority}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Active & Completed Projects */}
            <section className="lg:col-span-7 rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Project Builds
                </h2>
                <Link to="/projects" className="text-xs font-medium text-[#22D3EE] hover:underline">
                  Discover projects
                </Link>
              </div>

              {summary.projects.totalBuilds === 0 ? (
                <div className="py-6 text-center space-y-3">
                  <Hammer className="w-8 h-8 text-[#94A3B8] mx-auto" />
                  <p className="text-xs text-[#94A3B8]">
                    You haven&apos;t started a project build yet. Pick a recommended project and click &ldquo;Build This&rdquo;.
                  </p>
                  <Link
                    to="/projects"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#22D3EE] text-[#0B1020]"
                  >
                    <span>Browse Projects</span>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80">
                  {[...summary.projects.active, ...summary.projects.completed].slice(0, 4).map((sp) => (
                    <Link
                      key={sp.id}
                      to={`/workspace/${sp.id}`}
                      className="block py-3.5 first:pt-1 last:pb-1 hover:opacity-90 transition-opacity"
                    >
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="min-w-0">
                          <p className="text-xs text-[#22D3EE] mb-0.5">
                            {sp.category} · {sp.status === 'completed' ? 'Completed' : 'Active Build'}
                          </p>
                          <p className="font-display text-sm font-semibold text-[#F8FAFC] truncate">
                            {sp.title}
                          </p>
                        </div>
                        <span className="font-mono-tabular text-sm font-semibold text-[#F8FAFC] shrink-0">
                          {sp.completion_percentage}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#0B1020] overflow-hidden">
                        <div
                          className="h-full bg-[#22D3EE] rounded-full"
                          style={{ width: `${sp.completion_percentage}%` }}
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Upcoming Milestones & Recent Activity */}
          <div className="grid lg:grid-cols-2 gap-6">
            <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Upcoming Roadmap Milestones
                </h2>
                <Link to="/roadmap" className="text-xs text-[#22D3EE] hover:underline">
                  Open roadmap
                </Link>
              </div>

              {summary.roadmap.upcomingMilestones.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">
                  Generate your personalised learning roadmap to track upcoming phase milestones.
                </p>
              ) : (
                <ul className="space-y-2.5 text-sm text-[#94A3B8]">
                  {summary.roadmap.upcomingMilestones.map((m) => (
                    <li key={m} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Recent Activity
                </h2>
                <Link to="/portfolio" className="inline-flex items-center gap-1 text-xs text-[#22D3EE] hover:underline">
                  <Award className="w-3.5 h-3.5" />
                  <span>Portfolio</span>
                </Link>
              </div>

              {summary.recentActivity.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">
                  Your assessments, analyses, and project milestones will appear here.
                </p>
              ) : (
                <ul className="space-y-2.5 text-xs">
                  {summary.recentActivity.map((act, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-3 border-b border-slate-800/70 pb-2 last:border-b-0 last:pb-0"
                    >
                      <span className="text-[#F8FAFC]">{act.label}</span>
                      <span className="font-mono-tabular text-[#94A3B8] shrink-0">
                        {act.timestamp.slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}
