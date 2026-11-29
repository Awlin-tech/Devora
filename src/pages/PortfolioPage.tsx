import React, { useEffect, useState } from 'react';
import { Plus, ExternalLink, Pencil, Trash2, Award, X } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import type { PortfolioProject } from '../types/devora';

interface FormState {
  title: string;
  description: string;
  technologies: string;
  skills_demonstrated: string;
  challenges_faced: string;
  what_learned: string;
  github_url: string;
  live_demo_url: string;
  completion_date: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  description: '',
  technologies: '',
  skills_demonstrated: '',
  challenges_faced: '',
  what_learned: '',
  github_url: '',
  live_demo_url: '',
  completion_date: new Date().toISOString().slice(0, 10),
};

export default function PortfolioPage() {
  const { showToast } = useToast();

  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/portfolio')
      .then(({ data }) => setProjects(data.projects || []))
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load portfolio.')))
      .finally(() => setLoading(false));
  }, []);

  function openNewForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowForm(true);
  }

  function openEditForm(item: PortfolioProject) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      description: item.description,
      technologies: item.technologies.join(', '),
      skills_demonstrated: item.skills_demonstrated.join(', '),
      challenges_faced: item.challenges_faced,
      what_learned: item.what_learned,
      github_url: item.github_url,
      live_demo_url: item.live_demo_url,
      completion_date: item.completion_date,
    });
    setError('');
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || !form.description.trim()) {
      setError('Project title and description are required.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const { data } = await api.put(`/portfolio/${editingId}`, form);
        setProjects((prev) => prev.map((p) => (p.id === editingId ? data.project : p)));
        showToast('Portfolio project updated.', 'success');
      } else {
        const { data } = await api.post('/portfolio', form);
        setProjects((prev) => [data.project, ...prev]);
        showToast('Project added to portfolio!', 'success');
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save portfolio entry.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number, title: string) {
    try {
      await api.delete(`/portfolio/${id}`);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      showToast(`Removed "${title}" from portfolio.`, 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to remove portfolio entry.'), 'error');
    }
  }

  return (
    <AppShell
      title="Portfolio & Project Showcase"
      breadcrumb="Proof of Work / Completed & Independent Projects"
      action={
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Project</span>
        </button>
      }
    >
      <div className="space-y-6">
        {showForm && (
          <section className="rounded-xl bg-[#151C30] border border-[#22D3EE]/50 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                {editingId ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close project form"
                className="text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pf-title" className="block text-xs font-medium text-[#F8FAFC] mb-1">
                    Project title
                  </label>
                  <input
                    id="pf-title"
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                  />
                </div>
                <div>
                  <label htmlFor="pf-date" className="block text-xs font-medium text-[#F8FAFC] mb-1">
                    Completion date
                  </label>
                  <input
                    id="pf-date"
                    type="date"
                    value={form.completion_date}
                    onChange={(e) => setForm((f) => ({ ...f, completion_date: e.target.value }))}
                    className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2 text-sm font-mono-tabular text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pf-desc" className="block text-xs font-medium text-[#F8FAFC] mb-1">
                  Description
                </label>
                <textarea
                  id="pf-desc"
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pf-tech" className="block text-xs font-medium text-[#F8FAFC] mb-1">
                    Technologies used (comma-separated)
                  </label>
                  <input
                    id="pf-tech"
                    type="text"
                    value={form.technologies}
                    onChange={(e) => setForm((f) => ({ ...f, technologies: e.target.value }))}
                    placeholder="React, Node.js, MySQL"
                    className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                  />
                </div>
                <div>
                  <label htmlFor="pf-skills" className="block text-xs font-medium text-[#F8FAFC] mb-1">
                    Skills demonstrated (comma-separated)
                  </label>
                  <input
                    id="pf-skills"
                    type="text"
                    value={form.skills_demonstrated}
                    onChange={(e) => setForm((f) => ({ ...f, skills_demonstrated: e.target.value }))}
                    placeholder="REST APIs, JWT Auth, SQL Modeling"
                    className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pf-challenges" className="block text-xs font-medium text-[#F8FAFC] mb-1">
                    Challenges faced
                  </label>
                  <textarea
                    id="pf-challenges"
                    rows={2}
                    value={form.challenges_faced}
                    onChange={(e) => setForm((f) => ({ ...f, challenges_faced: e.target.value }))}
                    className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                  />
                </div>
                <div>
                  <label htmlFor="pf-learned" className="block text-xs font-medium text-[#F8FAFC] mb-1">
                    What you learned
                  </label>
                  <textarea
                    id="pf-learned"
                    rows={2}
                    value={form.what_learned}
                    onChange={(e) => setForm((f) => ({ ...f, what_learned: e.target.value }))}
                    className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pf-github" className="block text-xs font-medium text-[#F8FAFC] mb-1">
                    GitHub repository URL
                  </label>
                  <input
                    id="pf-github"
                    type="url"
                    value={form.github_url}
                    onChange={(e) => setForm((f) => ({ ...f, github_url: e.target.value }))}
                    placeholder="https://github.com/username/project"
                    className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                  />
                </div>
                <div>
                  <label htmlFor="pf-demo" className="block text-xs font-medium text-[#F8FAFC] mb-1">
                    Live demo URL (optional)
                  </label>
                  <input
                    id="pf-demo"
                    type="url"
                    value={form.live_demo_url}
                    onChange={(e) => setForm((f) => ({ ...f, live_demo_url: e.target.value }))}
                    placeholder="https://your-demo.example.com"
                    className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium border border-slate-700 text-[#94A3B8] hover:text-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish to Portfolio'}
                </button>
              </div>
            </form>
          </section>
        )}

        {loading ? (
          <div className="h-56 rounded-xl bg-[#151C30] border border-slate-800 animate-pulse" />
        ) : projects.length === 0 ? (
          <div className="rounded-xl bg-[#151C30] border border-slate-800 p-8 text-center max-w-2xl mx-auto space-y-3">
            <Award className="w-10 h-10 text-[#22D3EE] mx-auto" />
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
              Your Portfolio Showcase is Ready
            </h2>
            <p className="text-sm text-[#94A3B8]">
              Publish completed Build Workspace projects or add independent projects you&apos;ve built to demonstrate your capabilities.
            </p>
            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#22D3EE] text-[#0B1020]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Project</span>
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {projects.map((item) => (
              <article
                key={item.id}
                className="rounded-xl bg-[#151C30] border border-slate-800 p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono-tabular text-[#22D3EE] mb-1">
                        Completed {item.completion_date}
                      </p>
                      <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                        {item.title}
                      </h2>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        aria-label={`Edit ${item.title}`}
                        className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#0B1020]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id, item.title)}
                        aria-label={`Delete ${item.title}`}
                        className="p-1.5 rounded-lg text-[#94A3B8] hover:text-red-400 hover:bg-[#0B1020]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-[#94A3B8] leading-relaxed">{item.description}</p>

                  <div className="space-y-1.5 text-xs text-[#94A3B8]">
                    {item.technologies.length > 0 && (
                      <p>
                        <span className="text-[#F8FAFC] font-medium">Technologies: </span>
                        {item.technologies.join(' · ')}
                      </p>
                    )}
                    {item.skills_demonstrated.length > 0 && (
                      <p>
                        <span className="text-[#F8FAFC] font-medium">Skills proven: </span>
                        {item.skills_demonstrated.join(' · ')}
                      </p>
                    )}
                    {item.challenges_faced && (
                      <p>
                        <span className="text-[#F8FAFC] font-medium">Challenges: </span>
                        {item.challenges_faced}
                      </p>
                    )}
                    {item.what_learned && (
                      <p>
                        <span className="text-[#F8FAFC] font-medium">What I learned: </span>
                        {item.what_learned}
                      </p>
                    )}
                  </div>
                </div>

                {(item.github_url || item.live_demo_url) && (
                  <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-slate-800 text-xs">
                    {item.github_url && (
                      <a
                        href={item.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#22D3EE] hover:underline"
                      >
                        <span>GitHub Repository</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {item.live_demo_url && (
                      <a
                        href={item.live_demo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#3B82F6] hover:underline"
                      >
                        <span>Live Demo</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
