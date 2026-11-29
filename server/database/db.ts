import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import bcrypt from 'bcryptjs';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'devora.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS careers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      short_description TEXT NOT NULL,
      overview TEXT NOT NULL,
      difficulty_level TEXT NOT NULL,
      required_skills_json TEXT NOT NULL,
      popular_technologies_json TEXT NOT NULL,
      responsibilities_json TEXT NOT NULL,
      beginner_project_examples_json TEXT NOT NULL,
      average_timeline_weeks INTEGER NOT NULL DEFAULT 12
    );

    CREATE TABLE IF NOT EXISTS student_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      education_level TEXT NOT NULL,
      degree TEXT NOT NULL,
      branch TEXT NOT NULL,
      academic_year TEXT NOT NULL,
      existing_skills_json TEXT NOT NULL,
      interests_json TEXT NOT NULL,
      programming_experience TEXT NOT NULL,
      preferred_roles_json TEXT NOT NULL,
      weekly_hours INTEGER NOT NULL DEFAULT 8,
      target_timeline_weeks INTEGER NOT NULL DEFAULT 12,
      career_goal TEXT NOT NULL,
      selected_career_id INTEGER NULL,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (selected_career_id) REFERENCES careers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS career_skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      career_id INTEGER NOT NULL,
      skill_id INTEGER NOT NULL,
      importance TEXT NOT NULL DEFAULT 'Core',
      FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS assessment_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessment_id INTEGER NOT NULL,
      category TEXT NOT NULL,
      question_text TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_option_index INTEGER NOT NULL,
      difficulty TEXT NOT NULL,
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skill_assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      assessment_id INTEGER NOT NULL,
      self_reported_skills_json TEXT NOT NULL,
      experience_level TEXT NOT NULL,
      quiz_score_percentage INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      category_breakdown_json TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assessment_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      skill_assessment_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      selected_option_index INTEGER NOT NULL,
      is_correct INTEGER NOT NULL,
      FOREIGN KEY (skill_assessment_id) REFERENCES skill_assessments(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES assessment_questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS career_analyses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      career_id INTEGER NULL,
      career_title TEXT NOT NULL,
      analysis_json TEXT NOT NULL,
      source TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS roadmaps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      career_id INTEGER NULL,
      career_title TEXT NOT NULL,
      title TEXT NOT NULL,
      total_weeks INTEGER NOT NULL,
      source TEXT NOT NULL,
      source_note TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS roadmap_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roadmap_id INTEGER NOT NULL,
      phase_number INTEGER NOT NULL,
      phase_title TEXT NOT NULL,
      estimated_duration TEXT NOT NULL,
      skills_to_learn_json TEXT NOT NULL,
      topics_json TEXT NOT NULL,
      task_title TEXT NOT NULL,
      milestone TEXT NOT NULL,
      recommended_resource TEXT NOT NULL,
      practical_activity TEXT NOT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT NULL,
      FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      estimated_duration TEXT NOT NULL,
      description TEXT NOT NULL,
      required_skills_json TEXT NOT NULL,
      technologies_json TEXT NOT NULL,
      learning_outcomes_json TEXT NOT NULL,
      main_features_json TEXT NOT NULL,
      task_checklist_json TEXT NOT NULL,
      target_careers_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      skill_id INTEGER NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      project_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      completion_percentage INTEGER NOT NULL DEFAULT 0,
      started_at TEXT DEFAULT (datetime('now')),
      completed_at TEXT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS project_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_project_id INTEGER NOT NULL,
      step_order INTEGER NOT NULL,
      task_title TEXT NOT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT NULL,
      FOREIGN KEY (student_project_id) REFERENCES student_projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS portfolio_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      student_project_id INTEGER NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      technologies_json TEXT NOT NULL,
      skills_demonstrated_json TEXT NOT NULL,
      challenges_faced TEXT NOT NULL,
      what_learned TEXT NOT NULL,
      github_url TEXT NOT NULL DEFAULT '',
      live_demo_url TEXT NOT NULL DEFAULT '',
      completion_date TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (student_project_id) REFERENCES student_projects(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_student_profiles_user ON student_profiles(user_id);
    CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_roadmap ON roadmap_tasks(roadmap_id);
    CREATE INDEX IF NOT EXISTS idx_student_projects_user ON student_projects(user_id);
    CREATE INDEX IF NOT EXISTS idx_project_tasks_sp ON project_tasks(student_project_id);
  `);

  seedCareersIfEmpty();
  seedAssessmentsIfEmpty();
  seedProjectsIfEmpty();
  seedDemoStudentIfEmpty();
}

function seedCareersIfEmpty(): void {
  const row = db.prepare('SELECT COUNT(*) as count FROM careers').get() as { count: number };
  if (row.count > 0) return;

  const careers = [
    {
      title: 'Full Stack Developer',
      slug: 'full-stack-developer',
      short_description: 'Design and build complete web applications across interactive frontends, backend APIs, and relational databases.',
      overview: 'Full Stack Developers bridge user experience and server architecture. They turn product ideas into responsive interfaces backed by secure REST APIs, authentication, and reliable databases.',
      difficulty_level: 'Intermediate',
      required_skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Express.js', 'REST APIs', 'SQL', 'Git'],
      popular_technologies: ['React', 'TypeScript', 'Node.js', 'Express.js', 'MySQL', 'Tailwind CSS'],
      responsibilities: [
        'Build responsive component-based user interfaces',
        'Design RESTful API endpoints and server validation',
        'Model relational database schemas and queries',
        'Deploy, test, and maintain end-to-end applications',
      ],
      beginner_project_examples: ['Student Expense & Budget Tracker', 'Campus Study Room Booking Platform', 'API-Powered Job Application Tracker'],
      average_timeline_weeks: 16,
    },
    {
      title: 'Frontend Developer',
      slug: 'frontend-developer',
      short_description: 'Craft accessible, high-performance user interfaces and interactive browser experiences.',
      overview: 'Frontend Developers translate design systems and product requirements into fast, accessible web interfaces with clean state management and responsive layouts.',
      difficulty_level: 'Beginner-Friendly',
      required_skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Responsive Design', 'Accessibility', 'Git'],
      popular_technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'REST APIs'],
      responsibilities: [
        'Implement responsive UI components across desktop and mobile',
        'Manage client-side routing, forms, and API state',
        'Ensure WCAG accessibility and fast rendering performance',
        'Collaborate closely with backend APIs and designers',
      ],
      beginner_project_examples: ['Interactive Algorithm Visualizer', 'Markdown Knowledge Base App', 'Responsive Developer Portfolio Builder'],
      average_timeline_weeks: 12,
    },
    {
      title: 'Backend Developer',
      slug: 'backend-developer',
      short_description: 'Architect scalable APIs, authentication systems, business logic, and data storage layers.',
      overview: 'Backend Developers power the core logic behind web and mobile software, ensuring security, data integrity, and reliable API performance under load.',
      difficulty_level: 'Intermediate',
      required_skills: ['Node.js', 'Python', 'REST APIs', 'SQL', 'Database Design', 'Authentication', 'Git'],
      popular_technologies: ['Node.js', 'Express.js', 'MySQL', 'PostgreSQL', 'JWT', 'Docker'],
      responsibilities: [
        'Design clean API contracts and error handling',
        'Implement password hashing, JWT auth, and authorization rules',
        'Optimize SQL schemas, indexes, and relational queries',
        'Write automated integration tests for server endpoints',
      ],
      beginner_project_examples: ['URL Shortener with Click Analytics', 'Rate-Limited API Gateway', 'Role-Based Library Management API'],
      average_timeline_weeks: 14,
    },
    {
      title: 'AI/ML Engineer',
      slug: 'ai-ml-engineer',
      short_description: 'Build, train, evaluate, and deploy machine learning models and intelligent AI-driven features.',
      overview: 'AI/ML Engineers combine software engineering with applied statistics and machine learning to solve real prediction, NLP, and recommendation problems.',
      difficulty_level: 'Intermediate',
      required_skills: ['Python', 'Mathematics', 'Statistics', 'Data Analysis', 'NumPy & Pandas', 'Machine Learning', 'Model Evaluation', 'Git'],
      popular_technologies: ['Python', 'Scikit-learn', 'PyTorch', 'Pandas', 'NumPy', 'FastAPI'],
      responsibilities: [
        'Clean, explore, and engineer features from raw datasets',
        'Train, validate, and tune machine learning models',
        'Evaluate accuracy, precision, recall, and overfitting',
        'Package models into APIs or interactive web applications',
      ],
      beginner_project_examples: ['AI-Powered Student Performance Predictor', 'Resume Skill Matcher using NLP', 'Campus Energy Demand Forecaster'],
      average_timeline_weeks: 16,
    },
    {
      title: 'Data Scientist',
      slug: 'data-scientist',
      short_description: 'Extract actionable patterns from complex datasets using statistical modeling and experimentation.',
      overview: 'Data Scientists formulate hypotheses, run statistical analyses, and build predictive models that guide product and engineering decisions.',
      difficulty_level: 'Intermediate',
      required_skills: ['Python', 'Statistics', 'Linear Algebra', 'Data Analysis', 'SQL', 'Machine Learning', 'Data Visualization'],
      popular_technologies: ['Python', 'Pandas', 'Scikit-learn', 'Jupyter', 'SQL', 'Matplotlib'],
      responsibilities: [
        'Explore noisy datasets and design statistical experiments',
        'Build predictive classification and regression pipelines',
        'Communicate findings clearly through visual storytelling',
        'Collaborate with product teams to define measurable metrics',
      ],
      beginner_project_examples: ['Customer Churn Statistical Study', 'Movie Recommendation Engine', 'Public Transit Delay Analyzer'],
      average_timeline_weeks: 16,
    },
    {
      title: 'Data Analyst',
      slug: 'data-analyst',
      short_description: 'Transform raw operational data into clear dashboards, SQL reports, and business insights.',
      overview: 'Data Analysts bridge raw databases and decision makers by writing clean SQL queries, auditing data quality, and building executive dashboards.',
      difficulty_level: 'Beginner-Friendly',
      required_skills: ['SQL', 'Data Analysis', 'Spreadsheets', 'Statistics', 'Data Visualization', 'Python'],
      popular_technologies: ['SQL', 'MySQL', 'Python', 'Pandas', 'Power BI', 'Excel'],
      responsibilities: [
        'Write analytical SQL queries across relational tables',
        'Clean, normalize, and validate recurring data exports',
        'Design KPI dashboards and trend visualizations',
        'Present clear recommendations backed by historical evidence',
      ],
      beginner_project_examples: ['E-Commerce Sales Cohort Dashboard', 'Hospital Wait-Time SQL Analysis', 'Student Placement Trends Explorer'],
      average_timeline_weeks: 10,
    },
    {
      title: 'Cybersecurity Analyst',
      slug: 'cybersecurity-analyst',
      short_description: 'Protect applications, networks, and data through threat modeling, vulnerability testing, and monitoring.',
      overview: 'Cybersecurity Analysts identify security weaknesses before attackers can exploit them, hardening web apps, APIs, and infrastructure.',
      difficulty_level: 'Intermediate',
      required_skills: ['Networking', 'Linux', 'Cybersecurity', 'Web Security', 'Python', 'Incident Analysis'],
      popular_technologies: ['Linux', 'Wireshark', 'Nmap', 'OWASP ZAP', 'Python', 'Burp Suite'],
      responsibilities: [
        'Audit web applications against OWASP Top 10 risks',
        'Analyze network packets, logs, and suspicious traffic',
        'Implement secure authentication and access controls',
        'Document vulnerabilities with practical remediation steps',
      ],
      beginner_project_examples: ['HTTP Security Header & Vulnerability Scanner', 'Password Strength & Breach Auditor', 'Log Anomaly Intrusion Detector'],
      average_timeline_weeks: 14,
    },
    {
      title: 'Cloud Engineer',
      slug: 'cloud-engineer',
      short_description: 'Design, provision, and operate resilient cloud infrastructure, containers, and managed services.',
      overview: 'Cloud Engineers architect reliable cloud environments using Infrastructure-as-Code, containerization, networking, and automated monitoring.',
      difficulty_level: 'Intermediate',
      required_skills: ['Linux', 'Networking', 'Cloud Computing', 'Docker', 'Terraform', 'Security Fundamentals'],
      popular_technologies: ['AWS / GCP', 'Docker', 'Terraform', 'Linux', 'Nginx', 'GitHub Actions'],
      responsibilities: [
        'Provision compute, storage, and managed databases securely',
        'Containerize applications and configure reverse proxies',
        'Define Infrastructure-as-Code templates for repeatable deploys',
        'Monitor cost, uptime, and automated backups',
      ],
      beginner_project_examples: ['Containerized Multi-Tier Web Stack', 'Automated S3 Static Site + CDN Pipeline', 'Cloud Cost & Resource Monitor'],
      average_timeline_weeks: 14,
    },
    {
      title: 'DevOps Engineer',
      slug: 'devops-engineer',
      short_description: 'Automate CI/CD build pipelines, container orchestration, observability, and reliable deployments.',
      overview: 'DevOps Engineers eliminate manual release bottlenecks by building automated test pipelines, container deployments, and production health alerting.',
      difficulty_level: 'Advanced',
      required_skills: ['Linux', 'Git', 'Docker', 'CI/CD', 'Scripting', 'Cloud Computing', 'Monitoring'],
      popular_technologies: ['Docker', 'GitHub Actions', 'Kubernetes', 'Linux', 'Bash', 'Prometheus'],
      responsibilities: [
        'Build automated CI/CD pipelines for testing and releases',
        'Manage containerized services and zero-downtime rollouts',
        'Instrument logs, metrics, and health-check alerts',
        'Standardize local-to-production developer environments',
      ],
      beginner_project_examples: ['Automated CI/CD Pipeline with Docker', 'Zero-Downtime Blue/Green Deploy Script', 'Service Uptime & Latency Monitor'],
      average_timeline_weeks: 16,
    },
    {
      title: 'Mobile App Developer',
      slug: 'mobile-app-developer',
      short_description: 'Build responsive cross-platform or native mobile applications with offline support and clean UX.',
      overview: 'Mobile App Developers create intuitive smartphone experiences that integrate with REST APIs, local device storage, and smooth touch navigation.',
      difficulty_level: 'Beginner-Friendly',
      required_skills: ['JavaScript', 'React Native', 'TypeScript', 'REST APIs', 'Mobile UI', 'Git'],
      popular_technologies: ['React Native', 'Expo', 'TypeScript', 'Flutter', 'SQLite'],
      responsibilities: [
        'Design thumb-friendly mobile navigation and screen layouts',
        'Connect mobile apps to backend REST APIs and auth flows',
        'Persist offline state safely on mobile devices',
        'Profile frame rates, memory, and bundle size',
      ],
      beginner_project_examples: ['Offline-First Habit & Study Tracker', 'Campus Bus Live Schedule App', 'Expense Splitter Mobile App'],
      average_timeline_weeks: 12,
    },
  ];

  const insertCareer = db.prepare(`
    INSERT INTO careers (
      title, slug, short_description, overview, difficulty_level,
      required_skills_json, popular_technologies_json, responsibilities_json,
      beginner_project_examples_json, average_timeline_weeks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertSkill = db.prepare('INSERT OR IGNORE INTO skills (name, category) VALUES (?, ?)');
  const getSkill = db.prepare('SELECT id FROM skills WHERE name = ?');
  const insertCareerSkill = db.prepare('INSERT INTO career_skills (career_id, skill_id, importance) VALUES (?, ?, ?)');

  for (const c of careers) {
    const res = insertCareer.run(
      c.title,
      c.slug,
      c.short_description,
      c.overview,
      c.difficulty_level,
      JSON.stringify(c.required_skills),
      JSON.stringify(c.popular_technologies),
      JSON.stringify(c.responsibilities),
      JSON.stringify(c.beginner_project_examples),
      c.average_timeline_weeks
    );
    const careerId = Number(res.lastInsertRowid);
    for (const s of c.required_skills) {
      insertSkill.run(s, c.title);
      const skillRow = getSkill.get(s) as { id: number };
      insertCareerSkill.run(careerId, skillRow.id, 'Required');
    }
  }
}

function seedAssessmentsIfEmpty(): void {
  const row = db.prepare('SELECT COUNT(*) as count FROM assessments').get() as { count: number };
  if (row.count > 0) return;

  const res = db
    .prepare('INSERT INTO assessments (title, description) VALUES (?, ?)')
    .run(
      'Devora Core Technical Readiness Check',
      'A multi-domain diagnostic evaluating programming fundamentals, DSA, web development, databases, mathematics, AI/ML, and cybersecurity.'
    );
  const assessmentId = Number(res.lastInsertRowid);

  const questions = [
    {
      category: 'Programming',
      question_text: 'What is the primary advantage of breaking a large program into pure, single-responsibility functions?',
      options: [
        'It eliminates the need for version control',
        'It improves testability, reuse, and isolates side effects',
        'It automatically converts dynamic types to static types',
        'It doubles CPU clock speed during execution',
      ],
      correct_option_index: 1,
      difficulty: 'Beginner',
    },
    {
      category: 'Programming',
      question_text: 'In asynchronous JavaScript, what does `await` pause?',
      options: [
        'The entire browser tab UI thread',
        'Execution inside the current async function until the Promise settles',
        'All Node.js server requests across every user',
        'Garbage collection of local variables',
      ],
      correct_option_index: 1,
      difficulty: 'Intermediate',
    },
    {
      category: 'Data Structures and Algorithms',
      question_text: 'What is the average-case time complexity of looking up a key in a well-distributed hash map?',
      options: ['O(n)', 'O(log n)', 'O(1)', 'O(n log n)'],
      correct_option_index: 2,
      difficulty: 'Beginner',
    },
    {
      category: 'Data Structures and Algorithms',
      question_text: 'Which data structure processes elements in First-In, First-Out (FIFO) order, ideal for breadth-first search?',
      options: ['Stack', 'Queue', 'Binary Search Tree', 'Min-Heap'],
      correct_option_index: 1,
      difficulty: 'Beginner',
    },
    {
      category: 'Web Development',
      question_text: 'Which HTTP status code properly indicates that a new resource was successfully created by a POST request?',
      options: ['200 OK', '201 Created', '304 Not Modified', '422 Unprocessable Entity'],
      correct_option_index: 1,
      difficulty: 'Beginner',
    },
    {
      category: 'Web Development',
      question_text: 'In React, why should list items have a stable, unique `key` prop instead of using array indices when items reorder?',
      options: [
        'React uses stable keys to match DOM/component state accurately across renders',
        'It is required for CSS Flexbox to align items',
        'Without keys, Vite fails to compile TypeScript',
        'Array indices are rejected by JSON.stringify',
      ],
      correct_option_index: 0,
      difficulty: 'Intermediate',
    },
    {
      category: 'Database Management',
      question_text: 'Why are parameterized SQL queries (prepared statements) mandatory when handling user input?',
      options: [
        'They compress database disk files by 90%',
        'They separate SQL syntax from user values to prevent SQL injection',
        'They remove the need for primary keys',
        'They automatically replicate tables across regions',
      ],
      correct_option_index: 1,
      difficulty: 'Beginner',
    },
    {
      category: 'Database Management',
      question_text: 'What is the purpose of a FOREIGN KEY constraint in a relational database?',
      options: [
        'To encrypt columns using AES-256',
        'To enforce referential integrity between a child row and a parent table row',
        'To sort query results alphabetically by default',
        'To allow duplicate NULL values in a primary key',
      ],
      correct_option_index: 1,
      difficulty: 'Intermediate',
    },
    {
      category: 'Mathematics',
      question_text: 'If two events A and B are independent with P(A) = 0.5 and P(B) = 0.4, what is P(A and B)?',
      options: ['0.90', '0.20', '0.10', '0.45'],
      correct_option_index: 1,
      difficulty: 'Beginner',
    },
    {
      category: 'Mathematics',
      question_text: 'In linear algebra, which operation measures how aligned two feature vectors are and is central to neural network layers?',
      options: ['Cross product in 2D', 'Dot product', 'Matrix determinant', 'Modulo arithmetic'],
      correct_option_index: 1,
      difficulty: 'Intermediate',
    },
    {
      category: 'Artificial Intelligence and Machine Learning',
      question_text: 'Why do we split a dataset into training and test sets before evaluating a machine learning model?',
      options: [
        'To measure how well the model generalizes to unseen data and detect overfitting',
        'Because Python arrays cannot store more than 1,000 rows',
        'To convert regression labels into images',
        'To avoid normalizing numerical features',
      ],
      correct_option_index: 0,
      difficulty: 'Beginner',
    },
    {
      category: 'Artificial Intelligence and Machine Learning',
      question_text: 'When classifying a rare disease (1% positive cases), why is raw accuracy misleading compared to Precision and Recall?',
      options: [
        'Accuracy ignores execution speed',
        'A model predicting "negative" for every patient gets 99% accuracy while missing all positive cases',
        'Recall only applies to linear regression',
        'Precision requires unsupervised clustering',
      ],
      correct_option_index: 1,
      difficulty: 'Intermediate',
    },
    {
      category: 'Cybersecurity',
      question_text: 'Why should passwords always be hashed with a slow salted algorithm like bcrypt before storing them?',
      options: [
        'So admins can decrypt and email passwords back to users',
        'So leaked database hashes resist rainbow tables and brute-force guessing',
        'To make JWT tokens shorter',
        'To enable HTTP caching of login forms',
      ],
      correct_option_index: 1,
      difficulty: 'Beginner',
    },
    {
      category: 'Cybersecurity',
      question_text: 'What vulnerability occurs when an attacker injects executable `<script>` markup into a page rendered for other users?',
      options: [
        'Cross-Site Scripting (XSS)',
        'DNS Cache Poisoning',
        'Buffer Overflow in TCP',
        'ARP Spoofing',
      ],
      correct_option_index: 0,
      difficulty: 'Beginner',
    },
  ];

  const insertQ = db.prepare(`
    INSERT INTO assessment_questions (
      assessment_id, category, question_text, options_json, correct_option_index, difficulty
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const q of questions) {
    insertQ.run(
      assessmentId,
      q.category,
      q.question_text,
      JSON.stringify(q.options),
      q.correct_option_index,
      q.difficulty
    );
  }
}

function seedProjectsIfEmpty(): void {
  const row = db.prepare('SELECT COUNT(*) as count FROM projects').get() as { count: number };
  if (row.count > 0) return;

  const projects = [
    {
      title: 'AI-Powered Student Performance Predictor',
      category: 'Machine Learning',
      difficulty: 'Beginner',
      estimated_duration: '2 weeks',
      description: 'Build a supervised machine learning pipeline that predicts student exam readiness from study habits, attendance, and practice scores, paired with clear feature-importance charts.',
      required_skills: ['Python', 'Statistics', 'Data Analysis', 'NumPy & Pandas', 'Machine Learning', 'Model Evaluation'],
      technologies: ['Python', 'Pandas', 'Scikit-learn', 'Matplotlib', 'FastAPI'],
      learning_outcomes: [
        'Perform exploratory data analysis and handle missing values',
        'Split datasets cleanly into train/validation/test sets',
        'Train and compare Linear Regression and Random Forest models',
        'Evaluate RMSE, MAE, and R-squared metrics honestly',
      ],
      main_features: [
        'Dataset cleaning notebook with outlier checks',
        'Model training and evaluation comparison script',
        'Interactive prediction endpoint for new student inputs',
      ],
      task_checklist: [
        'Understand the problem statement and target prediction metric',
        'Find or prepare a clean student academic dataset (CSV)',
        'Explore distributions and correlations using Pandas',
        'Clean missing values and encode categorical columns',
        'Learn Scikit-learn train_test_split and preprocessing pipelines',
        'Train baseline Linear Regression and Random Forest models',
        'Evaluate both models using MAE, RMSE, and cross-validation',
        'Document methodology, limitations, and push code to GitHub',
      ],
      target_careers: ['AI/ML Engineer', 'Data Scientist', 'Data Analyst'],
    },
    {
      title: 'Full-Stack Campus Issue & Resource Tracker',
      category: 'Web Development',
      difficulty: 'Beginner',
      estimated_duration: '3 weeks',
      description: 'Create a responsive full-stack web app where students report campus lab issues, upvote priorities, and track resolution status backed by a relational SQL database.',
      required_skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Express.js', 'REST APIs', 'SQL', 'Git'],
      technologies: ['React', 'Tailwind CSS', 'Node.js', 'Express.js', 'MySQL', 'JWT'],
      learning_outcomes: [
        'Build modular React components with client-side routing',
        'Design RESTful CRUD routes with Express and input validation',
        'Connect relational tables with foreign keys in SQL',
        'Implement JWT + bcrypt authentication end-to-end',
      ],
      main_features: [
        'Student login and role-guarded issue submission',
        'Status filtering (Open, In Progress, Resolved)',
        'Persistent relational SQL storage and dashboard counts',
      ],
      task_checklist: [
        'Design database tables for users, issues, and status logs',
        'Set up Express server and parameterized SQL queries',
        'Implement registration and login with bcrypt and JWT',
        'Build React dashboard and issue submission form with validation',
        'Add category and status filters connected to API query params',
        'Wire status transition buttons and optimistic UI feedback',
        'Test authentication guards and error states',
        'Write a clear README with architecture diagram and push to GitHub',
      ],
      target_careers: ['Full Stack Developer', 'Frontend Developer', 'Backend Developer'],
    },
    {
      title: 'Resume-to-Job Semantic Skill Gap Analyzer',
      category: 'Artificial Intelligence',
      difficulty: 'Intermediate',
      estimated_duration: '3 weeks',
      description: 'Develop an NLP-powered tool that extracts skills from a resume, compares them against target job descriptions, and highlights ranked learning gaps.',
      required_skills: ['Python', 'NLP', 'REST APIs', 'React', 'Model Evaluation', 'Git'],
      technologies: ['Python', 'FastAPI', 'Transformers / Embeddings', 'React', 'SQLite'],
      learning_outcomes: [
        'Parse structured text from PDFs and job descriptions',
        'Compute cosine similarity over skill embeddings',
        'Design clean JSON schemas for structured AI outputs',
      ],
      main_features: [
        'Side-by-side resume vs job description comparison',
        'Ranked missing skill breakdown with priority score',
        'Exportable study action checklist',
      ],
      task_checklist: [
        'Define skill taxonomy and target JSON output contract',
        'Build PDF/text extraction parser on the backend',
        'Implement keyword + embedding similarity matching',
        'Create REST endpoint returning matched and missing skills',
        'Build clean comparison UI with interactive gap filters',
        'Add unit tests for skill normalization and scoring',
        'Handle malformed uploads and empty inputs gracefully',
        'Document setup instructions and publish to GitHub',
      ],
      target_careers: ['AI/ML Engineer', 'Full Stack Developer', 'Data Scientist'],
    },
    {
      title: 'Interactive SQL & Cohort Retention Explorer',
      category: 'Data Science',
      difficulty: 'Beginner',
      estimated_duration: '2 weeks',
      description: 'Analyze synthetic e-commerce order logs using SQL window functions and visualize monthly retention cohorts and revenue drivers.',
      required_skills: ['SQL', 'Data Analysis', 'Statistics', 'Data Visualization', 'Python'],
      technologies: ['MySQL / SQLite', 'Python', 'Pandas', 'Recharts / Matplotlib'],
      learning_outcomes: [
        'Write SQL CTEs and window functions for cohort grouping',
        'Compute retention matrices without double counting',
        'Communicate actionable insights with clean charts',
      ],
      main_features: [
        'Cohort retention heatmap table',
        'Top product category margin breakdown',
        'Date-range filtering and CSV export',
      ],
      task_checklist: [
        'Inspect raw orders, users, and products tables',
        'Write SQL queries to clean duplicate or cancelled orders',
        'Build first-purchase cohort grouping using SQL CTEs',
        'Verify retention percentages against manual sample checks',
        'Create visual charts showing 30/60/90-day drop-off',
        'Summarize top 3 retention insights in plain English',
        'Package SQL scripts and reproducible notebook in GitHub',
      ],
      target_careers: ['Data Analyst', 'Data Scientist', 'Backend Developer'],
    },
    {
      title: 'Web App Security Header & Auth Auditor',
      category: 'Cybersecurity',
      difficulty: 'Intermediate',
      estimated_duration: '2 weeks',
      description: 'Build a defensive CLI and web dashboard that inspects target endpoints for missing HTTP security headers, weak TLS/cookie flags, and common OWASP misconfigurations.',
      required_skills: ['Cybersecurity', 'Networking', 'Python', 'Web Security', 'Linux'],
      technologies: ['Python', 'Requests', 'React', 'Express.js', 'OWASP Checklist'],
      learning_outcomes: [
        'Understand CSP, HSTS, SameSite cookies, and CORS headers',
        'Validate URLs safely to prevent SSRF during outbound checks',
        'Produce clear remediation guidance per finding',
      ],
      main_features: [
        'Automated HTTP header & cookie attribute inspector',
        'Severity-sorted remediation checklist',
        'SSRF-safe URL allowlist validation',
      ],
      task_checklist: [
        'Study OWASP Top 10 and HTTP security header standards',
        'Implement URL validation blocking private/loopback IPs',
        'Write header & cookie inspection checks in Python/Node',
        'Map each missing header to a concrete remediation snippet',
        'Build clean audit report UI with filterable findings',
        'Test against local sample apps with intentionally weak headers',
        'Document responsible usage policy and push to GitHub',
      ],
      target_careers: ['Cybersecurity Analyst', 'Backend Developer', 'Cloud Engineer'],
    },
    {
      title: 'Containerized CI/CD Microservice Starter',
      category: 'Cloud Computing',
      difficulty: 'Intermediate',
      estimated_duration: '2 weeks',
      description: 'Containerize a Node.js API and database stack with Docker Compose, automated GitHub Actions tests, and health-check monitoring.',
      required_skills: ['Docker', 'Linux', 'CI/CD', 'Git', 'Cloud Computing', 'Networking'],
      technologies: ['Docker', 'GitHub Actions', 'Nginx', 'Node.js', 'MySQL'],
      learning_outcomes: [
        'Write multi-stage Dockerfiles for lean production images',
        'Configure automated lint, test, and build workflows in CI',
        'Expose health endpoints and graceful shutdown hooks',
      ],
      main_features: [
        'Multi-container Docker Compose dev & prod configs',
        'Automated GitHub Actions CI test pipeline',
        'Nginx reverse proxy with health-check routing',
      ],
      task_checklist: [
        'Create a minimal Node.js API with /health and DB ping route',
        'Write a multi-stage Dockerfile with non-root user',
        'Configure Docker Compose with persisted database volume',
        'Add Nginx reverse proxy routing /api requests cleanly',
        'Set up GitHub Actions workflow running tests on pull requests',
        'Simulate container restart and verify data persistence',
        'Write deployment runbook in README and push to GitHub',
      ],
      target_careers: ['Cloud Engineer', 'DevOps Engineer', 'Backend Developer'],
    },
    {
      title: 'Autonomous Line-Following & Obstacle Bot Simulator',
      category: 'Robotics',
      difficulty: 'Beginner',
      estimated_duration: '2 weeks',
      description: 'Simulate a PID-controlled two-wheel robot navigating curved tracks and avoiding dynamic obstacles in Python or browser canvas.',
      required_skills: ['Python', 'Mathematics', 'Control Loops', 'Algorithms'],
      technologies: ['Python', 'Pygame / HTML5 Canvas', 'PID Control', 'NumPy'],
      learning_outcomes: [
        'Implement a discrete Proportional-Integral-Derivative (PID) controller',
        'Model sensor noise and steering kinematics',
        'Tune Kp, Ki, Kd parameters empirically',
      ],
      main_features: [
        'Live PID gain sliders and error trace graph',
        'Custom track builder with sharp turns',
        'Obstacle detection stop-and-reroute state machine',
      ],
      task_checklist: [
        'Model robot position, heading angle, and differential wheel speed',
        'Implement virtual IR line sensors reading track contrast',
        'Write PID error calculation loop (P, I, D terms)',
        'Add real-time cross-track error plot to observe oscillation',
        'Add ultrasonic distance sensor obstacle avoidance state',
        'Benchmark lap time across 3 track difficulty layouts',
        'Record demo clip and document PID tuning notes on GitHub',
      ],
      target_careers: ['AI/ML Engineer', 'Backend Developer'],
    },
    {
      title: 'Smart Campus Air Quality IoT Telemetry Hub',
      category: 'Internet of Things',
      difficulty: 'Intermediate',
      estimated_duration: '3 weeks',
      description: 'Ingest simulated or ESP32 MQTT sensor readings (temperature, CO2, PM2.5), store time-series aggregates, and trigger threshold alerts.',
      required_skills: ['Node.js', 'REST APIs', 'SQL', 'Networking', 'Data Visualization'],
      technologies: ['ESP32 / MQTT Simulator', 'Node.js', 'Express.js', 'SQLite/MySQL', 'Recharts'],
      learning_outcomes: [
        'Design reliable telemetry ingestion APIs with payload validation',
        'Aggregate time-window averages in SQL',
        'Build threshold alert rules without false positives',
      ],
      main_features: [
        'Sensor simulator script publishing JSON telemetry',
        'Live room-by-room environmental trend charts',
        'Configurable threshold alert log',
      ],
      task_checklist: [
        'Define JSON telemetry payload schema and timestamp format',
        'Build sensor simulator script sending readings every 5 seconds',
        'Create Express ingestion endpoint with strict range validation',
        'Store readings in indexed SQL table and query hourly averages',
        'Build Recharts time-series dashboard with room selector',
        'Implement alert threshold trigger and acknowledgement flow',
        'Document hardware pinout / simulator usage on GitHub',
      ],
      target_careers: ['Cloud Engineer', 'Full Stack Developer', 'Backend Developer'],
    },
    {
      title: 'Offline-First Student Study & Habit Companion',
      category: 'Mobile Development',
      difficulty: 'Beginner',
      estimated_duration: '2 weeks',
      description: 'Build a mobile-first React / React Native study planner with Pomodoro timers, local SQLite persistence, and weekly consistency analytics.',
      required_skills: ['JavaScript', 'React', 'React Native', 'TypeScript', 'Mobile UI', 'REST APIs'],
      technologies: ['React Native / Expo', 'TypeScript', 'SQLite', 'Tailwind / NativeWind'],
      learning_outcomes: [
        'Structure thumb-friendly mobile tab navigation',
        'Persist tasks offline and sync cleanly when online',
        'Build responsive touch targets >= 44px',
      ],
      main_features: [
        'Daily focus timer and subject task queue',
        'Offline local storage persistence',
        'Weekly study hours bar summary',
      ],
      task_checklist: [
        'Design 3 core mobile screens (Today, Focus Timer, Stats)',
        'Implement local storage / SQLite task persistence',
        'Build reliable countdown timer handling background state',
        'Add subject tags and weekly hours aggregation',
        'Test touch layouts across 390px mobile viewport',
        'Connect optional cloud sync API endpoint',
        'Publish screenshots and setup guide to GitHub',
      ],
      target_careers: ['Mobile App Developer', 'Frontend Developer', 'Full Stack Developer'],
    },
    {
      title: 'Design-System Component Library & Accessibility Kit',
      category: 'Web Development',
      difficulty: 'Intermediate',
      estimated_duration: '2 weeks',
      description: 'Create a reusable, keyboard-accessible React + Tailwind UI component library with documented states, unit tests, and WCAG contrast verification.',
      required_skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Accessibility', 'Responsive Design', 'Git'],
      technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Playwright'],
      learning_outcomes: [
        'Implement WAI-ARIA keyboard navigation for modals, tabs, and menus',
        'Build composable component APIs with strict TypeScript props',
        'Automate accessibility and visual regression checks',
      ],
      main_features: [
        'Interactive component playground with state toggles',
        'Keyboard-navigable Dialog, Tabs, Select, and Toast',
        'WCAG AA contrast verification checklist',
      ],
      task_checklist: [
        'Define design tokens for spacing, typography, and colors',
        'Build Button, Input, Select, and Modal with full focus trapping',
        'Implement keyboard arrow navigation on Tabs and Dropdowns',
        'Add loading, disabled, and error validation states to all inputs',
        'Write interactive documentation stories for each component',
        'Verify screen-reader labels and tab order in browser',
        'Publish package build setup and docs to GitHub',
      ],
      target_careers: ['Frontend Developer', 'Full Stack Developer'],
    },
    {
      title: 'Scalable Rate-Limited URL & Analytics Service',
      category: 'Web Development',
      difficulty: 'Intermediate',
      estimated_duration: '2 weeks',
      description: 'Build a production-minded backend service that generates short links, enforces sliding-window rate limits, and tracks referrer & device analytics.',
      required_skills: ['Node.js', 'Express.js', 'REST APIs', 'SQL', 'Database Design', 'Authentication', 'Git'],
      technologies: ['Node.js', 'Express.js', 'MySQL', 'TypeScript', 'JWT'],
      learning_outcomes: [
        'Implement collision-safe short-code generation and URL validation',
        'Enforce sliding-window rate limiting per IP/user',
        'Optimize SQL indexing for fast redirect lookups',
      ],
      main_features: [
        'Authenticated link creation with custom aliases',
        'Safe URL validation blocking javascript:/data: schemes',
        'Click timeline & referrer breakdown API',
      ],
      task_checklist: [
        'Design normalized schema for links and click events',
        'Implement URL scheme validation and alias uniqueness checks',
        'Build sliding-window rate limiter middleware',
        'Create redirect endpoint logging anonymized referrer data',
        'Add authenticated analytics summary endpoint',
        'Write unit tests for short-code encoding and rate limiting',
        'Benchmark response latency and document API in README',
      ],
      target_careers: ['Backend Developer', 'Full Stack Developer', 'Cloud Engineer'],
    },
    {
      title: 'Zero-Downtime Automated Release & Telemetry Lab',
      category: 'Cloud Computing',
      difficulty: 'Advanced',
      estimated_duration: '3 weeks',
      description: 'Architect an end-to-end DevOps workflow combining automated container builds, health-checked rolling updates, and Prometheus-style metrics alerts.',
      required_skills: ['Linux', 'Docker', 'CI/CD', 'Monitoring', 'Cloud Computing', 'Scripting', 'Git'],
      technologies: ['Docker', 'GitHub Actions', 'Bash', 'Prometheus', 'Grafana'],
      learning_outcomes: [
        'Automate build-test-scan-push pipelines on every commit',
        'Expose structured application metrics and latency histograms',
        'Configure rollback triggers on failed health checks',
      ],
      main_features: [
        'CI security scan & test gate',
        'Rolling deployment script with health-check rollback',
        'Latency & error-rate dashboard template',
      ],
      task_checklist: [
        'Instrument sample web app with /metrics and /healthz endpoints',
        'Write GitHub Actions CI pipeline building and testing container',
        'Add automated rollback script triggered if /healthz returns non-200',
        'Configure Prometheus scrape target and Grafana alert rule',
        'Simulate an error spike and verify alert & rollback behavior',
        'Document architecture diagram and runbook in GitHub',
      ],
      target_careers: ['DevOps Engineer', 'Cloud Engineer'],
    },
  ];

  const insertProject = db.prepare(`
    INSERT INTO projects (
      title, category, difficulty, estimated_duration, description,
      required_skills_json, technologies_json, learning_outcomes_json,
      main_features_json, task_checklist_json, target_careers_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertSkill = db.prepare('INSERT OR IGNORE INTO skills (name, category) VALUES (?, ?)');
  const getSkill = db.prepare('SELECT id FROM skills WHERE name = ?');
  const insertProjSkill = db.prepare('INSERT INTO project_skills (project_id, skill_id) VALUES (?, ?)');

  for (const p of projects) {
    const res = insertProject.run(
      p.title,
      p.category,
      p.difficulty,
      p.estimated_duration,
      p.description,
      JSON.stringify(p.required_skills),
      JSON.stringify(p.technologies),
      JSON.stringify(p.learning_outcomes),
      JSON.stringify(p.main_features),
      JSON.stringify(p.task_checklist),
      JSON.stringify(p.target_careers)
    );
    const projectId = Number(res.lastInsertRowid);
    for (const s of p.required_skills) {
      insertSkill.run(s, p.category);
      const skillRow = getSkill.get(s) as { id: number };
      insertProjSkill.run(projectId, skillRow.id);
    }
  }
}

function seedDemoStudentIfEmpty(): void {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get('demo@devora.dev') as { id: number } | undefined;
  if (existing) return;

  const passwordHash = bcrypt.hashSync('DevoraDemo2026!', 10);
  const userRes = db
    .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run('Aarav Sharma', 'demo@devora.dev', passwordHash);
  const userId = Number(userRes.lastInsertRowid);

  const aimlCareer = db.prepare("SELECT id, title FROM careers WHERE slug = 'ai-ml-engineer'").get() as
    | { id: number; title: string }
    | undefined;

  db.prepare(`
    INSERT INTO student_profiles (
      user_id, full_name, education_level, degree, branch, academic_year,
      existing_skills_json, interests_json, programming_experience,
      preferred_roles_json, weekly_hours, target_timeline_weeks,
      career_goal, selected_career_id, onboarding_completed
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    'Aarav Sharma',
    'Undergraduate',
    'B.Tech',
    'Computer Science & Engineering',
    '2nd Year',
    JSON.stringify(['Python', 'Basic Mathematics', 'HTML', 'CSS', 'Git']),
    JSON.stringify(['Artificial Intelligence', 'Problem Solving', 'Backend Systems']),
    'Beginner',
    JSON.stringify(['AI/ML Engineer', 'Data Scientist']),
    10,
    12,
    'Become an industry-ready AI/ML Engineer by building practical end-to-end projects',
    aimlCareer?.id ?? 4,
    1
  );

  // Seed 1 initial active project build for the demo student so Dashboard & Workspace look alive immediately
  const mlProject = db
    .prepare("SELECT id, task_checklist_json FROM projects WHERE title = 'AI-Powered Student Performance Predictor'")
    .get() as { id: number; task_checklist_json: string } | undefined;

  if (mlProject) {
    const tasks = JSON.parse(mlProject.task_checklist_json) as string[];
    const spRes = db
      .prepare('INSERT INTO student_projects (user_id, project_id, status, completion_percentage) VALUES (?, ?, ?, ?)')
      .run(userId, mlProject.id, 'active', Math.round((2 / tasks.length) * 100));
    const spId = Number(spRes.lastInsertRowid);

    const insertTask = db.prepare(
      'INSERT INTO project_tasks (student_project_id, step_order, task_title, is_completed, completed_at) VALUES (?, ?, ?, ?, ?)'
    );
    tasks.forEach((title, idx) => {
      const done = idx < 2 ? 1 : 0;
      insertTask.run(spId, idx + 1, title, done, done ? new Date().toISOString() : null);
    });
  }

  // Seed 1 completed portfolio project so Portfolio Showcase is immediately demonstrable
  db.prepare(`
    INSERT INTO portfolio_projects (
      user_id, student_project_id, title, description,
      technologies_json, skills_demonstrated_json,
      challenges_faced, what_learned, github_url, live_demo_url, completion_date
    ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    'Campus Study Planner CLI & CSV Tracker',
    'Built a Python command-line utility that schedules weekly exam revision blocks and exports study logs to structured CSV files.',
    JSON.stringify(['Python', 'CSV', 'Git']),
    JSON.stringify(['Python', 'Problem Solving', 'File I/O']),
    'Handling invalid date ranges and overlapping study sessions gracefully without crashing.',
    'Learned modular Python function decomposition, input validation, and clean Git commit workflows.',
    'https://github.com/demo-student/campus-study-planner',
    '',
    '2026-10-18'
  );
}
