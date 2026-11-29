import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckSquare, Square, Award, Hammer, ArrowRight } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { FirestoreBuildNotesPanel } from '../components/FirestoreBuildNotesPanel';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import type { ProjectTaskItem, StudentProject } from '../types/devora';

export default function WorkspacePage() {
  const { studentProjectId } = useParams();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [builds, setBuilds] = useState<StudentProject[]>([]);
  const [activeBuild, setActiveBuild] = useState<StudentProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get('/student/projects')
      .then(({ data }) => {
        const list = (data.studentProjects || []) as StudentProject[];
        setBuilds(list);
        if (studentProjectId) {
          const found = list.find((b) => b.id === Number(studentProjectId));
          setActiveBuild(found ?? list[0] ?? null);
        } else {
          setActiveBuild(list[0] ?? null);
        }
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load project workspaces.')))
      .finally(() => setLoading(false));
  }, [studentProjectId]);

  async function handleToggleTask(task: ProjectTaskItem) {
    setTogglingId(task.id);
    try {
      const { data } = await api.put(`/student/projects/tasks/${task.id}`, {
        is_completed: !task.is_completed,
      });
      const updated = data.studentProject as StudentProject;
      setActiveBuild(updated);
      setBuilds((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      if (updated.completion_percentage === 100) {
        showToast(`"${updated.title}" is 100% complete! You can showcase it in your Portfolio.`, 'success');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update task status.'), 'error');
    } finally {
      setTogglingId(null);
    }
  }

  async function handlePublishToPortfolio() {
    if (!activeBuild) return;
    setPublishing(true);
    try {
      await api.post('/portfolio', {
        student_project_id: activeBuild.id,
        title: activeBuild.title,
        description: activeBuild.description,
        technologies: activeBuild.technologies,
        skills_demonstrated: activeBuild.required_skills,
        challenges_faced: 'Completed all structured engineering milestones and verified end-to-end functionality.',
        what_learned: `Applied ${activeBuild.required_skills.slice(0, 4).join(', ')} inside a working project build.`,
        github_url: '',
        live_demo_url: '',
        completion_date: new Date().toISOString().slice(0, 10),
      });
      showToast('Added project to your Portfolio Showcase!', 'success');
      navigate('/portfolio');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not add to portfolio.'), 'error');
    } finally {
      setPublishing(false);
    }
  }

  return (
    <AppShell
      title="Build Workspace"
      breadcrumb="Build This / Guided Project Execution"
      action={
        <Link
          to="/projects"
          className="btn-secondary !px-3.5 !py-2 !rounded-lg !text-xs"
        >
          <span>Discover More Projects</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      }
    >
      {loading ? (
        <div className="h-64 rounded-xl surface-card animate-pulse" />
      ) : error ? (
        <div className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-200">
          {error}
        </div>
      ) : builds.length === 0 || !activeBuild ? (
        <div className="rounded-xl surface-card p-8 text-center max-w-2xl mx-auto space-y-4">
          <Hammer className="w-10 h-10 text-indigo-600 dark:text-indigo-400 mx-auto" />
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            No Active Project Builds Yet
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Explore recommended projects matched to your target career and click &ldquo;Build This&rdquo; to launch a guided task workspace.
          </p>
          <Link
            to="/projects"
            className="btn-primary"
          >
            <span>Explore Projects</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Workspace Selector List */}
          <aside className="lg:col-span-4 space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-500 dark:text-slate-400 px-1">
              Your Project Builds ({builds.length})
            </h2>
            <div className="space-y-2.5">
              {builds.map((b) => {
                const isSelected = b.id === activeBuild.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setActiveBuild(b);
                      navigate(`/workspace/${b.id}`, { replace: true });
                    }}
                    className={`w-full text-left rounded-xl border p-4 transition-colors ${
                      isSelected
                        ? 'bg-white dark:bg-[#111827] border-indigo-500 dark:border-indigo-400 shadow-sm dark:shadow-none'
                        : 'bg-white/70 dark:bg-[#111827]/60 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{b.category}</span>
                      <span className="font-mono-tabular text-xs font-semibold text-slate-900 dark:text-slate-50">
                        {b.completion_percentage}%
                      </span>
                    </div>
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 mb-2">
                      {b.title}
                    </p>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-teal-600 dark:bg-teal-400 rounded-full"
                        style={{ width: `${b.completion_percentage}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active Build Checklist & Synced Build Notes */}
          <div className="lg:col-span-8 space-y-6">
            <section className="rounded-xl surface-card p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold">{activeBuild.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeBuild.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>Status: {activeBuild.status === 'completed' ? 'Completed' : 'In Progress'}</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                    {activeBuild.title}
                  </h2>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <p className="font-mono-tabular text-2xl font-bold text-teal-600 dark:text-teal-400">
                    {activeBuild.completion_percentage}%
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {activeBuild.tasks.filter((t) => t.is_completed).length} /{' '}
                    {activeBuild.tasks.length} tasks done
                  </p>
                </div>
              </div>

              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-teal-600 dark:bg-teal-400 rounded-full transition-all duration-300"
                  style={{ width: `${activeBuild.completion_percentage}%` }}
                />
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{activeBuild.description}</p>

              <div className="grid sm:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                <p>
                  <span className="text-slate-900 dark:text-slate-100 font-medium">Technologies: </span>
                  {activeBuild.technologies.join(' · ')}
                </p>
                <p>
                  <span className="text-slate-900 dark:text-slate-100 font-medium">Skills developed: </span>
                  {activeBuild.required_skills.join(' · ')}
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Actionable Build Checklist
                </h3>
                {activeBuild.tasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    disabled={togglingId === task.id}
                    onClick={() => handleToggleTask(task)}
                    className={`w-full text-left flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                      task.is_completed
                        ? 'bg-teal-50/70 dark:bg-teal-950/20 border-teal-300 dark:border-teal-500/40 text-slate-500 dark:text-slate-400'
                        : 'bg-slate-50 dark:bg-[#090D16] border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {task.is_completed ? (
                      <CheckSquare className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                    )}
                    <span className={`text-sm ${task.is_completed ? 'line-through' : ''}`}>
                      <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400 mr-2">
                        {task.step_order}.
                      </span>
                      {task.task_title}
                    </span>
                  </button>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Progress formula: (completed tasks / total tasks) × 100
                </p>
                <button
                  type="button"
                  disabled={publishing}
                  onClick={handlePublishToPortfolio}
                  className="btn-primary !px-4 !py-2.5 !text-xs"
                >
                  <Award className="w-4 h-4" />
                  <span>{publishing ? 'Publishing...' : 'Add to Portfolio Showcase'}</span>
                </button>
              </div>
            </section>

            <FirestoreBuildNotesPanel activeProjectTitle={activeBuild.title} />
          </div>
        </div>
      )}
    </AppShell>
  );
}
