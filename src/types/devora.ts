export type { GroundingSource, MarketSearchResult } from '../utils/grounding';

export interface User {
  id: number;
  uid?: string;
  name: string;
  email: string;
  created_at: string;
}

export interface StudentProfile {
  id?: number;
  user_id: number;
  full_name: string;
  education_level: string;
  degree: string;
  branch: string;
  academic_year: string;
  existing_skills: string[];
  interests: string[];
  programming_experience: 'Beginner' | 'Intermediate' | 'Advanced';
  preferred_roles: string[];
  weekly_hours: number;
  target_timeline_weeks: number;
  career_goal: string;
  selected_career_id: number | null;
  onboarding_completed: boolean;
  updated_at?: string;
}

export interface Career {
  id: number;
  title: string;
  slug: string;
  short_description: string;
  overview: string;
  difficulty_level: 'Beginner-Friendly' | 'Intermediate' | 'Advanced';
  required_skills: string[];
  popular_technologies: string[];
  responsibilities: string[];
  beginner_project_examples: string[];
  average_timeline_weeks: number;
}

export interface AssessmentQuestion {
  id: number;
  category: string;
  question_text: string;
  options: string[];
  correct_option_index?: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface CategoryScore {
  category: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface AssessmentResult {
  id: number;
  user_id: number;
  self_reported_skills: string[];
  experience_level: string;
  quiz_score_percentage: number;
  correct_count: number;
  total_questions: number;
  category_breakdown: CategoryScore[];
  created_at: string;
}

export interface MissingSkillItem {
  skill: string;
  priority: 'High' | 'Medium' | 'Low';
  reason: string;
  next_action: string;
}

export interface SuggestedProjectBrief {
  title: string;
  reason: string;
  target_skills: string[];
}

export interface CareerAnalysisData {
  id?: number;
  career_title: string;
  suitability_insights: string;
  existing_strengths: string[];
  missing_skills: MissingSkillItem[];
  recommended_learning_order: string[];
  personalised_next_steps: string[];
  suggested_projects: SuggestedProjectBrief[];
  source: 'gemini_ai' | 'rule_based_fallback';
  source_note: string;
  created_at?: string;
}

export interface RoadmapTask {
  id: number;
  roadmap_id: number;
  phase_number: number;
  phase_title: string;
  estimated_duration: string;
  skills_to_learn: string[];
  topics: string[];
  task_title: string;
  milestone: string;
  recommended_resource: string;
  practical_activity: string;
  is_completed: boolean;
  completed_at: string | null;
}

export interface RoadmapData {
  id: number;
  user_id: number;
  career_title: string;
  title: string;
  total_weeks: number;
  source: 'gemini_ai' | 'rule_based_fallback';
  source_note: string;
  tasks: RoadmapTask[];
  completion_percentage: number;
  created_at: string;
}

export interface ProjectCatalogItem {
  id: number;
  title: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimated_duration: string;
  description: string;
  required_skills: string[];
  technologies: string[];
  learning_outcomes: string[];
  main_features: string[];
  task_checklist: string[];
  target_careers: string[];
  recommendation_score?: number;
  recommendation_reason?: string;
}

export interface ProjectTaskItem {
  id: number;
  student_project_id: number;
  step_order: number;
  task_title: string;
  is_completed: boolean;
  completed_at: string | null;
}

export interface StudentProject {
  id: number;
  user_id: number;
  project_id: number;
  title: string;
  category: string;
  difficulty: string;
  estimated_duration: string;
  description: string;
  technologies: string[];
  required_skills: string[];
  status: 'active' | 'completed';
  completion_percentage: number;
  started_at: string;
  completed_at: string | null;
  tasks: ProjectTaskItem[];
}

export interface PortfolioProject {
  id: number;
  user_id: number;
  student_project_id: number | null;
  title: string;
  description: string;
  technologies: string[];
  skills_demonstrated: string[];
  challenges_faced: string;
  what_learned: string;
  github_url: string;
  live_demo_url: string;
  completion_date: string;
  created_at: string;
}

export interface DashboardSummary {
  profile: StudentProfile | null;
  selectedCareer: Career | null;
  latestAssessment: AssessmentResult | null;
  latestAnalysis: CareerAnalysisData | null;
  roadmap: {
    id: number | null;
    title: string;
    totalTasks: number;
    completedTasks: number;
    completionPercentage: number;
    upcomingMilestones: string[];
    nextTask: RoadmapTask | null;
  };
  projects: {
    active: StudentProject[];
    completed: StudentProject[];
    totalBuilds: number;
  };
  portfolioCount: number;
  recommendedNextAction: {
    title: string;
    description: string;
    ctaLabel: string;
    ctaPath: string;
  };
  recentActivity: Array<{
    type: string;
    label: string;
    timestamp: string;
  }>;
}
