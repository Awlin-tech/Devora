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

export function mapCareerRow(row: Record<string, unknown>): Career {
  return {
    id: Number(row.id),
    title: String(row.title),
    slug: String(row.slug),
    short_description: String(row.short_description),
    overview: String(row.overview),
    difficulty_level: String(row.difficulty_level) as Career['difficulty_level'],
    required_skills: safeJsonParse<string[]>(row.required_skills_json, []),
    popular_technologies: safeJsonParse<string[]>(row.popular_technologies_json, []),
    responsibilities: safeJsonParse<string[]>(row.responsibilities_json, []),
    beginner_project_examples: safeJsonParse<string[]>(row.beginner_project_examples_json, []),
    average_timeline_weeks: Number(row.average_timeline_weeks || 12),
  };
}

export function mapProfileRow(row: Record<string, unknown>): StudentProfile {
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    full_name: String(row.full_name),
    education_level: String(row.education_level),
    degree: String(row.degree),
    branch: String(row.branch),
    academic_year: String(row.academic_year),
    existing_skills: safeJsonParse<string[]>(row.existing_skills_json, []),
    interests: safeJsonParse<string[]>(row.interests_json, []),
    programming_experience: String(row.programming_experience) as StudentProfile['programming_experience'],
    preferred_roles: safeJsonParse<string[]>(row.preferred_roles_json, []),
    weekly_hours: Number(row.weekly_hours || 8),
    target_timeline_weeks: Number(row.target_timeline_weeks || 12),
    career_goal: String(row.career_goal),
    selected_career_id: row.selected_career_id != null ? Number(row.selected_career_id) : null,
    onboarding_completed: Boolean(row.onboarding_completed),
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function mapQuestionRow(row: Record<string, unknown>, includeAnswer = false): AssessmentQuestion {
  const base: AssessmentQuestion = {
    id: Number(row.id),
    category: String(row.category),
    question_text: String(row.question_text),
    options: safeJsonParse<string[]>(row.options_json, []),
    difficulty: String(row.difficulty) as AssessmentQuestion['difficulty'],
  };
  if (includeAnswer) {
    base.correct_option_index = Number(row.correct_option_index);
  }
  return base;
}

export function mapAssessmentResultRow(row: Record<string, unknown>): AssessmentResult {
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    self_reported_skills: safeJsonParse<string[]>(row.self_reported_skills_json, []),
    experience_level: String(row.experience_level),
    quiz_score_percentage: Number(row.quiz_score_percentage),
    correct_count: Number(row.correct_count),
    total_questions: Number(row.total_questions),
    category_breakdown: safeJsonParse(row.category_breakdown_json, []),
    created_at: String(row.created_at),
  };
}

export function mapRoadmapTaskRow(row: Record<string, unknown>): RoadmapTask {
  return {
    id: Number(row.id),
    roadmap_id: Number(row.roadmap_id),
    phase_number: Number(row.phase_number),
    phase_title: String(row.phase_title),
    estimated_duration: String(row.estimated_duration),
    skills_to_learn: safeJsonParse<string[]>(row.skills_to_learn_json, []),
    topics: safeJsonParse<string[]>(row.topics_json, []),
    task_title: String(row.task_title),
    milestone: String(row.milestone),
    recommended_resource: String(row.recommended_resource),
    practical_activity: String(row.practical_activity),
    is_completed: Boolean(row.is_completed),
    completed_at: row.completed_at ? String(row.completed_at) : null,
  };
}

export function mapProjectCatalogRow(row: Record<string, unknown>): ProjectCatalogItem {
  return {
    id: Number(row.id),
    title: String(row.title),
    category: String(row.category),
    difficulty: String(row.difficulty) as ProjectCatalogItem['difficulty'],
    estimated_duration: String(row.estimated_duration),
    description: String(row.description),
    required_skills: safeJsonParse<string[]>(row.required_skills_json, []),
    technologies: safeJsonParse<string[]>(row.technologies_json, []),
    learning_outcomes: safeJsonParse<string[]>(row.learning_outcomes_json, []),
    main_features: safeJsonParse<string[]>(row.main_features_json, []),
    task_checklist: safeJsonParse<string[]>(row.task_checklist_json, []),
    target_careers: safeJsonParse<string[]>(row.target_careers_json, []),
  };
}

export function mapProjectTaskRow(row: Record<string, unknown>): ProjectTaskItem {
  return {
    id: Number(row.id),
    student_project_id: Number(row.student_project_id),
    step_order: Number(row.step_order),
    task_title: String(row.task_title),
    is_completed: Boolean(row.is_completed),
    completed_at: row.completed_at ? String(row.completed_at) : null,
  };
}

export function mapStudentProjectRow(row: Record<string, unknown>, tasks: ProjectTaskItem[]): StudentProject {
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    project_id: Number(row.project_id),
    title: String(row.title),
    category: String(row.category),
    difficulty: String(row.difficulty),
    estimated_duration: String(row.estimated_duration),
    description: String(row.description),
    technologies: safeJsonParse<string[]>(row.technologies_json, []),
    required_skills: safeJsonParse<string[]>(row.required_skills_json, []),
    status: String(row.status) as 'active' | 'completed',
    completion_percentage: Number(row.completion_percentage),
    started_at: String(row.started_at),
    completed_at: row.completed_at ? String(row.completed_at) : null,
    tasks,
  };
}

export function mapPortfolioRow(row: Record<string, unknown>): PortfolioProject {
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    student_project_id: row.student_project_id != null ? Number(row.student_project_id) : null,
    title: String(row.title),
    description: String(row.description),
    technologies: safeJsonParse<string[]>(row.technologies_json, []),
    skills_demonstrated: safeJsonParse<string[]>(row.skills_demonstrated_json, []),
    challenges_faced: String(row.challenges_faced),
    what_learned: String(row.what_learned),
    github_url: String(row.github_url || ''),
    live_demo_url: String(row.live_demo_url || ''),
    completion_date: String(row.completion_date),
    created_at: String(row.created_at),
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
