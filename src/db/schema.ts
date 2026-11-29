import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const careers = pgTable('careers', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  shortDescription: text('short_description').notNull(),
  overview: text('overview').notNull(),
  difficultyLevel: text('difficulty_level').notNull(),
  requiredSkillsJson: text('required_skills_json').notNull(),
  popularTechnologiesJson: text('popular_technologies_json').notNull(),
  responsibilitiesJson: text('responsibilities_json').notNull(),
  beginnerProjectExamplesJson: text('beginner_project_examples_json').notNull(),
  averageTimelineWeeks: integer('average_timeline_weeks').notNull().default(12),
});

export const studentProfiles = pgTable('student_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  fullName: text('full_name').notNull(),
  educationLevel: text('education_level').notNull(),
  degree: text('degree').notNull(),
  branch: text('branch').notNull(),
  academicYear: text('academic_year').notNull(),
  existingSkillsJson: text('existing_skills_json').notNull(),
  interestsJson: text('interests_json').notNull(),
  programmingExperience: text('programming_experience').notNull(),
  preferredRolesJson: text('preferred_roles_json').notNull(),
  weeklyHours: integer('weekly_hours').notNull().default(8),
  targetTimelineWeeks: integer('target_timeline_weeks').notNull().default(12),
  careerGoal: text('career_goal').notNull(),
  selectedCareerId: integer('selected_career_id').references(() => careers.id, {
    onDelete: 'set null',
  }),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const assessments = pgTable('assessments', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const assessmentQuestions = pgTable('assessment_questions', {
  id: serial('id').primaryKey(),
  assessmentId: integer('assessment_id')
    .references(() => assessments.id, { onDelete: 'cascade' })
    .notNull(),
  category: text('category').notNull(),
  questionText: text('question_text').notNull(),
  optionsJson: text('options_json').notNull(),
  correctOptionIndex: integer('correct_option_index').notNull(),
  difficulty: text('difficulty').notNull(),
});

export const skillAssessments = pgTable('skill_assessments', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  assessmentId: integer('assessment_id')
    .references(() => assessments.id, { onDelete: 'cascade' })
    .notNull(),
  selfReportedSkillsJson: text('self_reported_skills_json').notNull(),
  experienceLevel: text('experience_level').notNull(),
  quizScorePercentage: integer('quiz_score_percentage').notNull(),
  correctCount: integer('correct_count').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  categoryBreakdownJson: text('category_breakdown_json').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const assessmentAnswers = pgTable('assessment_answers', {
  id: serial('id').primaryKey(),
  skillAssessmentId: integer('skill_assessment_id')
    .references(() => skillAssessments.id, { onDelete: 'cascade' })
    .notNull(),
  questionId: integer('question_id')
    .references(() => assessmentQuestions.id, { onDelete: 'cascade' })
    .notNull(),
  selectedOptionIndex: integer('selected_option_index').notNull(),
  isCorrect: boolean('is_correct').notNull(),
});

export const careerAnalyses = pgTable('career_analyses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  careerId: integer('career_id').references(() => careers.id, {
    onDelete: 'set null',
  }),
  careerTitle: text('career_title').notNull(),
  analysisJson: text('analysis_json').notNull(),
  source: text('source').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const roadmaps = pgTable('roadmaps', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  careerId: integer('career_id').references(() => careers.id, {
    onDelete: 'set null',
  }),
  careerTitle: text('career_title').notNull(),
  title: text('title').notNull(),
  totalWeeks: integer('total_weeks').notNull(),
  source: text('source').notNull(),
  sourceNote: text('source_note').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const roadmapTasks = pgTable('roadmap_tasks', {
  id: serial('id').primaryKey(),
  roadmapId: integer('roadmap_id')
    .references(() => roadmaps.id, { onDelete: 'cascade' })
    .notNull(),
  phaseNumber: integer('phase_number').notNull(),
  phaseTitle: text('phase_title').notNull(),
  estimatedDuration: text('estimated_duration').notNull(),
  skillsToLearnJson: text('skills_to_learn_json').notNull(),
  topicsJson: text('topics_json').notNull(),
  taskTitle: text('task_title').notNull(),
  milestone: text('milestone').notNull(),
  recommendedResource: text('recommended_resource').notNull(),
  practicalActivity: text('practical_activity').notNull(),
  isCompleted: boolean('is_completed').notNull().default(false),
  completedAt: timestamp('completed_at'),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  title: text('title').notNull().unique(),
  category: text('category').notNull(),
  difficulty: text('difficulty').notNull(),
  estimatedDuration: text('estimated_duration').notNull(),
  description: text('description').notNull(),
  requiredSkillsJson: text('required_skills_json').notNull(),
  technologiesJson: text('technologies_json').notNull(),
  learningOutcomesJson: text('learning_outcomes_json').notNull(),
  mainFeaturesJson: text('main_features_json').notNull(),
  taskChecklistJson: text('task_checklist_json').notNull(),
  targetCareersJson: text('target_careers_json').notNull(),
});

export const studentProjects = pgTable('student_projects', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').notNull().default('active'),
  completionPercentage: integer('completion_percentage').notNull().default(0),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

export const projectTasks = pgTable('project_tasks', {
  id: serial('id').primaryKey(),
  studentProjectId: integer('student_project_id')
    .references(() => studentProjects.id, { onDelete: 'cascade' })
    .notNull(),
  stepOrder: integer('step_order').notNull(),
  taskTitle: text('task_title').notNull(),
  isCompleted: boolean('is_completed').notNull().default(false),
  completedAt: timestamp('completed_at'),
});

export const portfolioProjects = pgTable('portfolio_projects', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  studentProjectId: integer('student_project_id').references(() => studentProjects.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  technologiesJson: text('technologies_json').notNull(),
  skillsDemonstratedJson: text('skills_demonstrated_json').notNull(),
  challengesFaced: text('challenges_faced').notNull(),
  whatLearned: text('what_learned').notNull(),
  githubUrl: text('github_url').notNull().default(''),
  liveDemoUrl: text('live_demo_url').notNull().default(''),
  completionDate: text('completion_date').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(studentProfiles, {
    fields: [users.id],
    references: [studentProfiles.userId],
  }),
  skillAssessments: many(skillAssessments),
  careerAnalyses: many(careerAnalyses),
  roadmaps: many(roadmaps),
  studentProjects: many(studentProjects),
  portfolioProjects: many(portfolioProjects),
}));

export const studentProfilesRelations = relations(studentProfiles, ({ one }) => ({
  user: one(users, {
    fields: [studentProfiles.userId],
    references: [users.id],
  }),
  selectedCareer: one(careers, {
    fields: [studentProfiles.selectedCareerId],
    references: [careers.id],
  }),
}));

export const roadmapsRelations = relations(roadmaps, ({ one, many }) => ({
  user: one(users, {
    fields: [roadmaps.userId],
    references: [users.id],
  }),
  tasks: many(roadmapTasks),
}));

export const roadmapTasksRelations = relations(roadmapTasks, ({ one }) => ({
  roadmap: one(roadmaps, {
    fields: [roadmapTasks.roadmapId],
    references: [roadmaps.id],
  }),
}));

export const studentProjectsRelations = relations(studentProjects, ({ one, many }) => ({
  user: one(users, {
    fields: [studentProjects.userId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [studentProjects.projectId],
    references: [projects.id],
  }),
  tasks: many(projectTasks),
}));

export const projectTasksRelations = relations(projectTasks, ({ one }) => ({
  studentProject: one(studentProjects, {
    fields: [projectTasks.studentProjectId],
    references: [studentProjects.id],
  }),
}));
