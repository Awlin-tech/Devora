import { sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assessmentQuestions,
  assessments,
  careers,
  projects,
} from './schema.ts';

const CAREERS_SEED = [
  {
    title: 'Full Stack Developer',
    slug: 'full-stack-developer',
    shortDescription:
      'Design and build complete web applications across interactive frontends, backend APIs, and relational databases.',
    overview:
      'Full Stack Developers bridge user experience and server architecture. They turn product ideas into responsive interfaces backed by secure REST APIs, authentication, and reliable databases.',
    difficultyLevel: 'Intermediate',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Express.js', 'REST APIs', 'SQL', 'Git'],
    popularTechnologies: ['React', 'TypeScript', 'Node.js', 'Express.js', 'PostgreSQL', 'Tailwind CSS'],
    responsibilities: [
      'Build responsive component-based user interfaces',
      'Design RESTful API endpoints and server validation',
      'Model relational database schemas and queries',
      'Deploy, test, and maintain end-to-end applications',
    ],
    beginnerProjectExamples: [
      'Student Expense & Budget Tracker',
      'Campus Study Room Booking Platform',
      'API-Powered Job Application Tracker',
    ],
    averageTimelineWeeks: 16,
  },
  {
    title: 'Frontend Developer',
    slug: 'frontend-developer',
    shortDescription: 'Craft accessible, high-performance user interfaces and interactive browser experiences.',
    overview:
      'Frontend Developers translate design systems and product requirements into fast, accessible web interfaces with clean state management and responsive layouts.',
    difficultyLevel: 'Beginner-Friendly',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Responsive Design', 'Accessibility', 'Git'],
    popularTechnologies: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'REST APIs'],
    responsibilities: [
      'Implement responsive UI components across desktop and mobile',
      'Manage client-side routing, forms, and API state',
      'Ensure WCAG accessibility and fast rendering performance',
      'Collaborate closely with backend APIs and designers',
    ],
    beginnerProjectExamples: [
      'Interactive Algorithm Visualizer',
      'Markdown Knowledge Base App',
      'Responsive Developer Portfolio Builder',
    ],
    averageTimelineWeeks: 12,
  },
  {
    title: 'Backend Developer',
    slug: 'backend-developer',
    shortDescription: 'Architect scalable APIs, authentication systems, business logic, and data storage layers.',
    overview:
      'Backend Developers power the core logic behind web and mobile software, ensuring security, data integrity, and reliable API performance under load.',
    difficultyLevel: 'Intermediate',
    requiredSkills: ['Node.js', 'Python', 'REST APIs', 'SQL', 'Database Design', 'Authentication', 'Git'],
    popularTechnologies: ['Node.js', 'Express.js', 'PostgreSQL', 'Drizzle ORM', 'Firebase Auth', 'Docker'],
    responsibilities: [
      'Design clean API contracts and error handling',
      'Implement token verification, access control, and authorization rules',
      'Optimize SQL schemas, indexes, and relational queries',
      'Write automated integration tests for server endpoints',
    ],
    beginnerProjectExamples: [
      'URL Shortener with Click Analytics',
      'Rate-Limited API Gateway',
      'Role-Based Library Management API',
    ],
    averageTimelineWeeks: 14,
  },
  {
    title: 'AI/ML Engineer',
    slug: 'ai-ml-engineer',
    shortDescription: 'Build, train, evaluate, and deploy machine learning models and intelligent AI-driven features.',
    overview:
      'AI/ML Engineers combine software engineering with applied statistics and machine learning to solve real prediction, NLP, and recommendation problems.',
    difficultyLevel: 'Intermediate',
    requiredSkills: [
      'Python',
      'Mathematics',
      'Statistics',
      'Data Analysis',
      'NumPy & Pandas',
      'Machine Learning',
      'Model Evaluation',
      'Git',
    ],
    popularTechnologies: ['Python', 'Scikit-learn', 'PyTorch', 'Pandas', 'NumPy', 'FastAPI'],
    responsibilities: [
      'Clean, explore, and engineer features from raw datasets',
      'Train, validate, and tune machine learning models',
      'Evaluate accuracy, precision, recall, and overfitting',
      'Package models into APIs or interactive web applications',
    ],
    beginnerProjectExamples: [
      'AI-Powered Student Performance Predictor',
      'Resume Skill Matcher using NLP',
      'Campus Energy Demand Forecaster',
    ],
    averageTimelineWeeks: 16,
  },
  {
    title: 'Data Scientist',
    slug: 'data-scientist',
    shortDescription: 'Extract actionable patterns from complex datasets using statistical modeling and experimentation.',
    overview:
      'Data Scientists formulate hypotheses, run statistical analyses, and build predictive models that guide product and engineering decisions.',
    difficultyLevel: 'Intermediate',
    requiredSkills: ['Python', 'Statistics', 'Linear Algebra', 'Data Analysis', 'SQL', 'Machine Learning', 'Data Visualization'],
    popularTechnologies: ['Python', 'Pandas', 'Scikit-learn', 'Jupyter', 'SQL', 'Matplotlib'],
    responsibilities: [
      'Explore noisy datasets and design statistical experiments',
      'Build predictive classification and regression pipelines',
      'Communicate findings clearly through visual storytelling',
      'Collaborate with product teams to define measurable metrics',
    ],
    beginnerProjectExamples: [
      'Customer Churn Statistical Study',
      'Movie Recommendation Engine',
      'Public Transit Delay Analyzer',
    ],
    averageTimelineWeeks: 16,
  },
  {
    title: 'Data Analyst',
    slug: 'data-analyst',
    shortDescription: 'Transform raw operational data into clear dashboards, SQL reports, and business insights.',
    overview:
      'Data Analysts bridge raw databases and decision makers by writing clean SQL queries, auditing data quality, and building executive dashboards.',
    difficultyLevel: 'Beginner-Friendly',
    requiredSkills: ['SQL', 'Data Analysis', 'Spreadsheets', 'Statistics', 'Data Visualization', 'Python'],
    popularTechnologies: ['SQL', 'PostgreSQL', 'Python', 'Pandas', 'Power BI', 'Excel'],
    responsibilities: [
      'Write analytical SQL queries across relational tables',
      'Clean, normalize, and validate recurring data exports',
      'Design KPI dashboards and trend visualizations',
      'Present clear recommendations backed by historical evidence',
    ],
    beginnerProjectExamples: [
      'E-Commerce Sales Cohort Dashboard',
      'Hospital Wait-Time SQL Analysis',
      'Student Placement Trends Explorer',
    ],
    averageTimelineWeeks: 10,
  },
  {
    title: 'Cybersecurity Analyst',
    slug: 'cybersecurity-analyst',
    shortDescription:
      'Protect applications, networks, and data through threat modeling, vulnerability testing, and monitoring.',
    overview:
      'Cybersecurity Analysts identify security weaknesses before attackers can exploit them, hardening web apps, APIs, and infrastructure.',
    difficultyLevel: 'Intermediate',
    requiredSkills: ['Networking', 'Linux', 'Cybersecurity', 'Web Security', 'Python', 'Incident Analysis'],
    popularTechnologies: ['Linux', 'Wireshark', 'Nmap', 'OWASP ZAP', 'Python', 'Burp Suite'],
    responsibilities: [
      'Audit web applications against OWASP Top 10 risks',
      'Analyze network packets, logs, and suspicious traffic',
      'Implement secure authentication and access controls',
      'Document vulnerabilities with practical remediation steps',
    ],
    beginnerProjectExamples: [
      'HTTP Security Header & Vulnerability Scanner',
      'Password Strength & Breach Auditor',
      'Log Anomaly Intrusion Detector',
    ],
    averageTimelineWeeks: 14,
  },
  {
    title: 'Cloud Engineer',
    slug: 'cloud-engineer',
    shortDescription: 'Design, provision, and operate resilient cloud infrastructure, containers, and managed services.',
    overview:
      'Cloud Engineers architect reliable cloud environments using Infrastructure-as-Code, containerization, networking, and automated monitoring.',
    difficultyLevel: 'Intermediate',
    requiredSkills: ['Linux', 'Networking', 'Cloud Computing', 'Docker', 'Terraform', 'Security Fundamentals'],
    popularTechnologies: ['GCP / AWS', 'Docker', 'Terraform', 'Linux', 'Nginx', 'GitHub Actions'],
    responsibilities: [
      'Provision compute, storage, and managed databases securely',
      'Containerize applications and configure reverse proxies',
      'Define Infrastructure-as-Code templates for repeatable deploys',
      'Monitor cost, uptime, and automated backups',
    ],
    beginnerProjectExamples: [
      'Containerized Multi-Tier Web Stack',
      'Automated Cloud Storage Static Site + CDN Pipeline',
      'Cloud Cost & Resource Monitor',
    ],
    averageTimelineWeeks: 14,
  },
  {
    title: 'DevOps Engineer',
    slug: 'devops-engineer',
    shortDescription: 'Automate CI/CD build pipelines, container orchestration, observability, and reliable deployments.',
    overview:
      'DevOps Engineers eliminate manual release bottlenecks by building automated test pipelines, container deployments, and production health alerting.',
    difficultyLevel: 'Advanced',
    requiredSkills: ['Linux', 'Git', 'Docker', 'CI/CD', 'Scripting', 'Cloud Computing', 'Monitoring'],
    popularTechnologies: ['Docker', 'GitHub Actions', 'Kubernetes', 'Linux', 'Bash', 'Prometheus'],
    responsibilities: [
      'Build automated CI/CD pipelines for testing and releases',
      'Manage containerized services and zero-downtime rollouts',
      'Instrument logs, metrics, and health-check alerts',
      'Standardize local-to-production developer environments',
    ],
    beginnerProjectExamples: [
      'Automated CI/CD Pipeline with Docker',
      'Zero-Downtime Blue/Green Deploy Script',
      'Service Uptime & Latency Monitor',
    ],
    averageTimelineWeeks: 16,
  },
  {
    title: 'Mobile App Developer',
    slug: 'mobile-app-developer',
    shortDescription: 'Build responsive cross-platform or native mobile applications with offline support and clean UX.',
    overview:
      'Mobile App Developers create intuitive smartphone experiences that integrate with REST APIs, local device storage, and smooth touch navigation.',
    difficultyLevel: 'Beginner-Friendly',
    requiredSkills: ['JavaScript', 'React Native', 'TypeScript', 'REST APIs', 'Mobile UI', 'Git'],
    popularTechnologies: ['React Native', 'Expo', 'TypeScript', 'Flutter', 'SQLite'],
    responsibilities: [
      'Design thumb-friendly mobile navigation and screen layouts',
      'Connect mobile apps to backend REST APIs and auth flows',
      'Persist offline state safely on mobile devices',
      'Profile frame rates, memory, and bundle size',
    ],
    beginnerProjectExamples: [
      'Offline-First Habit & Study Tracker',
      'Campus Bus Live Schedule App',
      'Expense Splitter Mobile App',
    ],
    averageTimelineWeeks: 12,
  },
];

const QUESTIONS_SEED = [
  {
    category: 'Programming',
    questionText: 'What is the primary advantage of breaking a large program into pure, single-responsibility functions?',
    options: [
      'It eliminates the need for version control',
      'It improves testability, reuse, and isolates side effects',
      'It automatically converts dynamic types to static types',
      'It doubles CPU clock speed during execution',
    ],
    correctOptionIndex: 1,
    difficulty: 'Beginner',
  },
  {
    category: 'Programming',
    questionText: 'In asynchronous JavaScript, what does `await` pause?',
    options: [
      'The entire browser tab UI thread',
      'Execution inside the current async function until the Promise settles',
      'All Node.js server requests across every user',
      'Garbage collection of local variables',
    ],
    correctOptionIndex: 1,
    difficulty: 'Intermediate',
  },
  {
    category: 'Data Structures and Algorithms',
    questionText: 'What is the average-case time complexity of looking up a key in a well-distributed hash map?',
    options: ['O(n)', 'O(log n)', 'O(1)', 'O(n log n)'],
    correctOptionIndex: 2,
    difficulty: 'Beginner',
  },
  {
    category: 'Data Structures and Algorithms',
    questionText: 'Which data structure processes elements in First-In, First-Out (FIFO) order, ideal for breadth-first search?',
    options: ['Stack', 'Queue', 'Binary Search Tree', 'Min-Heap'],
    correctOptionIndex: 1,
    difficulty: 'Beginner',
  },
  {
    category: 'Web Development',
    questionText: 'Which HTTP status code properly indicates that a new resource was successfully created by a POST request?',
    options: ['200 OK', '201 Created', '304 Not Modified', '422 Unprocessable Entity'],
    correctOptionIndex: 1,
    difficulty: 'Beginner',
  },
  {
    category: 'Web Development',
    questionText: 'In React, why should list items have a stable, unique `key` prop instead of using array indices when items reorder?',
    options: [
      'React uses stable keys to match DOM/component state accurately across renders',
      'It is required for CSS Flexbox to align items',
      'Without keys, Vite fails to compile TypeScript',
      'Array indices are rejected by JSON.stringify',
    ],
    correctOptionIndex: 0,
    difficulty: 'Intermediate',
  },
  {
    category: 'Database Management',
    questionText: 'Why are parameterized SQL queries (prepared statements) mandatory when handling user input?',
    options: [
      'They compress database disk files by 90%',
      'They separate SQL syntax from user values to prevent SQL injection',
      'They remove the need for primary keys',
      'They automatically replicate tables across regions',
    ],
    correctOptionIndex: 1,
    difficulty: 'Beginner',
  },
  {
    category: 'Database Management',
    questionText: 'What is the purpose of a FOREIGN KEY constraint in a relational database?',
    options: [
      'To encrypt columns using AES-256',
      'To enforce referential integrity between a child row and a parent table row',
      'To sort query results alphabetically by default',
      'To allow duplicate NULL values in a primary key',
    ],
    correctOptionIndex: 1,
    difficulty: 'Intermediate',
  },
  {
    category: 'Mathematics',
    questionText: 'If two events A and B are independent with P(A) = 0.5 and P(B) = 0.4, what is P(A and B)?',
    options: ['0.90', '0.20', '0.10', '0.45'],
    correctOptionIndex: 1,
    difficulty: 'Beginner',
  },
  {
    category: 'Mathematics',
    questionText: 'In linear algebra, which operation measures how aligned two feature vectors are and is central to neural network layers?',
    options: ['Cross product in 2D', 'Dot product', 'Matrix determinant', 'Modulo arithmetic'],
    correctOptionIndex: 1,
    difficulty: 'Intermediate',
  },
  {
    category: 'Artificial Intelligence and Machine Learning',
    questionText: 'Why do we split a dataset into training and test sets before evaluating a machine learning model?',
    options: [
      'To measure how well the model generalizes to unseen data and detect overfitting',
      'Because Python arrays cannot store more than 1,000 rows',
      'To convert regression labels into images',
      'To avoid normalizing numerical features',
    ],
    correctOptionIndex: 0,
    difficulty: 'Beginner',
  },
  {
    category: 'Artificial Intelligence and Machine Learning',
    questionText: 'When classifying a rare disease (1% positive cases), why is raw accuracy misleading compared to Precision and Recall?',
    options: [
      'Accuracy ignores execution speed',
      'A model predicting "negative" for every patient gets 99% accuracy while missing all positive cases',
      'Recall only applies to linear regression',
      'Precision requires unsupervised clustering',
    ],
    correctOptionIndex: 1,
    difficulty: 'Intermediate',
  },
  {
    category: 'Cybersecurity',
    questionText: 'Why should passwords always be hashed with a slow salted algorithm like bcrypt before storing them?',
    options: [
      'So admins can decrypt and email passwords back to users',
      'So leaked database hashes resist rainbow tables and brute-force guessing',
      'To make JWT tokens shorter',
      'To enable HTTP caching of login forms',
    ],
    correctOptionIndex: 1,
    difficulty: 'Beginner',
  },
  {
    category: 'Cybersecurity',
    questionText: 'What vulnerability occurs when an attacker injects executable `<script>` markup into a page rendered for other users?',
    options: ['Cross-Site Scripting (XSS)', 'DNS Cache Poisoning', 'Buffer Overflow in TCP', 'ARP Spoofing'],
    correctOptionIndex: 0,
    difficulty: 'Beginner',
  },
];

const PROJECTS_SEED = [
  {
    title: 'AI-Powered Student Performance Predictor',
    category: 'Machine Learning',
    difficulty: 'Beginner',
    estimatedDuration: '2 weeks',
    description:
      'Build a supervised machine learning pipeline that predicts student exam readiness from study habits, attendance, and practice scores, paired with clear feature-importance charts.',
    requiredSkills: ['Python', 'Statistics', 'Data Analysis', 'NumPy & Pandas', 'Machine Learning', 'Model Evaluation'],
    technologies: ['Python', 'Pandas', 'Scikit-learn', 'Matplotlib', 'FastAPI'],
    learningOutcomes: [
      'Perform exploratory data analysis and handle missing values',
      'Split datasets cleanly into train/validation/test sets',
      'Train and compare Linear Regression and Random Forest models',
      'Evaluate RMSE, MAE, and R-squared metrics honestly',
    ],
    mainFeatures: [
      'Dataset cleaning notebook with outlier checks',
      'Model training and evaluation comparison script',
      'Interactive prediction endpoint for new student inputs',
    ],
    taskChecklist: [
      'Understand the problem statement and target prediction metric',
      'Find or prepare a clean student academic dataset (CSV)',
      'Explore distributions and correlations using Pandas',
      'Clean missing values and encode categorical columns',
      'Learn Scikit-learn train_test_split and preprocessing pipelines',
      'Train baseline Linear Regression and Random Forest models',
      'Evaluate both models using MAE, RMSE, and cross-validation',
      'Document methodology, limitations, and push code to GitHub',
    ],
    targetCareers: ['AI/ML Engineer', 'Data Scientist', 'Data Analyst'],
  },
  {
    title: 'Full-Stack Campus Issue & Resource Tracker',
    category: 'Web Development',
    difficulty: 'Beginner',
    estimatedDuration: '3 weeks',
    description:
      'Create a responsive full-stack web app where students report campus lab issues, upvote priorities, and track resolution status backed by a relational SQL database.',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Express.js', 'REST APIs', 'SQL', 'Git'],
    technologies: ['React', 'Tailwind CSS', 'Node.js', 'Express.js', 'PostgreSQL', 'Firebase Auth'],
    learningOutcomes: [
      'Build modular React components with client-side routing',
      'Design RESTful CRUD routes with Express and input validation',
      'Connect relational tables with foreign keys in SQL',
      'Implement token-verified authentication end-to-end',
    ],
    mainFeatures: [
      'Student login and role-guarded issue submission',
      'Status filtering (Open, In Progress, Resolved)',
      'Persistent relational SQL storage and dashboard counts',
    ],
    taskChecklist: [
      'Design database tables for users, issues, and status logs',
      'Set up Express server and parameterized SQL queries',
      'Implement token verification and ownership authorization',
      'Build React dashboard and issue submission form with validation',
      'Add category and status filters connected to API query params',
      'Wire status transition buttons and optimistic UI feedback',
      'Test authentication guards and error states',
      'Write a clear README with architecture diagram and push to GitHub',
    ],
    targetCareers: ['Full Stack Developer', 'Frontend Developer', 'Backend Developer'],
  },
  {
    title: 'Resume-to-Job Semantic Skill Gap Analyzer',
    category: 'Artificial Intelligence',
    difficulty: 'Intermediate',
    estimatedDuration: '3 weeks',
    description:
      'Develop an NLP-powered tool that extracts skills from a resume, compares them against target job descriptions, and highlights ranked learning gaps.',
    requiredSkills: ['Python', 'NLP', 'REST APIs', 'React', 'Model Evaluation', 'Git'],
    technologies: ['Python', 'FastAPI', 'Transformers / Embeddings', 'React', 'PostgreSQL'],
    learningOutcomes: [
      'Parse structured text from PDFs and job descriptions',
      'Compute cosine similarity over skill embeddings',
      'Design clean JSON schemas for structured AI outputs',
    ],
    mainFeatures: [
      'Side-by-side resume vs job description comparison',
      'Ranked missing skill breakdown with priority score',
      'Exportable study action checklist',
    ],
    taskChecklist: [
      'Define skill taxonomy and target JSON output contract',
      'Build PDF/text extraction parser on the backend',
      'Implement keyword + embedding similarity matching',
      'Create REST endpoint returning matched and missing skills',
      'Build clean comparison UI with interactive gap filters',
      'Add unit tests for skill normalization and scoring',
      'Handle malformed uploads and empty inputs gracefully',
      'Document setup instructions and publish to GitHub',
    ],
    targetCareers: ['AI/ML Engineer', 'Full Stack Developer', 'Data Scientist'],
  },
  {
    title: 'Interactive SQL & Cohort Retention Explorer',
    category: 'Data Science',
    difficulty: 'Beginner',
    estimatedDuration: '2 weeks',
    description:
      'Analyze synthetic e-commerce order logs using SQL window functions and visualize monthly retention cohorts and revenue drivers.',
    requiredSkills: ['SQL', 'Data Analysis', 'Statistics', 'Data Visualization', 'Python'],
    technologies: ['PostgreSQL', 'Python', 'Pandas', 'Recharts / Matplotlib'],
    learningOutcomes: [
      'Write SQL CTEs and window functions for cohort grouping',
      'Compute retention matrices without double counting',
      'Communicate actionable insights with clean charts',
    ],
    mainFeatures: [
      'Cohort retention heatmap table',
      'Top product category margin breakdown',
      'Date-range filtering and CSV export',
    ],
    taskChecklist: [
      'Inspect raw orders, users, and products tables',
      'Write SQL queries to clean duplicate or cancelled orders',
      'Build first-purchase cohort grouping using SQL CTEs',
      'Verify retention percentages against manual sample checks',
      'Create visual charts showing 30/60/90-day drop-off',
      'Summarize top 3 retention insights in plain English',
      'Package SQL scripts and reproducible notebook in GitHub',
    ],
    targetCareers: ['Data Analyst', 'Data Scientist', 'Backend Developer'],
  },
  {
    title: 'Web App Security Header & Auth Auditor',
    category: 'Cybersecurity',
    difficulty: 'Intermediate',
    estimatedDuration: '2 weeks',
    description:
      'Build a defensive CLI and web dashboard that inspects target endpoints for missing HTTP security headers, weak TLS/cookie flags, and common OWASP misconfigurations.',
    requiredSkills: ['Cybersecurity', 'Networking', 'Python', 'Web Security', 'Linux'],
    technologies: ['Python', 'Requests', 'React', 'Express.js', 'OWASP Checklist'],
    learningOutcomes: [
      'Understand CSP, HSTS, SameSite cookies, and CORS headers',
      'Validate URLs safely to prevent SSRF during outbound checks',
      'Produce clear remediation guidance per finding',
    ],
    mainFeatures: [
      'Automated HTTP header & cookie attribute inspector',
      'Severity-sorted remediation checklist',
      'SSRF-safe URL allowlist validation',
    ],
    taskChecklist: [
      'Study OWASP Top 10 and HTTP security header standards',
      'Implement URL validation blocking private/loopback IPs',
      'Write header & cookie inspection checks in Python/Node',
      'Map each missing header to a concrete remediation snippet',
      'Build clean audit report UI with filterable findings',
      'Test against local sample apps with intentionally weak headers',
      'Document responsible usage policy and push to GitHub',
    ],
    targetCareers: ['Cybersecurity Analyst', 'Backend Developer', 'Cloud Engineer'],
  },
  {
    title: 'Containerized CI/CD Microservice Starter',
    category: 'Cloud Computing',
    difficulty: 'Intermediate',
    estimatedDuration: '2 weeks',
    description:
      'Containerize a Node.js API and database stack with Docker Compose, automated GitHub Actions tests, and health-check monitoring.',
    requiredSkills: ['Docker', 'Linux', 'CI/CD', 'Git', 'Cloud Computing', 'Networking'],
    technologies: ['Docker', 'GitHub Actions', 'Nginx', 'Node.js', 'PostgreSQL'],
    learningOutcomes: [
      'Write multi-stage Dockerfiles for lean production images',
      'Configure automated lint, test, and build workflows in CI',
      'Expose health endpoints and graceful shutdown hooks',
    ],
    mainFeatures: [
      'Multi-container Docker Compose dev & prod configs',
      'Automated GitHub Actions CI test pipeline',
      'Nginx reverse proxy with health-check routing',
    ],
    taskChecklist: [
      'Create a minimal Node.js API with /health and DB ping route',
      'Write a multi-stage Dockerfile with non-root user',
      'Configure Docker Compose with persisted database volume',
      'Add Nginx reverse proxy routing /api requests cleanly',
      'Set up GitHub Actions workflow running tests on pull requests',
      'Simulate container restart and verify data persistence',
      'Write deployment runbook in README and push to GitHub',
    ],
    targetCareers: ['Cloud Engineer', 'DevOps Engineer', 'Backend Developer'],
  },
  {
    title: 'Autonomous Line-Following & Obstacle Bot Simulator',
    category: 'Robotics',
    difficulty: 'Beginner',
    estimatedDuration: '2 weeks',
    description:
      'Simulate a PID-controlled two-wheel robot navigating curved tracks and avoiding dynamic obstacles in Python or browser canvas.',
    requiredSkills: ['Python', 'Mathematics', 'Control Loops', 'Algorithms'],
    technologies: ['Python', 'Pygame / HTML5 Canvas', 'PID Control', 'NumPy'],
    learningOutcomes: [
      'Implement a discrete Proportional-Integral-Derivative (PID) controller',
      'Model sensor noise and steering kinematics',
      'Tune Kp, Ki, Kd parameters empirically',
    ],
    mainFeatures: [
      'Live PID gain sliders and error trace graph',
      'Custom track builder with sharp turns',
      'Obstacle detection stop-and-reroute state machine',
    ],
    taskChecklist: [
      'Model robot position, heading angle, and differential wheel speed',
      'Implement virtual IR line sensors reading track contrast',
      'Write PID error calculation loop (P, I, D terms)',
      'Add real-time cross-track error plot to observe oscillation',
      'Add ultrasonic distance sensor obstacle avoidance state',
      'Benchmark lap time across 3 track difficulty layouts',
      'Record demo clip and document PID tuning notes on GitHub',
    ],
    targetCareers: ['AI/ML Engineer', 'Backend Developer'],
  },
  {
    title: 'Smart Campus Air Quality IoT Telemetry Hub',
    category: 'Internet of Things',
    difficulty: 'Intermediate',
    estimatedDuration: '3 weeks',
    description:
      'Ingest simulated or ESP32 MQTT sensor readings (temperature, CO2, PM2.5), store time-series aggregates, and trigger threshold alerts.',
    requiredSkills: ['Node.js', 'REST APIs', 'SQL', 'Networking', 'Data Visualization'],
    technologies: ['ESP32 / MQTT Simulator', 'Node.js', 'Express.js', 'PostgreSQL', 'Recharts'],
    learningOutcomes: [
      'Design reliable telemetry ingestion APIs with payload validation',
      'Aggregate time-window averages in SQL',
      'Build threshold alert rules without false positives',
    ],
    mainFeatures: [
      'Sensor simulator script publishing JSON telemetry',
      'Live room-by-room environmental trend charts',
      'Configurable threshold alert log',
    ],
    taskChecklist: [
      'Define JSON telemetry payload schema and timestamp format',
      'Build sensor simulator script sending readings every 5 seconds',
      'Create Express ingestion endpoint with strict range validation',
      'Store readings in indexed SQL table and query hourly averages',
      'Build Recharts time-series dashboard with room selector',
      'Implement alert threshold trigger and acknowledgement flow',
      'Document hardware pinout / simulator usage on GitHub',
    ],
    targetCareers: ['Cloud Engineer', 'Full Stack Developer', 'Backend Developer'],
  },
  {
    title: 'Offline-First Student Study & Habit Companion',
    category: 'Mobile Development',
    difficulty: 'Beginner',
    estimatedDuration: '2 weeks',
    description:
      'Build a mobile-first React / React Native study planner with Pomodoro timers, local persistence, and weekly consistency analytics.',
    requiredSkills: ['JavaScript', 'React', 'React Native', 'TypeScript', 'Mobile UI', 'REST APIs'],
    technologies: ['React Native / Expo', 'TypeScript', 'SQLite', 'Tailwind / NativeWind'],
    learningOutcomes: [
      'Structure thumb-friendly mobile tab navigation',
      'Persist tasks offline and sync cleanly when online',
      'Build responsive touch targets >= 44px',
    ],
    mainFeatures: [
      'Daily focus timer and subject task queue',
      'Offline local storage persistence',
      'Weekly study hours bar summary',
    ],
    taskChecklist: [
      'Design 3 core mobile screens (Today, Focus Timer, Stats)',
      'Implement local task persistence',
      'Build reliable countdown timer handling background state',
      'Add subject tags and weekly hours aggregation',
      'Test touch layouts across 390px mobile viewport',
      'Connect optional cloud sync API endpoint',
      'Publish screenshots and setup guide to GitHub',
    ],
    targetCareers: ['Mobile App Developer', 'Frontend Developer', 'Full Stack Developer'],
  },
  {
    title: 'Design-System Component Library & Accessibility Kit',
    category: 'Web Development',
    difficulty: 'Intermediate',
    estimatedDuration: '2 weeks',
    description:
      'Create a reusable, keyboard-accessible React + Tailwind UI component library with documented states, unit tests, and WCAG contrast verification.',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Accessibility', 'Responsive Design', 'Git'],
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Playwright'],
    learningOutcomes: [
      'Implement WAI-ARIA keyboard navigation for modals, tabs, and menus',
      'Build composable component APIs with strict TypeScript props',
      'Automate accessibility and visual regression checks',
    ],
    mainFeatures: [
      'Interactive component playground with state toggles',
      'Keyboard-navigable Dialog, Tabs, Select, and Toast',
      'WCAG AA contrast verification checklist',
    ],
    taskChecklist: [
      'Define design tokens for spacing, typography, and colors',
      'Build Button, Input, Select, and Modal with full focus trapping',
      'Implement keyboard arrow navigation on Tabs and Dropdowns',
      'Add loading, disabled, and error validation states to all inputs',
      'Write interactive documentation stories for each component',
      'Verify screen-reader labels and tab order in browser',
      'Publish package build setup and docs to GitHub',
    ],
    targetCareers: ['Frontend Developer', 'Full Stack Developer'],
  },
  {
    title: 'Scalable Rate-Limited URL & Analytics Service',
    category: 'Web Development',
    difficulty: 'Intermediate',
    estimatedDuration: '2 weeks',
    description:
      'Build a production-minded backend service that generates short links, enforces sliding-window rate limits, and tracks referrer & device analytics.',
    requiredSkills: ['Node.js', 'Express.js', 'REST APIs', 'SQL', 'Database Design', 'Authentication', 'Git'],
    technologies: ['Node.js', 'Express.js', 'PostgreSQL', 'TypeScript', 'Firebase Auth'],
    learningOutcomes: [
      'Implement collision-safe short-code generation and URL validation',
      'Enforce sliding-window rate limiting per IP/user',
      'Optimize SQL indexing for fast redirect lookups',
    ],
    mainFeatures: [
      'Authenticated link creation with custom aliases',
      'Safe URL validation blocking javascript:/data: schemes',
      'Click timeline & referrer breakdown API',
    ],
    taskChecklist: [
      'Design normalized schema for links and click events',
      'Implement URL scheme validation and alias uniqueness checks',
      'Build sliding-window rate limiter middleware',
      'Create redirect endpoint logging anonymized referrer data',
      'Add authenticated analytics summary endpoint',
      'Write unit tests for short-code encoding and rate limiting',
      'Benchmark response latency and document API in README',
    ],
    targetCareers: ['Backend Developer', 'Full Stack Developer', 'Cloud Engineer'],
  },
  {
    title: 'Zero-Downtime Automated Release & Telemetry Lab',
    category: 'Cloud Computing',
    difficulty: 'Advanced',
    estimatedDuration: '3 weeks',
    description:
      'Architect an end-to-end DevOps workflow combining automated container builds, health-checked rolling updates, and Prometheus-style metrics alerts.',
    requiredSkills: ['Linux', 'Docker', 'CI/CD', 'Monitoring', 'Cloud Computing', 'Scripting', 'Git'],
    technologies: ['Docker', 'GitHub Actions', 'Bash', 'Prometheus', 'Grafana'],
    learningOutcomes: [
      'Automate build-test-scan-push pipelines on every commit',
      'Expose structured application metrics and latency histograms',
      'Configure rollback triggers on failed health checks',
    ],
    mainFeatures: [
      'CI security scan & test gate',
      'Rolling deployment script with health-check rollback',
      'Latency & error-rate dashboard template',
    ],
    taskChecklist: [
      'Instrument sample web app with /metrics and /healthz endpoints',
      'Write GitHub Actions CI pipeline building and testing container',
      'Add automated rollback script triggered if /healthz returns non-200',
      'Configure Prometheus scrape target and Grafana alert rule',
      'Simulate an error spike and verify alert & rollback behavior',
      'Document architecture diagram and runbook in GitHub',
    ],
    targetCareers: ['DevOps Engineer', 'Cloud Engineer'],
  },
];

let seedPromise: Promise<void> | null = null;
let seeded = false;

export async function ensureCatalogSeeded(): Promise<void> {
  if (seeded) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const [{ count: careerCount }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(careers);

      if (careerCount === 0) {
        for (const c of CAREERS_SEED) {
          await db
            .insert(careers)
            .values({
              title: c.title,
              slug: c.slug,
              shortDescription: c.shortDescription,
              overview: c.overview,
              difficultyLevel: c.difficultyLevel,
              requiredSkillsJson: JSON.stringify(c.requiredSkills),
              popularTechnologiesJson: JSON.stringify(c.popularTechnologies),
              responsibilitiesJson: JSON.stringify(c.responsibilities),
              beginnerProjectExamplesJson: JSON.stringify(c.beginnerProjectExamples),
              averageTimelineWeeks: c.averageTimelineWeeks,
            })
            .onConflictDoNothing({ target: careers.slug });
        }
      }

      const [{ count: assessmentCount }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(assessments);

      if (assessmentCount === 0) {
        const [createdAssessment] = await db
          .insert(assessments)
          .values({
            title: 'Devora Core Technical Readiness Check',
            description:
              'A multi-domain diagnostic evaluating programming fundamentals, DSA, web development, databases, mathematics, AI/ML, and cybersecurity.',
          })
          .returning();

        for (const q of QUESTIONS_SEED) {
          await db.insert(assessmentQuestions).values({
            assessmentId: createdAssessment.id,
            category: q.category,
            questionText: q.questionText,
            optionsJson: JSON.stringify(q.options),
            correctOptionIndex: q.correctOptionIndex,
            difficulty: q.difficulty,
          });
        }
      }

      const [{ count: projectCount }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(projects);

      if (projectCount === 0) {
        for (const p of PROJECTS_SEED) {
          await db
            .insert(projects)
            .values({
              title: p.title,
              category: p.category,
              difficulty: p.difficulty,
              estimatedDuration: p.estimatedDuration,
              description: p.description,
              requiredSkillsJson: JSON.stringify(p.requiredSkills),
              technologiesJson: JSON.stringify(p.technologies),
              learningOutcomesJson: JSON.stringify(p.learningOutcomes),
              mainFeaturesJson: JSON.stringify(p.mainFeatures),
              taskChecklistJson: JSON.stringify(p.taskChecklist),
              targetCareersJson: JSON.stringify(p.targetCareers),
            })
            .onConflictDoNothing({ target: projects.title });
        }
      }

      seeded = true;
    } catch (error) {
      seedPromise = null;
      console.error('Database catalog seed failed:', error);
      throw new Error('Failed to initialize catalog data.', { cause: error });
    }
  })();

  return seedPromise;
}
