import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Hammer } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import type { ProjectCatalogItem } from '../types/devora';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState<
    (ProjectCatalogItem & { existing_student_project_id?: number | null }) | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api
      .get(`/projects/${id}`)
      .then(({ data }) => setProject(data.project))
      .catch((err) => setError(getApiErrorMessage(err, 'Project not found.')))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleBuildThis() {
    if (!project) return;
    setBuilding(true);
    try {
      const { data } = await api.post(`/projects/${project.id}/build`);
      showToast(
        data.resumed ? 'Resumed existing project workspace.' : 'Project workspace created!',
        'success'
      );
      navigate(`/workspace/${data.studentProject.id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not launch workspace.'), 'error');
    } finally {
      setBuilding(false);
    }
  }

  return (
    <AppShell
      title={project?.title || 'Project Details'}
      breadcrumb="Project Discovery / Specification"
    >
      {loading ? (
        <div className="h-64 rounded-xl surface-card animate-pulse" />
      ) : error || !project ? (
        <div className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-200">
          {error || 'Project not found.'}
        </div>
      ) : (
        <div className="max-w-4xl space-y-6">
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Project Discovery</span>
          </Link>

          <div className="rounded-xl surface-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold">{project.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{project.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{project.estimated_duration}</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{project.title}</h2>
              </div>

              <button
                type="button"
                onClick={handleBuildThis}
                disabled={building}
                className="btn-primary"
              >
                <Hammer className="w-4 h-4" />
                <span>
                  {building
                    ? 'Launching...'
                    : project.existing_student_project_id
                    ? 'Resume Build'
                    : 'Build This'}
                </span>
              </button>
            </div>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              {project.description}
            </p>

            <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 mb-2.5">
                  Expected Learning Outcomes
                </h3>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  {project.learning_outcomes.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 mb-2.5">
                  Main Features to Build
                </h3>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  {project.main_features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <span className="text-indigo-600 dark:text-indigo-400 font-bold">·</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              <div>
                <p className="text-slate-900 dark:text-slate-100 font-medium mb-1">Technologies</p>
                <p>{project.technologies.join(' · ')}</p>
              </div>
              <div>
                <p className="text-slate-900 dark:text-slate-100 font-medium mb-1">Required / Developed Skills</p>
                <p>{project.required_skills.join(' · ')}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 mb-3">
                Guided Build Checklist Preview ({project.task_checklist.length} Steps)
              </h3>
              <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                {project.task_checklist.map((step, idx) => (
                  <li key={idx} className="flex items-center gap-3">
                    <span className="font-mono-tabular text-xs font-semibold text-indigo-600 dark:text-indigo-400 w-5">
                      0{idx + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
