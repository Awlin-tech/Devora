import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Map as MapIcon, RefreshCw, CheckSquare, Square, ArrowRight } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import type { RoadmapData, RoadmapTask } from '../types/devora';

export default function RoadmapPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/roadmaps')
      .then(({ data }) => setRoadmap(data.roadmap ?? null))
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load roadmap.')))
      .finally(() => setLoading(false));
  }, []);

  async function handleGenerateRoadmap() {
    setError('');
    setGenerating(true);
    try {
      const { data } = await api.post('/ai/generate-roadmap', {
        career_id: profile?.selected_career_id ?? undefined,
      });
      setRoadmap(data.roadmap);
      showToast('Personalised learning roadmap generated.', 'success');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to generate roadmap.'));
    } finally {
      setGenerating(false);
    }
  }

  async function handleToggleTask(task: RoadmapTask) {
    setTogglingId(task.id);
    try {
      const { data } = await api.put(`/roadmaps/tasks/${task.id}`, {
        is_completed: !task.is_completed,
      });
      setRoadmap((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          completion_percentage: data.completion_percentage,
          tasks: prev.tasks.map((t) => (t.id === task.id ? data.task : t)),
        };
      });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update task.'), 'error');
    } finally {
      setTogglingId(null);
    }
  }

  const phases = useMemo(() => {
    if (!roadmap) return [];
    const grouped = new Map<
      number,
      {
        phaseNumber: number;
        phaseTitle: string;
        duration: string;
        skills: string[];
        topics: string[];
        tasks: RoadmapTask[];
      }
    >();

    for (const task of roadmap.tasks) {
      if (!grouped.has(task.phase_number)) {
        grouped.set(task.phase_number, {
          phaseNumber: task.phase_number,
          phaseTitle: task.phase_title,
          duration: task.estimated_duration,
          skills: task.skills_to_learn,
          topics: task.topics,
          tasks: [],
        });
      }
      grouped.get(task.phase_number)!.tasks.push(task);
    }
    return Array.from(grouped.values()).sort((a, b) => a.phaseNumber - b.phaseNumber);
  }, [roadmap]);

  const completedCount = roadmap?.tasks.filter((t) => t.is_completed).length ?? 0;
  const totalCount = roadmap?.tasks.length ?? 0;

  return (
    <AppShell
      title="Personalised Learning Roadmap"
      breadcrumb="Learning Path / Phase Milestones & Tasks"
      action={
        roadmap ? (
          <button
            type="button"
            onClick={handleGenerateRoadmap}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Generating Roadmap...' : 'Regenerate Roadmap'}</span>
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

          {!roadmap ? (
            <div className="rounded-xl bg-[#151C30] border border-slate-800 p-8 text-center max-w-2xl mx-auto space-y-4">
              <MapIcon className="w-10 h-10 text-[#22D3EE] mx-auto" />
              <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                Build Your Personalised Learning Roadmap
              </h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Generate a structured phase-by-phase learning plan adapted to your target career, missing skills, experience level, and weekly hours.
              </p>
              <button
                type="button"
                onClick={handleGenerateRoadmap}
                disabled={generating}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8]"
              >
                <span>{generating ? 'Generating...' : 'Generate My Roadmap'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Roadmap Progress Header */}
              <div className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] mb-1">
                      <span className="text-[#22D3EE] font-medium">{roadmap.career_title}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{roadmap.total_weeks} weeks</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {roadmap.source === 'gemini_ai'
                          ? 'Generated by Gemini AI'
                          : 'Devora Rule-Based Roadmap Engine'}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#F8FAFC]">{roadmap.title}</h2>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <p className="font-mono-tabular text-2xl font-bold text-[#22D3EE]">
                      {roadmap.completion_percentage}%
                    </p>
                    <p className="text-xs text-[#94A3B8] font-mono-tabular">
                      {completedCount} of {totalCount} tasks completed
                    </p>
                  </div>
                </div>

                <div className="h-2 rounded-full bg-[#0B1020] overflow-hidden">
                  <div
                    className="h-full bg-[#22D3EE] rounded-full transition-all duration-300"
                    style={{ width: `${roadmap.completion_percentage}%` }}
                  />
                </div>
                <p className="text-xs text-[#94A3B8]">{roadmap.source_note}</p>
              </div>

              {/* Phases List */}
              <div className="space-y-5">
                {phases.map((phase) => {
                  const phaseDone = phase.tasks.filter((t) => t.is_completed).length;
                  return (
                    <section
                      key={phase.phaseNumber}
                      className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#22D3EE] mb-1">
                            <span className="font-mono-tabular">Phase 0{phase.phaseNumber}</span>
                            <span aria-hidden="true">·</span>
                            <span>{phase.duration}</span>
                          </div>
                          <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">
                            {phase.phaseTitle}
                          </h3>
                        </div>
                        <span className="text-xs font-mono-tabular text-[#94A3B8]">
                          {phaseDone}/{phase.tasks.length} tasks done
                        </span>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3 text-xs text-[#94A3B8]">
                        <p>
                          <span className="text-[#F8FAFC] font-medium">Skills: </span>
                          {phase.skills.join(', ')}
                        </p>
                        <p>
                          <span className="text-[#F8FAFC] font-medium">Topics: </span>
                          {phase.topics.join(' · ')}
                        </p>
                      </div>

                      <div className="space-y-3 pt-2">
                        {phase.tasks.map((task) => (
                          <div
                            key={task.id}
                            className={`rounded-xl border p-4 transition-colors ${
                              task.is_completed
                                ? 'bg-[#0B1020]/60 border-[#22D3EE]/30'
                                : 'bg-[#0B1020] border-slate-800'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <button
                                type="button"
                                disabled={togglingId === task.id}
                                onClick={() => handleToggleTask(task)}
                                aria-label={`Mark "${task.task_title}" as ${
                                  task.is_completed ? 'incomplete' : 'completed'
                                }`}
                                className="mt-0.5 text-[#22D3EE] hover:opacity-80 shrink-0"
                              >
                                {task.is_completed ? (
                                  <CheckSquare className="w-5 h-5" />
                                ) : (
                                  <Square className="w-5 h-5 text-[#64748B]" />
                                )}
                              </button>
                              <div className="flex-1 space-y-1.5 min-w-0">
                                <p
                                  className={`text-sm font-medium ${
                                    task.is_completed
                                      ? 'line-through text-[#94A3B8]'
                                      : 'text-[#F8FAFC]'
                                  }`}
                                >
                                  {task.task_title}
                                </p>
                                <div className="grid sm:grid-cols-3 gap-2 text-xs text-[#94A3B8]">
                                  <p>
                                    <span className="text-[#F8FAFC] font-medium">Milestone: </span>
                                    {task.milestone}
                                  </p>
                                  <p>
                                    <span className="text-[#F8FAFC] font-medium">Resource: </span>
                                    {task.recommended_resource}
                                  </p>
                                  <p>
                                    <span className="text-[#F8FAFC] font-medium">Activity: </span>
                                    {task.practical_activity}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>

              <div className="rounded-xl bg-[#151C30] border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-[#94A3B8]">
                  Ready to turn these skills into proof? Pick a recommended project and launch your Build Workspace.
                </p>
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] whitespace-nowrap shrink-0"
                >
                  <span>Discover Recommended Projects</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
