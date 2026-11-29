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
        <p className="text-sm text-[#94A3B8] max-w-3xl">
          Projects are ranked specifically for your selected career, existing skills, and identified skill gaps. Click <strong className="text-[#F8FAFC]">Build This</strong> to launch an actionable workspace checklist.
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
                    ? 'bg-[#22D3EE] text-[#0B1020] border-[#22D3EE]'
                    : 'bg-[#151C30] text-[#94A3B8] border-slate-800 hover:text-[#F8FAFC]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#151C30] border border-slate-800 w-fit">
            {DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficulty(diff)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  difficulty === diff
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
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
              <div key={n} className="h-60 rounded-xl bg-[#151C30] border border-slate-800 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-6 text-sm text-red-200">
            {error}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-xl bg-[#151C30] border border-slate-800 p-8 text-center">
            <p className="text-sm text-[#94A3B8]">No projects match those filters.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {projects.map((project) => (
              <article
                key={project.id}
                className="rounded-xl bg-[#151C30] border border-slate-800 hover:border-slate-700 p-6 flex flex-col justify-between transition-colors"
              >
                <div className="space-y-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] mb-1.5">
                      <span className="text-[#22D3EE] font-medium">{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{project.estimated_duration}</span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                      {project.title}
                    </h2>
                  </div>

                  <p className="text-sm text-[#94A3B8] leading-relaxed">{project.description}</p>

                  {project.recommendation_reason && (
                    <p className="text-xs text-[#F8FAFC] bg-[#0B1020] border border-slate-800 rounded-lg px-3 py-2">
                      <span className="text-[#22D3EE] font-medium">Why recommended: </span>
                      {project.recommendation_reason}
                    </p>
                  )}

                  <div className="space-y-1 text-xs text-[#94A3B8]">
                    <p>
                      <span className="text-[#F8FAFC] font-medium">Technologies: </span>
                      {project.technologies.join(', ')}
                    </p>
                    <p>
                      <span className="text-[#F8FAFC] font-medium">Skills developed: </span>
                      {project.required_skills.join(', ')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 mt-5 border-t border-slate-800/80">
                  <Link
                    to={`/projects/${project.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] whitespace-nowrap"
                  >
                    <span>Project details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    type="button"
                    disabled={buildingId === project.id}
                    onClick={() => handleBuildThis(project)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] disabled:opacity-60 transition-colors whitespace-nowrap"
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
