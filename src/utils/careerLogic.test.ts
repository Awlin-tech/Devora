import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCompletionPercentage,
  scoreAssessment,
  validateAnalysisPayload,
  validateRoadmapPayload,
  buildRuleBasedAnalysis,
  buildRuleBasedRoadmap,
  rankRecommendedProjects,
} from './careerLogic';
import type { Career, ProjectCatalogItem, StudentProfile } from '../types/devora';

test('calculateCompletionPercentage computes exact rounded percentages safely', () => {
  assert.equal(calculateCompletionPercentage(0, 0), 0);
  assert.equal(calculateCompletionPercentage(0, 8), 0);
  assert.equal(calculateCompletionPercentage(3, 8), 38);
  assert.equal(calculateCompletionPercentage(4, 8), 50);
  assert.equal(calculateCompletionPercentage(8, 8), 100);
  assert.equal(calculateCompletionPercentage(12, 8), 100);
});

test('scoreAssessment calculates quiz score and category breakdown separately from self-reported skills', () => {
  const questions = [
    { id: 1, category: 'Programming', question_text: 'Q1', options: ['A', 'B'], correct_option_index: 0, difficulty: 'Beginner' as const },
    { id: 2, category: 'Programming', question_text: 'Q2', options: ['A', 'B'], correct_option_index: 1, difficulty: 'Beginner' as const },
    { id: 3, category: 'Database Management', question_text: 'Q3', options: ['A', 'B'], correct_option_index: 1, difficulty: 'Intermediate' as const },
  ];

  const result = scoreAssessment(questions, { 1: 0, 2: 0, 3: 1 });
  assert.equal(result.correctCount, 2);
  assert.equal(result.totalQuestions, 3);
  assert.equal(result.quizScorePercentage, 67);
  assert.equal(result.categoryBreakdown.length, 2);
  const prog = result.categoryBreakdown.find((c) => c.category === 'Programming');
  assert.equal(prog?.percentage, 50);
});

test('validateAnalysisPayload accepts valid schema and rejects malformed data', () => {
  const valid = {
    career_title: 'AI/ML Engineer',
    suitability_insights: 'Fits your Python base.',
    existing_strengths: ['Python'],
    missing_skills: [
      {
        skill: 'Statistics',
        priority: 'High',
        reason: 'Essential for model evaluation.',
        next_action: 'Study probability distributions.',
      },
    ],
    recommended_learning_order: ['Statistics'],
    personalised_next_steps: ['Complete assessment'],
    suggested_projects: [{ title: 'Predictor', reason: 'Practice', target_skills: ['Python'] }],
  };

  assert.equal(validateAnalysisPayload(valid), true);
  assert.equal(validateAnalysisPayload({ career_title: '' }), false);
  assert.equal(
    validateAnalysisPayload({
      ...valid,
      missing_skills: [{ skill: 'X', priority: 'Invalid', reason: 'r', next_action: 'a' }],
    }),
    false
  );
});

test('buildRuleBasedAnalysis and buildRuleBasedRoadmap adapt to student profile and label fallback', () => {
  const profile: StudentProfile = {
    user_id: 1,
    full_name: 'Aarav',
    education_level: 'Undergraduate',
    degree: 'B.Tech CSE',
    branch: 'Computer Science',
    academic_year: '2nd Year',
    existing_skills: ['HTML', 'CSS', 'JavaScript'],
    interests: ['Web Development'],
    programming_experience: 'Beginner',
    preferred_roles: ['Full Stack Developer'],
    weekly_hours: 10,
    target_timeline_weeks: 12,
    career_goal: 'Full Stack Developer',
    selected_career_id: 1,
    onboarding_completed: true,
  };

  const career: Career = {
    id: 1,
    title: 'Full Stack Developer',
    slug: 'full-stack-developer',
    short_description: 'Build end-to-end web apps.',
    overview: 'Frontend + Backend + DB',
    difficulty_level: 'Intermediate',
    required_skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'MySQL'],
    popular_technologies: ['React', 'Express.js', 'MySQL'],
    responsibilities: ['Build APIs'],
    beginner_project_examples: ['Task Tracker'],
    average_timeline_weeks: 12,
  };

  const projects: ProjectCatalogItem[] = [
    {
      id: 1,
      title: 'Full Stack Task Manager',
      category: 'Web Development',
      difficulty: 'Beginner',
      estimated_duration: '2 weeks',
      description: 'CRUD app',
      required_skills: ['React', 'Node.js', 'MySQL'],
      technologies: ['React', 'Express', 'MySQL'],
      learning_outcomes: ['REST APIs'],
      main_features: ['Auth'],
      task_checklist: ['Step 1'],
      target_careers: ['Full Stack Developer'],
    },
  ];

  const analysis = buildRuleBasedAnalysis(profile, career, null, projects);
  assert.equal(analysis.source, 'rule_based_fallback');
  assert.ok(analysis.existing_strengths.includes('HTML'));
  assert.ok(analysis.missing_skills.some((m) => m.skill === 'React'));
  assert.ok(!analysis.missing_skills.some((m) => m.skill === 'HTML'));

  const roadmap = buildRuleBasedRoadmap(profile, career, analysis);
  assert.equal(roadmap.source, 'rule_based_fallback');
  assert.equal(validateRoadmapPayload(roadmap), true);
  assert.equal(roadmap.total_weeks, 12);

  const ranked = rankRecommendedProjects(
    projects,
    career,
    profile.existing_skills,
    analysis.missing_skills.map((m) => m.skill),
    profile.programming_experience
  );
  assert.equal(ranked[0].title, 'Full Stack Task Manager');
  assert.ok((ranked[0].recommendation_score ?? 0) > 0);
});
