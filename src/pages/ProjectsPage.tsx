import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Hammer, ArrowRight } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import type { ProjectCatalogItem } from '../types/devora';

type ProjectWithBuild = ProjectCatalogItem & { existing_student_project_id?: number | null };

const CATEGORIES = [
  'All',
  'Web Development',
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Cybersecurity',
  'Robotics',
  'Internet of Things',
  'Mobile Development',
  'Cloud Computing',
];

const DIFFICULTIES = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export default function ProjectsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<ProjectWithBuild[]>([]);
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [loading, setLoading] = useState(true);
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'All') params.set('category', category);
    if (difficulty !== 'All') params.set('difficulty', difficulty);

    api
      .get(`/projects?${params.toString()}`)
      .then(({ data }) => setProjects(data.projects || []))
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load projects.')))
      .finally(() => setLoading(false));
  }, [category, difficulty]);

  async function handleBuildThis(project: ProjectWithBuild) {
    setBuildingId(project.id);
    try {
      const { data } = await api.post(`/projects/${project.id}/build`);
      const spId = data.studentProject?.id;
      showToast(
        data.resumed
          ? `Resuming your active workspace for "${project.title}".`
          : `Workspace created for "${project.title}"!`,
        'success'
      );
      if (spId) {
        navigate(`/workspace/${spId}`);
      } else {
        navigate('/workspace');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not start project build.'), 'error');
    } finally {
      setBuildingId(null);
    }
  }

  return (
    <AppShell
      title="Project Discovery"
      breadcrumb="Career-to-Project Intelligence / Guided Builds"
    >
      <div className="space-y-6">
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Projects are ranked specifically for your selected career, existing skills, and identified skill gaps. Click <strong className="text-slate-900 dark:text-slate-100">Build This</strong> to launch an actionable workspace checklist.
        </p>

        {/* Filters */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors border ${
                  category === cat
                    ? 'bg-indigo-600 dark:bg-indigo-500 text-white border-indigo-600 dark:border-indigo-500'
                    : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 w-fit">
            {DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficulty(diff)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  difficulty === diff
                    ? 'bg-teal-600 dark:bg-teal-500 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-60 rounded-xl surface-card animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-200">
            {error}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-xl surface-card p-8 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">No projects match those filters.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {projects.map((project) => (
              <article
                key={project.id}
                className="rounded-xl surface-card hover:border-indigo-300 dark:hover:border-slate-700 p-6 flex flex-col justify-between transition-colors"
              >
                <div className="space-y-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                      <span className="text-indigo-600 dark:text-indigo-400 font-semibold">{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{project.estimated_duration}</span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                      {project.title}
                    </h2>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{project.description}</p>

                  {project.recommendation_reason && (
                    <p className="text-xs text-slate-800 dark:text-slate-200 surface-subtle rounded-lg px-3 py-2">
                      <span className="text-teal-600 dark:text-teal-400 font-semibold">Why recommended: </span>
                      {project.recommendation_reason}
                    </p>
                  )}

                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    <p>
                      <span className="text-slate-900 dark:text-slate-100 font-medium">Technologies: </span>
                      {project.technologies.join(', ')}
                    </p>
                    <p>
                      <span className="text-slate-900 dark:text-slate-100 font-medium">Skills developed: </span>
                      {project.required_skills.join(', ')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 mt-5 border-t border-slate-200 dark:border-slate-800/80">
                  <Link
                    to={`/projects/${project.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 whitespace-nowrap"
                  >
                    <span>Project details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    type="button"
                    disabled={buildingId === project.id}
                    onClick={() => handleBuildThis(project)}
                    className="btn-primary !px-4 !py-2 !rounded-lg !text-xs"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    <span>
                      {buildingId === project.id
                        ? 'Opening...'
                        : project.existing_student_project_id
                        ? 'Resume Build'
                        : 'Build This'}
                    </span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
