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

  return (
    <AppShell
      title="Progress Analytics"
      breadcrumb="Analytics / Transparent Metrics & Milestones"
    >
      {loading ? (
        <div className="h-64 rounded-xl bg-[#151C30] border border-slate-800 animate-pulse" />
      ) : error || !data ? (
        <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-6 text-sm text-red-200">
          {error || 'Unable to load analytics.'}
        </div>
      ) : (
        <div className="space-y-6">
          <p className="text-xs text-[#94A3B8]">
            All percentages below are directly computed from stored database records—no synthetic readiness scores are used.
          </p>

          {/* Summary Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#151C30] border border-slate-800 p-5">
              <p className="text-xs text-[#94A3B8]">Completed Roadmap Tasks</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#22D3EE] mt-1">
                {data.roadmapStats.completedTasks}
              </p>
              <p className="text-xs text-[#94A3B8] mt-1">
                Derived from checked roadmap items
              </p>
            </div>
            <div className="rounded-xl bg-[#151C30] border border-slate-800 p-5">
              <p className="text-xs text-[#94A3B8]">Remaining Roadmap Tasks</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#F8FAFC] mt-1">
                {data.roadmapStats.remainingTasks}
              </p>
              <p className="text-xs text-[#94A3B8] font-mono-tabular mt-1">
                Total tasks: {data.roadmapStats.totalTasks}
              </p>
            </div>
            <div className="rounded-xl bg-[#151C30] border border-slate-800 p-5">
              <p className="text-xs text-[#94A3B8]">Active Projects</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#F8FAFC] mt-1">
                {data.projectStats.activeCount}
              </p>
              <p className="text-xs text-[#94A3B8] mt-1">Workspaces under 100%</p>
            </div>
            <div className="rounded-xl bg-[#151C30] border border-slate-800 p-5">
              <p className="text-xs text-[#94A3B8]">Completed Projects</p>
              <p className="font-mono-tabular text-2xl font-bold text-emerald-400 mt-1">
                {data.projectStats.completedCount}
              </p>
              <p className="text-xs text-[#94A3B8] mt-1">100% task checklists</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Roadmap Phase Progress Chart */}
            <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Roadmap Tasks by Phase
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Formula: completed tasks vs remaining tasks per phase
                </p>
              </div>

              {data.roadmapStats.phaseBreakdown.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-12 text-center">
                  Generate a roadmap to view phase-by-phase task completion.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.roadmapStats.phaseBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="phase" stroke="#94A3B8" fontSize={12} />
                      <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0B1020',
                          borderColor: '#334155',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="completed" name="Completed" stackId="a" fill="#22D3EE" radius={[0, 0, 0, 0]} isAnimationActive={false} />
                      <Bar dataKey="remaining" name="Remaining" stackId="a" fill="#334155" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Assessment Score History Chart */}
            <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Skill Assessment Quiz History
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Formula: (correct MCQ answers / total quiz questions) × 100
                </p>
              </div>

              {data.assessmentHistory.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-12 text-center">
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
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="attempt" stroke="#94A3B8" fontSize={12} />
                      <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0B1020',
                          borderColor: '#334155',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="score" name="Quiz Score (%)" fill="#3B82F6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          {/* Project Build Breakdown */}
          <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Project Build Progress
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Formula: (completed checklist tasks / total project tasks) × 100
              </p>
            </div>

            {data.projectStats.builds.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">No project workspaces started yet.</p>
            ) : (
              <div className="space-y-3">
                {data.projectStats.builds.map((b) => (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#F8FAFC] font-medium">{b.title}</span>
                      <span className="font-mono-tabular text-[#94A3B8]">
                        {b.completed_tasks}/{b.total_tasks} tasks ({b.completion_percentage}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0B1020] overflow-hidden">
                      <div
                        className="h-full bg-[#22D3EE] rounded-full"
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
