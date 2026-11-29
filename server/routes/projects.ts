import { Router } from 'express';
import { db } from '../database/db.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  mapCareerRow,
  mapProfileRow,
  mapProjectCatalogRow,
  mapProjectTaskRow,
  mapStudentProjectRow,
  safeJsonParse,
} from '../utils/mappers.ts';
import { calculateCompletionPercentage, rankRecommendedProjects } from '../../src/utils/careerLogic.ts';
import type { CareerAnalysisData } from '../../src/types/devora.ts';

const router = Router();

function loadStudentProjectsForUser(userId: number) {
  const spRows = db
    .prepare(`
      SELECT sp.*, p.title, p.category, p.difficulty, p.estimated_duration,
             p.description, p.technologies_json, p.required_skills_json
      FROM student_projects sp
      JOIN projects p ON p.id = sp.project_id
      WHERE sp.user_id = ?
      ORDER BY sp.started_at DESC, sp.id DESC
    `)
    .all(userId) as Array<Record<string, unknown>>;

  return spRows.map((row) => {
    const taskRows = db
      .prepare('SELECT * FROM project_tasks WHERE student_project_id = ? ORDER BY step_order ASC, id ASC')
      .all(Number(row.id)) as Array<Record<string, unknown>>;
    return mapStudentProjectRow(row, taskRows.map(mapProjectTaskRow));
  });
}

// Catalog endpoints
router.get('/projects', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty.trim() : '';

    const rows = db.prepare('SELECT * FROM projects ORDER BY id ASC').all() as Array<
      Record<string, unknown>
    >;
    let projects = rows.map(mapProjectCatalogRow);

    const profileRow = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown> | undefined;
    const profile = profileRow ? mapProfileRow(profileRow) : null;

    let career = null;
    if (profile?.selected_career_id) {
      const cRow = db
        .prepare('SELECT * FROM careers WHERE id = ?')
        .get(profile.selected_career_id) as Record<string, unknown> | undefined;
      if (cRow) career = mapCareerRow(cRow);
    }

    const latestAnalysisRow = db
      .prepare('SELECT * FROM career_analyses WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;
    const latestAnalysis = latestAnalysisRow
      ? safeJsonParse<CareerAnalysisData | null>(latestAnalysisRow.analysis_json, null)
      : null;

    const missingSkills = latestAnalysis
      ? latestAnalysis.missing_skills.map((m) => m.skill)
      : career?.required_skills ?? [];

    projects = rankRecommendedProjects(
      projects,
      career,
      profile?.existing_skills ?? [],
      missingSkills,
      profile?.programming_experience ?? 'Beginner'
    );

    if (category && category !== 'All') {
      projects = projects.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (difficulty && difficulty !== 'All') {
      projects = projects.filter((p) => p.difficulty.toLowerCase() === difficulty.toLowerCase());
    }

    const studentProjects = loadStudentProjectsForUser(userId);
    const activeByProjectId = new Map<number, number>();
    for (const sp of studentProjects) {
      if (!activeByProjectId.has(sp.project_id)) {
        activeByProjectId.set(sp.project_id, sp.id);
      }
    }

    res.json({
      projects: projects.map((p) => ({
        ...p,
        existing_student_project_id: activeByProjectId.get(p.id) ?? null,
      })),
    });
  } catch (err) {
    console.error('List projects error:', err);
    res.status(500).json({ error: 'Failed to load project catalog.' });
  }
});

router.get('/projects/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const projectId = Number(req.params.id);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }

    const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const project = mapProjectCatalogRow(row);
    const existingBuild = db
      .prepare('SELECT id FROM student_projects WHERE user_id = ? AND project_id = ? ORDER BY id DESC LIMIT 1')
      .get(req.user!.userId, projectId) as { id: number } | undefined;

    res.json({
      project: {
        ...project,
        existing_student_project_id: existingBuild?.id ?? null,
      },
    });
  } catch (err) {
    console.error('Get project error:', err);
    res.status(500).json({ error: 'Failed to load project details.' });
  }
});

// Signature "BUILD THIS" endpoint — prevents duplicate active builds
router.post('/projects/:id/build', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const projectId = Number(req.params.id);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }

    const userId = req.user!.userId;
    const projectRow = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as
      | Record<string, unknown>
      | undefined;
    if (!projectRow) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    // Prevent accidental duplicate active builds of the same project
    const existingActive = db
      .prepare(
        "SELECT id FROM student_projects WHERE user_id = ? AND project_id = ? AND status = 'active' LIMIT 1"
      )
      .get(userId, projectId) as { id: number } | undefined;

    if (existingActive) {
      const builds = loadStudentProjectsForUser(userId);
      const resumed = builds.find((b) => b.id === existingActive.id);
      res.json({
        resumed: true,
        studentProject: resumed,
      });
      return;
    }

    const project = mapProjectCatalogRow(projectRow);
    const insertBuild = db
      .prepare('INSERT INTO student_projects (user_id, project_id, status, completion_percentage) VALUES (?, ?, ?, 0)')
      .run(userId, projectId, 'active');
    const studentProjectId = Number(insertBuild.lastInsertRowid);

    const insertTask = db.prepare(
      'INSERT INTO project_tasks (student_project_id, step_order, task_title, is_completed) VALUES (?, ?, ?, 0)'
    );
    project.task_checklist.forEach((taskTitle, index) => {
      insertTask.run(studentProjectId, index + 1, taskTitle);
    });

    const builds = loadStudentProjectsForUser(userId);
    const created = builds.find((b) => b.id === studentProjectId);

    res.status(201).json({
      resumed: false,
      studentProject: created,
    });
  } catch (err) {
    console.error('Build This error:', err);
    res.status(500).json({ error: 'Failed to create project workspace.' });
  }
});

router.get('/student/projects', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const builds = loadStudentProjectsForUser(req.user!.userId);
    res.json({ studentProjects: builds });
  } catch (err) {
    console.error('List student projects error:', err);
    res.status(500).json({ error: 'Failed to load student project workspaces.' });
  }
});

router.get('/student/projects/:studentProjectId', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const spId = Number(req.params.studentProjectId);
    if (!Number.isInteger(spId) || spId <= 0) {
      res.status(400).json({ error: 'Invalid workspace ID.' });
      return;
    }

    const builds = loadStudentProjectsForUser(req.user!.userId);
    const match = builds.find((b) => b.id === spId);
    if (!match) {
      res.status(404).json({ error: 'Project workspace not found.' });
      return;
    }

    res.json({ studentProject: match });
  } catch (err) {
    console.error('Get student project error:', err);
    res.status(500).json({ error: 'Failed to load project workspace.' });
  }
});

router.put('/student/projects/tasks/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      res.status(400).json({ error: 'Invalid project task ID.' });
      return;
    }

    const userId = req.user!.userId;
    const taskRow = db
      .prepare(`
        SELECT pt.*, sp.user_id
        FROM project_tasks pt
        JOIN student_projects sp ON sp.id = pt.student_project_id
        WHERE pt.id = ?
      `)
      .get(taskId) as (Record<string, unknown> & { user_id: number }) | undefined;

    if (!taskRow || Number(taskRow.user_id) !== userId) {
      res.status(404).json({ error: 'Project task not found.' });
      return;
    }

    const studentProjectId = Number(taskRow.student_project_id);
    const nextCompleted =
      typeof req.body?.is_completed === 'boolean'
        ? req.body.is_completed
        : !Boolean(taskRow.is_completed);

    db.prepare('UPDATE project_tasks SET is_completed = ?, completed_at = ? WHERE id = ?').run(
      nextCompleted ? 1 : 0,
      nextCompleted ? new Date().toISOString() : null,
      taskId
    );

    const allTaskRows = db
      .prepare('SELECT * FROM project_tasks WHERE student_project_id = ? ORDER BY step_order ASC, id ASC')
      .all(studentProjectId) as Array<Record<string, unknown>>;

    const completedCount = allTaskRows.filter((t) => Boolean(t.is_completed)).length;
    const pct = calculateCompletionPercentage(completedCount, allTaskRows.length);
    const nextStatus = pct === 100 && allTaskRows.length > 0 ? 'completed' : 'active';

    db.prepare(
      'UPDATE student_projects SET completion_percentage = ?, status = ?, completed_at = ? WHERE id = ?'
    ).run(pct, nextStatus, nextStatus === 'completed' ? new Date().toISOString() : null, studentProjectId);

    const builds = loadStudentProjectsForUser(userId);
    const updatedBuild = builds.find((b) => b.id === studentProjectId);

    res.json({
      studentProject: updatedBuild,
    });
  } catch (err) {
    console.error('Update project task error:', err);
    res.status(500).json({ error: 'Failed to update project task progress.' });
  }
});

export default router;
