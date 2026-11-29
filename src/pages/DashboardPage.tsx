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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-slate-500 text-slate-800 dark:text-slate-100 whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Continue Learning</span>
          </Link>
          <Link
            to={firstActive ? `/workspace/${firstActive.id}` : '/projects'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white whitespace-nowrap"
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
              <div key={n} className="h-44 rounded-xl surface-card animate-pulse" />
            ))}
          </div>
          <div className="h-64 rounded-xl surface-card animate-pulse" />
        </div>
      ) : error || !summary ? (
        <div className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-200">
          {error || 'Unable to load dashboard.'}
        </div>
      ) : (
        <div className="space-y-6">
          {/* 3 Core Questions Row */}
          <section className="grid lg:grid-cols-3 gap-5">
            {/* 1. Where am I now? */}
            <article className="rounded-xl surface-card p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
                  01. Where am I now?
                </p>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50 mb-2">
                  {summary.profile?.programming_experience || 'Beginner'} ·{' '}
                  {summary.profile?.degree || 'Student'}{' '}
                  {summary.profile?.academic_year ? `(${summary.profile.academic_year})` : ''}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                  <span className="text-slate-900 dark:text-slate-100 font-medium">Current skills: </span>
                  {summary.profile?.existing_skills?.length
                    ? summary.profile.existing_skills.join(', ')
                    : 'Not added yet'}
                </p>
                {summary.latestAssessment ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono-tabular">
                    Latest quiz score: {summary.latestAssessment.quiz_score_percentage}% (
                    {summary.latestAssessment.correct_count}/
                    {summary.latestAssessment.total_questions})
                  </p>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">No skill quiz submitted yet.</p>
                )}
              </div>
              <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800/80">
                <Link
                  to="/assessment"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <span>{summary.latestAssessment ? 'View or retake assessment' : 'Take skill assessment'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>

            {/* 2. Where do I want to go? */}
            <article className="rounded-xl surface-card p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-teal-600 dark:text-teal-400 mb-1">
                  02. Where do I want to go?
                </p>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50 mb-2">
                  {summary.selectedCareer?.title || 'Target Career Not Set'}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                  {summary.profile?.career_goal ||
                    summary.selectedCareer?.short_description ||
                    'Select a career path to align your roadmap and project builds.'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-mono-tabular">
                  Pace: {summary.profile?.weekly_hours || 8} hrs/week · Timeline:{' '}
                  {summary.profile?.target_timeline_weeks || 12} weeks
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800/80">
                <Link
                  to="/careers"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <span>{summary.selectedCareer ? 'Change or inspect target career' : 'Explore 10 careers'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>

            {/* 3. What should I do next? */}
            <article className="rounded-xl bg-white dark:bg-[#111827] border border-indigo-300 dark:border-indigo-500/40 shadow-sm dark:shadow-none p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
                  03. What should I do next?
                </p>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50 mb-2">
                  {summary.recommendedNextAction.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {summary.recommendedNextAction.description}
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800/80">
                <Link
                  to={summary.recommendedNextAction.ctaPath}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white transition-colors"
                >
                  <span>{summary.recommendedNextAction.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          </section>

          {/* Key Progress Metrics */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Roadmap Completion</p>
              <p className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">
                {summary.roadmap.completionPercentage}%
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular mt-1">
                {summary.roadmap.completedTasks}/{summary.roadmap.totalTasks} tasks
              </p>
            </div>
            <div className="rounded-xl surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Active Project Builds</p>
              <p className="font-mono-tabular text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                {summary.projects.active.length}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Guided checklists in progress</p>
            </div>
            <div className="rounded-xl surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Completed Builds</p>
              <p className="font-mono-tabular text-2xl font-bold text-teal-600 dark:text-teal-400 mt-1">
                {summary.projects.completed.length}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">100% task completion</p>
            </div>
            <div className="rounded-xl surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Portfolio Showcase</p>
              <p className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">
                {summary.portfolioCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Published project proofs</p>
            </div>
          </section>

          {/* Skill Gaps & Active Projects */}
          <div className="grid lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 rounded-xl surface-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                  Skill-Gap Summary
                </h2>
                <Link to="/analysis" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                  Full analysis
                </Link>
              </div>

              {!summary.latestAnalysis ? (
                <div className="py-6 text-center space-y-3">
                  <Compass className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Run AI Career Intelligence to identify prioritized missing skills for your target role.
                  </p>
                  <Link
                    to="/analysis"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 text-white"
                  >
                    <span>Analyse Skill Gaps</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Top gaps for{' '}
                    <span className="text-slate-900 dark:text-slate-100 font-medium">
                      {summary.latestAnalysis.career_title}
                    </span>
                    :
                  </p>
                  <ul className="divide-y divide-slate-200 dark:divide-slate-800/80">
                    {summary.latestAnalysis.missing_skills.slice(0, 5).map((gap) => (
                      <li
                        key={gap.skill}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <span className="text-slate-900 dark:text-slate-100 font-medium truncate">
                          {gap.skill}
                        </span>
                        <span
                          className={`shrink-0 font-medium ${
                            gap.priority === 'High'
                              ? 'text-amber-600 dark:text-amber-400'
                              : gap.priority === 'Medium'
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-slate-500 dark:text-slate-400'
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

            <section className="lg:col-span-7 rounded-xl surface-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                  Project Builds
                </h2>
                <Link to="/projects" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                  Discover projects
                </Link>
              </div>

              {summary.projects.totalBuilds === 0 ? (
                <div className="py-6 text-center space-y-3">
                  <Hammer className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    You haven&apos;t started a project build yet. Pick a recommended project and click &ldquo;Build This&rdquo;.
                  </p>
                  <Link
                    to="/projects"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 text-white"
                  >
                    <span>Browse Projects</span>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                  {[...summary.projects.active, ...summary.projects.completed].slice(0, 4).map((sp) => (
                    <Link
                      key={sp.id}
                      to={`/workspace/${sp.id}`}
                      className="block py-3.5 first:pt-1 last:pb-1 hover:opacity-90 transition-opacity"
                    >
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="min-w-0">
                          <p className="text-xs text-indigo-600 dark:text-indigo-400 mb-0.5 font-medium">
                            {sp.category} · {sp.status === 'completed' ? 'Completed' : 'Active Build'}
                          </p>
                          <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                            {sp.title}
                          </p>
                        </div>
                        <span className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-50 shrink-0">
                          {sp.completion_percentage}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-teal-600 dark:bg-teal-400 rounded-full"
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
            <section className="rounded-xl surface-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                  Upcoming Roadmap Milestones
                </h2>
                <Link to="/roadmap" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                  Open roadmap
                </Link>
              </div>

              {summary.roadmap.upcomingMilestones.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Generate your personalised learning roadmap to track upcoming phase milestones.
                </p>
              ) : (
                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                  {summary.roadmap.upcomingMilestones.map((m) => (
                    <li key={m} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl surface-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                  Recent Activity
                </h2>
                <Link
                  to="/portfolio"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Portfolio</span>
                </Link>
              </div>

              {summary.recentActivity.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Your assessments, analyses, and project milestones will appear here.
                </p>
              ) : (
                <ul className="space-y-2.5 text-xs">
                  {summary.recentActivity.map((act, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800/70 pb-2 last:border-b-0 last:pb-0"
                    >
                      <span className="text-slate-800 dark:text-slate-100">{act.label}</span>
                      <span className="font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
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
