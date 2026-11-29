import type {
  AssessmentQuestion,
  AssessmentResult,
  Career,
  CareerAnalysisData,
  CategoryScore,
  MissingSkillItem,
  ProjectCatalogItem,
  StudentProfile,
} from '../types/devora';

export function calculateCompletionPercentage(completed: number, total: number): number {
  if (!Number.isFinite(completed) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const clamped = Math.max(0, Math.min(completed, total));
  return Math.round((clamped / total) * 100);
}

export function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

export function scoreAssessment(
  questions: Array<AssessmentQuestion & { correct_option_index: number }>,
  submittedAnswers: Record<number, number>
): {
  quizScorePercentage: number;
  correctCount: number;
  totalQuestions: number;
  categoryBreakdown: CategoryScore[];
} {
  if (questions.length === 0) {
    return {
      quizScorePercentage: 0,
      correctCount: 0,
      totalQuestions: 0,
      categoryBreakdown: [],
    };
  }

  let correctCount = 0;
  const byCategory = new Map<string, { correct: number; total: number }>();

  for (const q of questions) {
    const existing = byCategory.get(q.category) ?? { correct: 0, total: 0 };
    existing.total += 1;

    const chosen = submittedAnswers[q.id];
    if (typeof chosen === 'number' && chosen === q.correct_option_index) {
      correctCount += 1;
      existing.correct += 1;
    }
    byCategory.set(q.category, existing);
  }

  const categoryBreakdown: CategoryScore[] = Array.from(byCategory.entries()).map(
    ([category, stats]) => ({
      category,
      correct: stats.correct,
      total: stats.total,
      percentage: calculateCompletionPercentage(stats.correct, stats.total),
    })
  );

  return {
    quizScorePercentage: calculateCompletionPercentage(correctCount, questions.length),
    correctCount,
    totalQuestions: questions.length,
    categoryBreakdown,
  };
}

export function validateAnalysisPayload(raw: unknown): raw is Omit<CareerAnalysisData, 'source' | 'source_note'> {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.career_title !== 'string' || !obj.career_title.trim()) return false;
  if (typeof obj.suitability_insights !== 'string' || !obj.suitability_insights.trim()) return false;
  if (!Array.isArray(obj.existing_strengths)) return false;
  if (!Array.isArray(obj.missing_skills)) return false;
  if (!Array.isArray(obj.recommended_learning_order)) return false;
  if (!Array.isArray(obj.personalised_next_steps)) return false;
  if (!Array.isArray(obj.suggested_projects)) return false;

  for (const item of obj.missing_skills) {
    if (!item || typeof item !== 'object') return false;
    const m = item as Record<string, unknown>;
    if (typeof m.skill !== 'string' || typeof m.reason !== 'string' || typeof m.next_action !== 'string') {
      return false;
    }
    if (m.priority !== 'High' && m.priority !== 'Medium' && m.priority !== 'Low') {
      return false;
    }
  }
  return true;
}

export interface GeneratedRoadmapPhase {
  phase_number: number;
  phase_title: string;
  estimated_duration: string;
  skills_to_learn: string[];
  topics: string[];
  tasks: Array<{
    task_title: string;
    milestone: string;
    recommended_resource: string;
    practical_activity: string;
  }>;
}

export interface GeneratedRoadmapPayload {
  title: string;
  total_weeks: number;
  phases: GeneratedRoadmapPhase[];
}

export function validateRoadmapPayload(raw: unknown): raw is GeneratedRoadmapPayload {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.title !== 'string' || !obj.title.trim()) return false;
  if (typeof obj.total_weeks !== 'number' || obj.total_weeks <= 0) return false;
  if (!Array.isArray(obj.phases) || obj.phases.length === 0) return false;

  for (const phase of obj.phases) {
    if (!phase || typeof phase !== 'object') return false;
    const p = phase as Record<string, unknown>;
    if (typeof p.phase_number !== 'number' || typeof p.phase_title !== 'string') return false;
    if (typeof p.estimated_duration !== 'string') return false;
    if (!Array.isArray(p.skills_to_learn) || !Array.isArray(p.topics) || !Array.isArray(p.tasks) || p.tasks.length === 0) {
      return false;
    }
    for (const task of p.tasks) {
      if (!task || typeof task !== 'object') return false;
      const t = task as Record<string, unknown>;
      if (
        typeof t.task_title !== 'string' ||
        typeof t.milestone !== 'string' ||
        typeof t.recommended_resource !== 'string' ||
        typeof t.practical_activity !== 'string'
      ) {
        return false;
      }
    }
  }
  return true;
}

export function buildRuleBasedAnalysis(
  profile: StudentProfile,
  career: Career,
  latestAssessment: AssessmentResult | null,
  catalogProjects: ProjectCatalogItem[]
): CareerAnalysisData {
  const existingSet = new Set(profile.existing_skills.map(normalizeSkill));
  const strengths: string[] = [];
  const missing: MissingSkillItem[] = [];

  for (const reqSkill of career.required_skills) {
    const norm = normalizeSkill(reqSkill);
    const matched = Array.from(existingSet).some(
      (s) => s === norm || s.includes(norm) || norm.includes(s)
    );
    if (matched) {
      strengths.push(reqSkill);
    } else {
      const idx = missing.length;
      const priority: 'High' | 'Medium' | 'Low' = idx < 3 ? 'High' : idx < 6 ? 'Medium' : 'Low';
      missing.push({
        skill: reqSkill,
        priority,
        reason: `${reqSkill} is a core capability expected in ${career.title} workflows and production codebases.`,
        next_action: `Study ${reqSkill} fundamentals and apply it inside a focused mini-project.`,
      });
    }
  }

  // Include extra student skills not strictly in career.required_skills
  for (const s of profile.existing_skills) {
    if (!strengths.some((st) => normalizeSkill(st) === normalizeSkill(s))) {
      strengths.push(s);
    }
  }

  const quizNote = latestAssessment
    ? `Your latest technical quiz score is ${latestAssessment.quiz_score_percentage}% (${latestAssessment.correct_count}/${latestAssessment.total_questions}).`
    : 'Complete the skill assessment quiz to combine verified quiz scores with your self-reported skills.';

  const hours = profile.weekly_hours || 8;
  const timeline = profile.target_timeline_weeks || career.average_timeline_weeks;

  const rankedProjects = rankRecommendedProjects(
    catalogProjects,
    career,
    profile.existing_skills,
    missing.map((m) => m.skill),
    profile.programming_experience
  ).slice(0, 3);

  return {
    career_title: career.title,
    suitability_insights: `Guidance based on your ${profile.degree || 'degree'} (${profile.academic_year || 'student'}) profile and ${hours} hrs/week availability over a ${timeline}-week target horizon: ${career.title} aligns with your interests in ${profile.interests.join(', ') || 'technology'}. ${quizNote} Focus on closing the ${missing.length} identified gaps through hands-on project builds rather than passive tutorials.`,
    existing_strengths: strengths.length > 0 ? strengths : ['Foundational curiosity and willingness to learn'],
    missing_skills: missing,
    recommended_learning_order: missing.map((m) => m.skill),
    personalised_next_steps: [
      missing[0]
        ? `Prioritize ${missing[0].skill} this week (${Math.min(hours, 6)} hrs) with structured practice.`
        : `Deepen system architecture and testing in ${career.title}.`,
      `Generate your ${timeline}-week personalised roadmap and check off Phase 1 milestones.`,
      rankedProjects[0]
        ? `Click "Build This" on "${rankedProjects[0].title}" to turn theory into a portfolio project.`
        : 'Select a beginner-friendly project in Project Discovery and start building.',
    ],
    suggested_projects: rankedProjects.map((p) => ({
      title: p.title,
      reason: p.recommendation_reason || `Builds practical fluency for ${career.title}.`,
      target_skills: p.required_skills.slice(0, 4),
    })),
    source: 'rule_based_fallback',
    source_note:
      'Generated by Devora deterministic rule-based career engine because no live LLM response was used.',
  };
}

export function buildRuleBasedRoadmap(
  profile: StudentProfile,
  career: Career,
  analysis: CareerAnalysisData | null
): GeneratedRoadmapPayload & { source: 'rule_based_fallback'; source_note: string } {
  const missingNames = analysis?.missing_skills.map((m) => m.skill) ?? career.required_skills;
  const existingSet = new Set(profile.existing_skills.map(normalizeSkill));
  const targetWeeks = Math.max(4, profile.target_timeline_weeks || career.average_timeline_weeks || 12);
  const weeklyHours = Math.max(2, profile.weekly_hours || 8);

  const phaseWeeks = Math.max(1, Math.round(targetWeeks / 4));
  const toLearn = missingNames.length > 0 ? missingNames : career.required_skills;

  const chunkSize = Math.max(1, Math.ceil(toLearn.length / 3));
  const group1 = toLearn.slice(0, chunkSize);
  const group2 = toLearn.slice(chunkSize, chunkSize * 2);
  const group3 = toLearn.slice(chunkSize * 2);

  const foundationLabel = existingSet.size > 0
    ? `Bridge from ${profile.existing_skills.slice(0, 2).join(' & ')} to Core ${career.title} Foundations`
    : `Core ${career.title} Foundations`;

  const phases: GeneratedRoadmapPhase[] = [
    {
      phase_number: 1,
      phase_title: foundationLabel,
      estimated_duration: `Weeks 1-${phaseWeeks} (${weeklyHours} hrs/wk)`,
      skills_to_learn: group1.length > 0 ? group1 : career.required_skills.slice(0, 2),
      topics: [
        `${(group1[0] || career.required_skills[0])} core syntax & mental models`,
        'Environment setup, Git version control & debugging workflow',
      ],
      tasks: [
        {
          task_title: `Master fundamentals of ${group1[0] || career.required_skills[0]}`,
          milestone: `Complete 3 small coding exercises in ${group1[0] || career.required_skills[0]}`,
          recommended_resource: 'Official documentation + interactive sandbox exercises',
          practical_activity: `Build a small CLI or single-page utility using ${group1[0] || career.required_skills[0]}`,
        },
        {
          task_title: `Set up Git workflow & practice ${group1[1] || career.popular_technologies[0]}`,
          milestone: 'Push structured commits with clear README documentation',
          recommended_resource: 'Pro Git Book (Chapters 1-3) + official quickstart',
          practical_activity: 'Initialize a clean repository with linting and modular folder structure',
        },
      ],
    },
    {
      phase_number: 2,
      phase_title: `Intermediate ${career.title} Stack`,
      estimated_duration: `Weeks ${phaseWeeks + 1}-${phaseWeeks * 2} (${weeklyHours} hrs/wk)`,
      skills_to_learn: group2.length > 0 ? group2 : career.popular_technologies.slice(0, 2),
      topics: [
        `${group2[0] || career.popular_technologies[1] || 'Core Framework'} patterns & architecture`,
        'Data persistence, APIs & error handling',
      ],
      tasks: [
        {
          task_title: `Implement core modules with ${group2[0] || career.popular_technologies[1] || 'primary stack'}`,
          milestone: 'Connect frontend/client logic with structured data models',
          recommended_resource: 'Official framework tutorial & MDN / standard reference docs',
          practical_activity: 'Create a working CRUD module with validation and error states',
        },
        {
          task_title: `Apply ${group2[1] || career.required_skills[2] || 'testing & integration'}`,
          milestone: 'Write automated verification checks for key logic paths',
          recommended_resource: 'Testing & debugging reference guides',
          practical_activity: 'Add unit tests and verify edge-case inputs',
        },
      ],
    },
    {
      phase_number: 3,
      phase_title: 'Applied Engineering & Production Patterns',
      estimated_duration: `Weeks ${phaseWeeks * 2 + 1}-${phaseWeeks * 3} (${weeklyHours} hrs/wk)`,
      skills_to_learn: group3.length > 0 ? group3 : career.required_skills.slice(-2),
      topics: [
        'Performance, security fundamentals & deployment readiness',
        'System design trade-offs & code quality',
      ],
      tasks: [
        {
          task_title: `Practice ${group3[0] || 'security, auth & deployment'}`,
          milestone: 'Harden inputs, manage environment variables safely',
          recommended_resource: 'OWASP Cheat Sheet Series & cloud deployment guides',
          practical_activity: 'Configure environment-driven settings and test error recovery',
        },
        {
          task_title: 'Complete a guided project milestone in Devora Build Workspace',
          milestone: 'Reach at least 50% completion on your active project build',
          recommended_resource: 'Devora Project Discovery & Build This checklist',
          practical_activity: 'Implement core features and track tasks inside Build This',
        },
      ],
    },
    {
      phase_number: 4,
      phase_title: 'Capstone Project & Portfolio Showcase',
      estimated_duration: `Weeks ${phaseWeeks * 3 + 1}-${targetWeeks} (${weeklyHours} hrs/wk)`,
      skills_to_learn: [career.title, 'Documentation', 'System Demo'],
      topics: [
        'End-to-end project integration & testing',
        'Portfolio storytelling, architecture diagramming & GitHub polish',
      ],
      tasks: [
        {
          task_title: `Finish and test an end-to-end ${career.title} project`,
          milestone: '100% project checklist completed with clean repository',
          recommended_resource: 'Devora Build Workspace task checklist',
          practical_activity: 'Verify end-to-end user flows and write setup instructions',
        },
        {
          task_title: 'Publish completed project to Devora Portfolio Showcase',
          milestone: 'Live portfolio entry with GitHub link, challenges, and lessons learned',
          recommended_resource: 'Devora Portfolio Showcase builder',
          practical_activity: 'Document architectural challenges faced and skills proven',
        },
      ],
    },
  ];

  return {
    title: `${career.title} Personalised Roadmap (${targetWeeks} Weeks)`,
    total_weeks: targetWeeks,
    phases,
    source: 'rule_based_fallback',
    source_note:
      'Generated by Devora deterministic roadmap engine tailored to your skill gaps and weekly hours.',
  };
}

export function rankRecommendedProjects(
  projects: ProjectCatalogItem[],
  career: Career | null,
  existingSkills: string[],
  missingSkills: string[],
  experienceLevel: string
): ProjectCatalogItem[] {
  const existingSet = new Set(existingSkills.map(normalizeSkill));
  const missingSet = new Set(missingSkills.map(normalizeSkill));

  return projects
    .map((project) => {
      let score = 0;
      const matchedMissing: string[] = [];
      const matchedExisting: string[] = [];

      if (career && project.target_careers.some((c) => normalizeSkill(c) === normalizeSkill(career.title))) {
        score += 40;
      }

      for (const skill of project.required_skills) {
        const norm = normalizeSkill(skill);
        if (Array.from(missingSet).some((m) => m.includes(norm) || norm.includes(m))) {
          score += 20;
          matchedMissing.push(skill);
        } else if (Array.from(existingSet).some((e) => e.includes(norm) || norm.includes(e))) {
          score += 8;
          matchedExisting.push(skill);
        }
      }

      if (project.difficulty === experienceLevel) {
        score += 12;
      } else if (experienceLevel === 'Beginner' && project.difficulty === 'Beginner') {
        score += 15;
      }

      const reasonParts: string[] = [];
      if (career && project.target_careers.some((c) => normalizeSkill(c) === normalizeSkill(career.title))) {
        reasonParts.push(`Directly aligned with ${career.title}`);
      }
      if (matchedMissing.length > 0) {
        reasonParts.push(`bridges missing skills (${matchedMissing.slice(0, 3).join(', ')})`);
      }
      if (matchedExisting.length > 0) {
        reasonParts.push(`builds on your ${matchedExisting.slice(0, 2).join(' & ')} foundation`);
      }

      const recommendation_reason =
        reasonParts.length > 0
          ? reasonParts.join(' and ') + '.'
          : `Strong ${project.difficulty.toLowerCase()} hands-on project in ${project.category}.`;

      return {
        ...project,
        recommendation_score: score,
        recommendation_reason,
      };
    })
    .sort((a, b) => (b.recommendation_score ?? 0) - (a.recommendation_score ?? 0));
}
