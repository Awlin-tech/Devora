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
        <div className="h-64 rounded-xl bg-[#151C30] border border-slate-800 animate-pulse" />
      ) : error || !project ? (
        <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-6 text-sm text-red-200">
          {error || 'Project not found.'}
        </div>
      ) : (
        <div className="max-w-4xl space-y-6">
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Project Discovery</span>
          </Link>

          <div className="rounded-xl bg-[#151C30] border border-slate-800 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] mb-2">
                  <span className="text-[#22D3EE] font-medium">{project.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{project.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{project.estimated_duration}</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">{project.title}</h2>
              </div>

              <button
                type="button"
                onClick={handleBuildThis}
                disabled={building}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] disabled:opacity-60 transition-colors shrink-0 whitespace-nowrap"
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

            <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {project.description}
            </p>

            <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-800">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC] mb-2.5">
                  Expected Learning Outcomes
                </h3>
                <ul className="space-y-2 text-sm text-[#94A3B8]">
                  {project.learning_outcomes.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC] mb-2.5">
                  Main Features to Build
                </h3>
                <ul className="space-y-2 text-sm text-[#94A3B8]">
                  {project.main_features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <span className="text-[#3B82F6]">·</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-800 text-xs text-[#94A3B8]">
              <div>
                <p className="text-[#F8FAFC] font-medium mb-1">Technologies</p>
                <p>{project.technologies.join(' · ')}</p>
              </div>
              <div>
                <p className="text-[#F8FAFC] font-medium mb-1">Required / Developed Skills</p>
                <p>{project.required_skills.join(' · ')}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800">
              <h3 className="font-display text-sm font-semibold text-[#F8FAFC] mb-3">
                Guided Build Checklist Preview ({project.task_checklist.length} Steps)
              </h3>
              <ol className="space-y-2 text-sm text-[#94A3B8]">
                {project.task_checklist.map((step, idx) => (
                  <li key={idx} className="flex items-center gap-3">
                    <span className="font-mono-tabular text-xs text-[#22D3EE] w-5">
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
