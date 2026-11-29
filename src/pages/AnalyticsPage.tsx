import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { AppShell } from '../components/AppShell';
import { useTheme } from '../context/ThemeContext';
import { api, getApiErrorMessage } from '../services/api';
import type { AssessmentResult } from '../types/devora';

interface AnalyticsPayload {
  roadmapStats: {
    completedTasks: number;
    remainingTasks: number;
    totalTasks: number;
    completionPercentage: number;
    phaseBreakdown: Array<{ phase: string; completed: number; remaining: number }>;
    milestonesCompleted: string[];
  };
  projectStats: {
    activeCount: number;
    completedCount: number;
    builds: Array<{
      id: number;
      title: string;
      status: string;
      completion_percentage: number;
      completed_tasks: number;
      total_tasks: number;
    }>;
  };
  assessmentHistory: AssessmentResult[];
}

export default function AnalyticsPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/analytics')
      .then((res) => setData(res.data))
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load analytics.')))
      .finally(() => setLoading(false));
  }, []);

  const gridStroke = isDark ? '#1F2937' : '#E2E8F0';
  const axisStroke = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: isDark ? '#090D16' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#CBD5E1',
    color: isDark ? '#F8FAFC' : '#0F172A',
    fontSize: '12px',
    borderRadius: '0.75rem',
  };
  const remainingFill = isDark ? '#334155' : '#CBD5E1';
  const completedFill = isDark ? '#2DD4BF' : '#0D9488';
  const scoreFill = isDark ? '#6366F1' : '#4F46E5';

  return (
    <AppShell
      title="Progress Analytics"
      breadcrumb="Analytics / Transparent Metrics & Milestones"
    >
      {loading ? (
        <div className="h-64 rounded-xl surface-card animate-pulse" />
      ) : error || !data ? (
        <div className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-200">
          {error || 'Unable to load analytics.'}
        </div>
      ) : (
        <div className="space-y-6">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            All percentages below are directly computed from stored database records—no synthetic readiness scores are used.
          </p>

          {/* Summary Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Completed Roadmap Tasks</p>
              <p className="font-mono-tabular text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                {data.roadmapStats.completedTasks}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Derived from checked roadmap items
              </p>
            </div>
            <div className="rounded-xl surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Remaining Roadmap Tasks</p>
              <p className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">
                {data.roadmapStats.remainingTasks}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular mt-1">
                Total tasks: {data.roadmapStats.totalTasks}
              </p>
            </div>
            <div className="rounded-xl surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Active Projects</p>
              <p className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">
                {data.projectStats.activeCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Workspaces under 100%</p>
            </div>
            <div className="rounded-xl surface-card p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Completed Projects</p>
              <p className="font-mono-tabular text-2xl font-bold text-teal-600 dark:text-teal-400 mt-1">
                {data.projectStats.completedCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">100% task checklists</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Roadmap Phase Progress Chart */}
            <section className="rounded-xl surface-card p-6 space-y-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                  Roadmap Tasks by Phase
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Formula: completed tasks vs remaining tasks per phase
                </p>
              </div>

              {data.roadmapStats.phaseBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-12 text-center">
                  Generate a roadmap to view phase-by-phase task completion.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.roadmapStats.phaseBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                      <XAxis dataKey="phase" stroke={axisStroke} fontSize={12} />
                      <YAxis allowDecimals={false} stroke={axisStroke} fontSize={12} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="completed" name="Completed" stackId="a" fill={completedFill} radius={[0, 0, 0, 0]} isAnimationActive={false} />
                      <Bar dataKey="remaining" name="Remaining" stackId="a" fill={remainingFill} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Assessment Score History Chart */}
            <section className="rounded-xl surface-card p-6 space-y-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                  Skill Assessment Quiz History
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Formula: (correct MCQ answers / total quiz questions) × 100
                </p>
              </div>

              {data.assessmentHistory.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-12 text-center">
                  Complete the Skill Assessment to plot your verified quiz history.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.assessmentHistory.map((item, idx) => ({
                        attempt: `Attempt ${idx + 1}`,
                        score: item.quiz_score_percentage,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                      <XAxis dataKey="attempt" stroke={axisStroke} fontSize={12} />
                      <YAxis domain={[0, 100]} stroke={axisStroke} fontSize={12} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="score" name="Quiz Score (%)" fill={scoreFill} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          {/* Project Build Breakdown */}
          <section className="rounded-xl surface-card p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                Project Build Progress
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Formula: (completed checklist tasks / total project tasks) × 100
              </p>
            </div>

            {data.projectStats.builds.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No project workspaces started yet.</p>
            ) : (
              <div className="space-y-3">
                {data.projectStats.builds.map((b) => (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-900 dark:text-slate-100 font-medium">{b.title}</span>
                      <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                        {b.completed_tasks}/{b.total_tasks} tasks ({b.completion_percentage}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-teal-600 dark:bg-teal-400 rounded-full"
                        style={{ width: `${b.completion_percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}
