-- DEVORA Relational Database Schema (MySQL 8.0 Reference)
CREATE DATABASE IF NOT EXISTS devora_db;
USE devora_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS careers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  slug VARCHAR(140) NOT NULL UNIQUE,
  short_description TEXT NOT NULL,
  overview TEXT NOT NULL,
  difficulty_level VARCHAR(60) NOT NULL,
  required_skills_json JSON NOT NULL,
  popular_technologies_json JSON NOT NULL,
  responsibilities_json JSON NOT NULL,
  beginner_project_examples_json JSON NOT NULL,
  average_timeline_weeks INT NOT NULL DEFAULT 12
);

CREATE TABLE IF NOT EXISTS student_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  education_level VARCHAR(100) NOT NULL,
  degree VARCHAR(120) NOT NULL,
  branch VARCHAR(120) NOT NULL,
  academic_year VARCHAR(60) NOT NULL,
  existing_skills_json JSON NOT NULL,
  interests_json JSON NOT NULL,
  programming_experience VARCHAR(40) NOT NULL,
  preferred_roles_json JSON NOT NULL,
  weekly_hours INT NOT NULL DEFAULT 8,
  target_timeline_weeks INT NOT NULL DEFAULT 12,
  career_goal VARCHAR(160) NOT NULL,
  selected_career_id INT NULL,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (selected_career_id) REFERENCES careers(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  category VARCHAR(80) NOT NULL
);

CREATE TABLE IF NOT EXISTS career_skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  career_id INT NOT NULL,
  skill_id INT NOT NULL,
  importance VARCHAR(40) NOT NULL DEFAULT 'Core',
  FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assessments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assessment_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_id INT NOT NULL,
  category VARCHAR(80) NOT NULL,
  question_text TEXT NOT NULL,
  options_json JSON NOT NULL,
  correct_option_index INT NOT NULL,
  difficulty VARCHAR(40) NOT NULL,
  FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS skill_assessments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  assessment_id INT NOT NULL,
  self_reported_skills_json JSON NOT NULL,
  experience_level VARCHAR(40) NOT NULL,
  quiz_score_percentage INT NOT NULL,
  correct_count INT NOT NULL,
  total_questions INT NOT NULL,
  category_breakdown_json JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assessment_answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  skill_assessment_id INT NOT NULL,
  question_id INT NOT NULL,
  selected_option_index INT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  FOREIGN KEY (skill_assessment_id) REFERENCES skill_assessments(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES assessment_questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS career_analyses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  career_id INT NULL,
  career_title VARCHAR(140) NOT NULL,
  analysis_json JSON NOT NULL,
  source VARCHAR(40) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS roadmaps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  career_id INT NULL,
  career_title VARCHAR(140) NOT NULL,
  title VARCHAR(200) NOT NULL,
  total_weeks INT NOT NULL,
  source VARCHAR(40) NOT NULL,
  source_note TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS roadmap_tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  roadmap_id INT NOT NULL,
  phase_number INT NOT NULL,
  phase_title VARCHAR(160) NOT NULL,
  estimated_duration VARCHAR(100) NOT NULL,
  skills_to_learn_json JSON NOT NULL,
  topics_json JSON NOT NULL,
  task_title VARCHAR(255) NOT NULL,
  milestone VARCHAR(255) NOT NULL,
  recommended_resource VARCHAR(255) NOT NULL,
  practical_activity VARCHAR(255) NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  category VARCHAR(80) NOT NULL,
  difficulty VARCHAR(40) NOT NULL,
  estimated_duration VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  required_skills_json JSON NOT NULL,
  technologies_json JSON NOT NULL,
  learning_outcomes_json JSON NOT NULL,
  main_features_json JSON NOT NULL,
  task_checklist_json JSON NOT NULL,
  target_careers_json JSON NOT NULL
);

CREATE TABLE IF NOT EXISTS project_skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  skill_id INT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS student_projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  project_id INT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  completion_percentage INT NOT NULL DEFAULT 0,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS project_tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_project_id INT NOT NULL,
  step_order INT NOT NULL,
  task_title VARCHAR(255) NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (student_project_id) REFERENCES student_projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS portfolio_projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  student_project_id INT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  technologies_json JSON NOT NULL,
  skills_demonstrated_json JSON NOT NULL,
  challenges_faced TEXT NOT NULL,
  what_learned TEXT NOT NULL,
  github_url VARCHAR(255) NOT NULL DEFAULT '',
  live_demo_url VARCHAR(255) NOT NULL DEFAULT '',
  completion_date VARCHAR(40) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (student_project_id) REFERENCES student_projects(id) ON DELETE SET NULL
);
