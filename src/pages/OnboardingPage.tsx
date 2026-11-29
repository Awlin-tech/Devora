import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Plus, X } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import type { Career } from '../types/devora';

const SUGGESTED_SKILLS = [
  'Python',
  'JavaScript',
  'TypeScript',
  'HTML',
  'CSS',
  'React',
  'Node.js',
  'SQL',
  'Git',
  'Basic Mathematics',
  'Statistics',
  'Java',
  'C++',
  'Linux',
  'Docker',
];

const SUGGESTED_INTERESTS = [
  'Web Development',
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Backend Systems',
  'Cybersecurity',
  'Cloud & DevOps',
  'Mobile Apps',
  'Problem Solving',
];

export default function OnboardingPage() {
  const { user, profile, setProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [careers, setCareers] = useState<Career[]>([]);
  const [fullName, setFullName] = useState(profile?.full_name || user?.name || '');
  const [educationLevel, setEducationLevel] = useState(profile?.education_level || 'Undergraduate');
  const [degree, setDegree] = useState(profile?.degree || 'B.Tech');
  const [branch, setBranch] = useState(profile?.branch || 'Computer Science & Engineering');
  const [academicYear, setAcademicYear] = useState(profile?.academic_year || '2nd Year');
  const [existingSkills, setExistingSkills] = useState<string[]>(profile?.existing_skills || []);
  const [customSkill, setCustomSkill] = useState('');
  const [interests, setInterests] = useState<string[]>(profile?.interests || []);
  const [experience, setExperience] = useState<'Beginner' | 'Intermediate' | 'Advanced'>(
    profile?.programming_experience || 'Beginner'
  );
  const [selectedCareerId, setSelectedCareerId] = useState<number | ''>(
    profile?.selected_career_id ?? ''
  );
  const [weeklyHours, setWeeklyHours] = useState<number>(profile?.weekly_hours || 10);
  const [targetTimelineWeeks, setTargetTimelineWeeks] = useState<number>(
    profile?.target_timeline_weeks || 12
  );
  const [careerGoal, setCareerGoal] = useState(profile?.career_goal || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/careers').then(({ data }) => {
      setCareers(data.careers || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || user?.name || '');
      setEducationLevel(profile.education_level || 'Undergraduate');
      setDegree(profile.degree || 'B.Tech');
      setBranch(profile.branch || 'Computer Science & Engineering');
      setAcademicYear(profile.academic_year || '2nd Year');
      setExistingSkills(profile.existing_skills || []);
      setInterests(profile.interests || []);
      setExperience(profile.programming_experience || 'Beginner');
      setSelectedCareerId(profile.selected_career_id ?? '');
      setWeeklyHours(profile.weekly_hours || 10);
      setTargetTimelineWeeks(profile.target_timeline_weeks || 12);
      setCareerGoal(profile.career_goal || '');
    }
  }, [profile, user]);

  function toggleItem(list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) {
    setList((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  }

  function handleAddCustomSkill() {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!existingSkills.includes(trimmed)) {
      setExistingSkills((prev) => [...prev, trimmed]);
    }
    setCustomSkill('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || !degree.trim() || !branch.trim() || !academicYear.trim()) {
      setError('Please complete your full name, degree, branch, and academic year.');
      return;
    }

    const chosenCareer = careers.find((c) => c.id === Number(selectedCareerId));
    const preferredRoles = chosenCareer ? [chosenCareer.title] : profile?.preferred_roles || [];

    setSaving(true);
    try {
      const { data } = await api.put('/student/profile', {
        full_name: fullName.trim(),
        education_level: educationLevel,
        degree: degree.trim(),
        branch: branch.trim(),
        academic_year: academicYear.trim(),
        existing_skills: existingSkills,
        interests,
        programming_experience: experience,
        preferred_roles: preferredRoles,
        selected_career_id: selectedCareerId ? Number(selectedCareerId) : null,
        weekly_hours: Number(weeklyHours) || 8,
        target_timeline_weeks: Number(targetTimelineWeeks) || 12,
        career_goal: careerGoal.trim() || (chosenCareer ? `Become an industry-ready ${chosenCareer.title}` : 'Discover my ideal tech career'),
      });
      setProfile(data.profile);
      showToast('Student profile saved to database.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save student profile.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="Student Onboarding & Profile"
      breadcrumb="Profile / Personalisation"
    >
      <div className="max-w-4xl">
        <p className="text-sm text-[#94A3B8] mb-6">
          Your academic background, existing skills, and weekly time budget drive every career analysis, roadmap, and project recommendation in Devora.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Academic Background */}
          <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
              01. Academic Background
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Full name
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                />
              </div>

              <div>
                <label htmlFor="educationLevel" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Education level
                </label>
                <select
                  id="educationLevel"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                >
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Postgraduate">Postgraduate</option>
                  <option value="Diploma">Diploma</option>
                  <option value="Self-Taught / Bootcamp">Self-Taught / Bootcamp</option>
                </select>
              </div>

              <div>
                <label htmlFor="degree" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Degree
                </label>
                <input
                  id="degree"
                  type="text"
                  required
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="e.g. B.Tech, B.E., B.Sc CS"
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                />
              </div>

              <div>
                <label htmlFor="branch" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Branch or department
                </label>
                <input
                  id="branch"
                  type="text"
                  required
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="e.g. Computer Science & Engineering"
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                />
              </div>

              <div>
                <label htmlFor="academicYear" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Current academic year
                </label>
                <select
                  id="academicYear"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="Final Year">Final Year</option>
                  <option value="Recent Graduate">Recent Graduate</option>
                </select>
              </div>

              <div>
                <label htmlFor="experience" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Programming experience
                </label>
                <select
                  id="experience"
                  value={experience}
                  onChange={(e) =>
                    setExperience(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
                  }
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>
          </section>

          {/* Skills & Interests */}
          <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
              02. Existing Skills & Interests
            </h2>

            <div>
              <p className="text-sm font-medium text-[#F8FAFC] mb-2">
                Select your existing technical skills
              </p>
              <div className="flex flex-wrap gap-2 mb-3">
                {SUGGESTED_SKILLS.map((skill) => {
                  const active = existingSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleItem(existingSkills, setExistingSkills, skill)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#22D3EE] text-[#0B1020] border-[#22D3EE]'
                          : 'bg-[#0B1020] text-[#94A3B8] border-slate-700 hover:border-slate-500 hover:text-[#F8FAFC]'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
                {existingSkills
                  .filter((s) => !SUGGESTED_SKILLS.includes(s))
                  .map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleItem(existingSkills, setExistingSkills, skill)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#22D3EE] text-[#0B1020] border border-[#22D3EE]"
                    >
                      <span>{skill}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
              </div>

              <div className="flex gap-2 max-w-md">
                <input
                  type="text"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomSkill();
                    }
                  }}
                  placeholder="Add another skill (e.g. FastAPI, Pandas)"
                  aria-label="Add custom skill"
                  className="flex-1 rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#22D3EE]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSkill}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B1020] border border-slate-700 hover:border-slate-500 text-xs font-medium text-[#F8FAFC]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-[#F8FAFC] mb-2">Areas of interest</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_INTERESTS.map((interest) => {
                  const active = interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleItem(interests, setInterests, interest)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#3B82F6] text-white border-[#3B82F6]'
                          : 'bg-[#0B1020] text-[#94A3B8] border-slate-700 hover:border-slate-500 hover:text-[#F8FAFC]'
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Career Goal & Schedule */}
          <section className="rounded-xl bg-[#151C30] border border-slate-800 p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
              03. Target Career & Study Schedule
            </h2>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <label htmlFor="targetCareer" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Target career role
                </label>
                <select
                  id="targetCareer"
                  value={selectedCareerId}
                  onChange={(e) =>
                    setSelectedCareerId(e.target.value ? Number(e.target.value) : '')
                  }
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                >
                  <option value="">Not sure yet (explore)</option>
                  {careers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="weeklyHours" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Weekly learning hours
                </label>
                <input
                  id="weeklyHours"
                  type="number"
                  min={1}
                  max={60}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm font-mono-tabular text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                />
              </div>

              <div>
                <label htmlFor="timelineWeeks" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Target timeline (weeks)
                </label>
                <input
                  id="timelineWeeks"
                  type="number"
                  min={4}
                  max={52}
                  value={targetTimelineWeeks}
                  onChange={(e) => setTargetTimelineWeeks(Number(e.target.value))}
                  className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm font-mono-tabular text-[#F8FAFC] focus:outline-none focus:border-[#22D3EE]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="careerGoal" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                Career goal statement
              </label>
              <textarea
                id="careerGoal"
                rows={2}
                value={careerGoal}
                onChange={(e) => setCareerGoal(e.target.value)}
                placeholder="e.g. Build practical machine learning projects and land an AI/ML internship before my final year."
                className="w-full rounded-xl bg-[#0B1020] border border-slate-700 px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#22D3EE]"
              />
            </div>
          </section>

          <div className="flex items-center justify-end gap-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[#22D3EE] text-[#0B1020] hover:bg-[#38BDF8] disabled:opacity-60 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving profile...' : 'Save Profile & Continue'}</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
