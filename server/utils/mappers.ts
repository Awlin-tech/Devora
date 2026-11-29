import type {
  AssessmentQuestion,
  AssessmentResult,
  Career,
  PortfolioProject,
  ProjectCatalogItem,
  ProjectTaskItem,
  RoadmapTask,
  StudentProfile,
  StudentProject,
} from '../../src/types/devora.ts';

export function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function mapCareerRow(row: {
  id: number;
  title: string;
  slug: string;
  shortDescription: string;
  overview: string;
  difficultyLevel: string;
  requiredSkillsJson: string;
  popularTechnologiesJson: string;
  responsibilitiesJson: string;
  beginnerProjectExamplesJson: string;
  averageTimelineWeeks: number;
}): Career {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    short_description: row.shortDescription,
    overview: row.overview,
    difficulty_level: row.difficultyLevel as Career['difficulty_level'],
    required_skills: safeJsonParse<string[]>(row.requiredSkillsJson, []),
    popular_technologies: safeJsonParse<string[]>(row.popularTechnologiesJson, []),
    responsibilities: safeJsonParse<string[]>(row.responsibilitiesJson, []),
    beginner_project_examples: safeJsonParse<string[]>(row.beginnerProjectExamplesJson, []),
    average_timeline_weeks: row.averageTimelineWeeks || 12,
  };
}

export function mapProfileRow(row: {
  id: number;
  userId: number;
  fullName: string;
  educationLevel: string;
  degree: string;
  branch: string;
  academicYear: string;
  existingSkillsJson: string;
  interestsJson: string;
  programmingExperience: string;
  preferredRolesJson: string;
  weeklyHours: number;
  targetTimelineWeeks: number;
  careerGoal: string;
  selectedCareerId: number | null;
  onboardingCompleted: boolean;
  updatedAt: Date | string | null;
}): StudentProfile {
  return {
    id: row.id,
    user_id: row.userId,
    full_name: row.fullName,
    education_level: row.educationLevel,
    degree: row.degree,
    branch: row.branch,
    academic_year: row.academicYear,
    existing_skills: safeJsonParse<string[]>(row.existingSkillsJson, []),
    interests: safeJsonParse<string[]>(row.interestsJson, []),
    programming_experience: row.programmingExperience as StudentProfile['programming_experience'],
    preferred_roles: safeJsonParse<string[]>(row.preferredRolesJson, []),
    weekly_hours: row.weeklyHours || 8,
    target_timeline_weeks: row.targetTimelineWeeks || 12,
    career_goal: row.careerGoal,
    selected_career_id: row.selectedCareerId ?? null,
    onboarding_completed: Boolean(row.onboardingCompleted),
    updated_at: row.updatedAt ? new Date(row.updatedAt).toISOString() : undefined,
  };
}

export function mapQuestionRow(
  row: {
    id: number;
    category: string;
    questionText: string;
    optionsJson: string;
    correctOptionIndex: number;
    difficulty: string;
  },
  includeAnswer = false
): AssessmentQuestion {
  const base: AssessmentQuestion = {
    id: row.id,
    category: row.category,
    question_text: row.questionText,
    options: safeJsonParse<string[]>(row.optionsJson, []),
    difficulty: row.difficulty as AssessmentQuestion['difficulty'],
  };
  if (includeAnswer) {
    base.correct_option_index = row.correctOptionIndex;
  }
  return base;
}

export function mapAssessmentResultRow(row: {
  id: number;
  userId: number;
  selfReportedSkillsJson: string;
  experienceLevel: string;
  quizScorePercentage: number;
  correctCount: number;
  totalQuestions: number;
  categoryBreakdownJson: string;
  createdAt: Date | string;
}): AssessmentResult {
  return {
    id: row.id,
    user_id: row.userId,
    self_reported_skills: safeJsonParse<string[]>(row.selfReportedSkillsJson, []),
    experience_level: row.experienceLevel,
    quiz_score_percentage: row.quizScorePercentage,
    correct_count: row.correctCount,
    total_questions: row.totalQuestions,
    category_breakdown: safeJsonParse(row.categoryBreakdownJson, []),
    created_at: new Date(row.createdAt).toISOString(),
  };
}

export function mapRoadmapTaskRow(row: {
  id: number;
  roadmapId: number;
  phaseNumber: number;
  phaseTitle: string;
  estimatedDuration: string;
  skillsToLearnJson: string;
  topicsJson: string;
  taskTitle: string;
  milestone: string;
  recommendedResource: string;
  practicalActivity: string;
  isCompleted: boolean;
  completedAt: Date | string | null;
}): RoadmapTask {
  return {
    id: row.id,
    roadmap_id: row.roadmapId,
    phase_number: row.phaseNumber,
    phase_title: row.phaseTitle,
    estimated_duration: row.estimatedDuration,
    skills_to_learn: safeJsonParse<string[]>(row.skillsToLearnJson, []),
    topics: safeJsonParse<string[]>(row.topicsJson, []),
    task_title: row.taskTitle,
    milestone: row.milestone,
    recommended_resource: row.recommendedResource,
    practical_activity: row.practicalActivity,
    is_completed: Boolean(row.isCompleted),
    completed_at: row.completedAt ? new Date(row.completedAt).toISOString() : null,
  };
}

export function mapProjectCatalogRow(row: {
  id: number;
  title: string;
  category: string;
  difficulty: string;
  estimatedDuration: string;
  description: string;
  requiredSkillsJson: string;
  technologiesJson: string;
  learningOutcomesJson: string;
  mainFeaturesJson: string;
  taskChecklistJson: string;
  targetCareersJson: string;
}): ProjectCatalogItem {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    difficulty: row.difficulty as ProjectCatalogItem['difficulty'],
    estimated_duration: row.estimatedDuration,
    description: row.description,
    required_skills: safeJsonParse<string[]>(row.requiredSkillsJson, []),
    technologies: safeJsonParse<string[]>(row.technologiesJson, []),
    learning_outcomes: safeJsonParse<string[]>(row.learningOutcomesJson, []),
    main_features: safeJsonParse<string[]>(row.mainFeaturesJson, []),
    task_checklist: safeJsonParse<string[]>(row.taskChecklistJson, []),
    target_careers: safeJsonParse<string[]>(row.targetCareersJson, []),
  };
}

export function mapProjectTaskRow(row: {
  id: number;
  studentProjectId: number;
  stepOrder: number;
  taskTitle: string;
  isCompleted: boolean;
  completedAt: Date | string | null;
}): ProjectTaskItem {
  return {
    id: row.id,
    student_project_id: row.studentProjectId,
    step_order: row.stepOrder,
    task_title: row.taskTitle,
    is_completed: Boolean(row.isCompleted),
    completed_at: row.completedAt ? new Date(row.completedAt).toISOString() : null,
  };
}

export function mapStudentProjectRow(
  sp: {
    id: number;
    userId: number;
    projectId: number;
    status: string;
    completionPercentage: number;
    startedAt: Date | string;
    completedAt: Date | string | null;
  },
  project: {
    title: string;
    category: string;
    difficulty: string;
    estimatedDuration: string;
    description: string;
    technologiesJson: string;
    requiredSkillsJson: string;
  },
  tasks: ProjectTaskItem[]
): StudentProject {
  return {
    id: sp.id,
    user_id: sp.userId,
    project_id: sp.projectId,
    title: project.title,
    category: project.category,
    difficulty: project.difficulty,
    estimated_duration: project.estimatedDuration,
    description: project.description,
    technologies: safeJsonParse<string[]>(project.technologiesJson, []),
    required_skills: safeJsonParse<string[]>(project.requiredSkillsJson, []),
    status: sp.status as 'active' | 'completed',
    completion_percentage: sp.completionPercentage,
    started_at: new Date(sp.startedAt).toISOString(),
    completed_at: sp.completedAt ? new Date(sp.completedAt).toISOString() : null,
    tasks,
  };
}

export function mapPortfolioRow(row: {
  id: number;
  userId: number;
  studentProjectId: number | null;
  title: string;
  description: string;
  technologiesJson: string;
  skillsDemonstratedJson: string;
  challengesFaced: string;
  whatLearned: string;
  githubUrl: string;
  liveDemoUrl: string;
  completionDate: string;
  createdAt: Date | string;
}): PortfolioProject {
  return {
    id: row.id,
    user_id: row.userId,
    student_project_id: row.studentProjectId ?? null,
    title: row.title,
    description: row.description,
    technologies: safeJsonParse<string[]>(row.technologiesJson, []),
    skills_demonstrated: safeJsonParse<string[]>(row.skillsDemonstratedJson, []),
    challenges_faced: row.challengesFaced,
    what_learned: row.whatLearned,
    github_url: row.githubUrl || '',
    live_demo_url: row.liveDemoUrl || '',
    completion_date: row.completionDate,
    created_at: new Date(row.createdAt).toISOString(),
  };
}

export function validateHttpUrl(url: string): boolean {
  if (!url || !url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
