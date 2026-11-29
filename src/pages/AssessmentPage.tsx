import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, RotateCcw } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import type { AssessmentQuestion, AssessmentResult } from '../types/devora';

const SELF_SKILL_OPTIONS = [
  'Python',
  'JavaScript',
  'HTML & CSS',
  'React',
  'Node.js',
  'SQL & Databases',
  'Data Structures',
  'Mathematics & Probability',
  'Machine Learning',
  'Cybersecurity Basics',
  'Git',
];

export default function AssessmentPage() {
  const { profile, refreshAuth } = useAuth();
  const { showToast } = useToast();

  const [title, setTitle] = useState('Devora Core Technical Readiness Check');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [history, setHistory] = useState<AssessmentResult[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>(profile?.existing_skills || []);
  const [experienceLevel, setExperienceLevel] = useState<string>(
    profile?.programming_experience || 'Beginner'
  );
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [latestResult, setLatestResult] = useState<AssessmentResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/assessments')
      .then(({ data }) => {
        if (data.assessment) {
          setTitle(data.assessment.title);
          setDescription(data.assessment.description);
        }
        setQuestions(data.questions || []);
        setHistory(data.history || []);
        if (data.history?.length > 0) {
          setLatestResult(data.history[0]);
        }
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load skill assessment.')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (profile?.existing_skills?.length && selectedSkills.length === 0) {
      setSelectedSkills(profile.existing_skills);
    }
    if (profile?.programming_experience) {
      setExperienceLevel(profile.programming_experience);
    }
  }, [profile]);

  function toggleSkill(skill: string) {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  }

  function selectAnswer(questionId: number, optionIdx: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (Object.keys(answers).length < questions.length) {
      setError(`Please answer all ${questions.length} questions before submitting.`);
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/assessments/submit', {
        self_reported_skills: selectedSkills,
        experience_level: experienceLevel,
        answers,
      });
      setLatestResult(data.result);
      setHistory((prev) => [data.result, ...prev]);
      await refreshAuth();
      showToast('Assessment submitted and saved to your profile.', 'success');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to submit assessment.'));
    } finally {
      setSubmitting(false);
    }
  }

  function handleRetake() {
    setAnswers({});
    setLatestResult(null);
    setError('');
  }

  const answeredCount = Object.keys(answers).length;

  return (
    <AppShell
      title="Skill Assessment"
      breadcrumb="Benchmarking / Self-Reported Skills & Technical Quiz"
      action={
        latestResult && (
          <button
            type="button"
            onClick={handleRetake}
            className="btn-secondary text-xs px-3.5 py-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retake Quiz</span>
          </button>
        )
      }
    >
      {loading ? (
        <div className="h-64 rounded-xl surface-card animate-pulse" />
      ) : (
        <div className="space-y-8 max-w-4xl">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-200"
            >
              {error}
            </div>
          )}

          {/* Latest Quiz Result View */}
          {latestResult && (
            <section className="rounded-xl bg-white dark:bg-[#111827] border border-indigo-300 dark:border-indigo-500/40 shadow-sm dark:shadow-none p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
                    Verified Quiz Result vs Self-Reported Profile
                  </p>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                    Quiz Score: <span className="font-mono-tabular">{latestResult.quiz_score_percentage}%</span>{' '}
                    <span className="text-sm font-normal text-slate-600 dark:text-slate-400">
                      ({latestResult.correct_count}/{latestResult.total_questions} correct)
                    </span>
                  </h2>
                </div>
                <Link
                  to="/analysis"
                  className="btn-primary text-xs px-4 py-2.5"
                >
                  <span>Run AI Career Analysis</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    Quiz Performance by Domain
                  </h3>
                  <div className="space-y-2.5">
                    {latestResult.category_breakdown.map((cat) => (
                      <div key={cat.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-400 truncate pr-2">{cat.category}</span>
                          <span className="font-mono-tabular text-slate-900 dark:text-slate-100">
                            {cat.correct}/{cat.total} ({cat.percentage}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-teal-600 dark:bg-teal-400 rounded-full"
                            style={{ width: `${cat.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      Self-Reported Skills (Separate from Quiz Score)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {latestResult.self_reported_skills.length > 0
                        ? latestResult.self_reported_skills.join(' · ')
                        : 'None selected'}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      Declared Experience Level
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{latestResult.experience_level}</p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Assessment Quiz Form */}
          {!latestResult && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <section className="rounded-xl surface-card p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">{title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">{description}</p>

                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 mb-2">
                      1. Select skills you already know (self-reported)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {SELF_SKILL_OPTIONS.map((skill) => {
                        const active = selectedSkills.includes(skill);
                        return (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => toggleSkill(skill)}
                            className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500 font-medium'
                                : 'bg-slate-50 dark:bg-[#090D16] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-slate-100'
                            }`}
                          >
                            {skill}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="assess-exp"
                      className="block text-xs font-medium text-slate-900 dark:text-slate-100 mb-2"
                    >
                      2. Current programming experience level
                    </label>
                    <select
                      id="assess-exp"
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value)}
                      className="input-field"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>
              </section>

              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 px-1">
                <span>Multiple-Choice Technical Questions (7 Domains)</span>
                <span className="font-mono-tabular text-slate-900 dark:text-slate-100 font-medium">
                  {answeredCount} / {questions.length} answered
                </span>
              </div>

              <div className="space-y-4">
                {questions.map((q, index) => (
                  <fieldset
                    key={q.id}
                    className="rounded-xl surface-card p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Question <span className="font-mono-tabular">{index + 1}</span> · {q.category}
                      </span>
                      <span>{q.difficulty}</span>
                    </div>
                    <legend className="text-sm font-medium text-slate-900 dark:text-slate-50 leading-relaxed">
                      {q.question_text}
                    </legend>
                    <div className="space-y-2 pt-1">
                      {q.options.map((opt, optIdx) => {
                        const checked = answers[q.id] === optIdx;
                        return (
                          <label
                            key={optIdx}
                            className={`flex items-start gap-3 rounded-lg border px-3.5 py-2.5 text-sm cursor-pointer transition-colors ${
                              checked
                                ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-500 text-slate-900 dark:text-slate-50'
                                : 'bg-slate-50 dark:bg-[#090D16] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`question-${q.id}`}
                              checked={checked}
                              onChange={() => selectAnswer(q.id, optIdx)}
                              className="mt-1 accent-indigo-600 dark:accent-indigo-400"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary px-6 py-3"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{submitting ? 'Grading & Saving...' : 'Submit Assessment'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Previous Attempts */}
          {history.length > 0 && (
            <section className="rounded-xl surface-card p-6">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50 mb-4">
                Assessment History
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-4 font-medium">Date</th>
                      <th className="py-2 pr-4 font-medium">Declared Level</th>
                      <th className="py-2 pr-4 font-medium text-right">Quiz Score</th>
                      <th className="py-2 font-medium text-right">Correct</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                    {history.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-400 font-mono-tabular">
                          {item.created_at.slice(0, 10)}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-900 dark:text-slate-100">{item.experience_level}</td>
                        <td className="py-2.5 pr-4 text-right font-mono-tabular text-indigo-600 dark:text-indigo-400 font-medium">
                          {item.quiz_score_percentage}%
                        </td>
                        <td className="py-2.5 text-right font-mono-tabular text-slate-900 dark:text-slate-100">
                          {item.correct_count}/{item.total_questions}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </AppShell>
  );
}
