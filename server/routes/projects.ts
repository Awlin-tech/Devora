import { Router } from 'express';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import {
  careerAnalyses,
  careers,
  projects,
  projectTasks,
  studentProfiles,
  studentProjects,
} from '../../src/db/schema.ts';
import { ensureCatalogSeeded } from '../../src/db/seed.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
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

async function loadStudentProjectsForUser(userId: number) {
  const joined = await db
    .select({
      sp: studentProjects,
      project: projects,
    })
    .from(studentProjects)
    .innerJoin(projects, eq(projects.id, studentProjects.projectId))
    .where(eq(studentProjects.userId, userId))
    .orderBy(desc(studentProjects.startedAt), desc(studentProjects.id));

  const results = [];
  for (const row of joined) {
    const taskRows = await db
      .select()
      .from(projectTasks)
      .where(eq(projectTasks.studentProjectId, row.sp.id))
      .orderBy(asc(projectTasks.stepOrder), asc(projectTasks.id));

    results.push(
      mapStudentProjectRow(
        row.sp,
        row.project,
        taskRows.map(mapProjectTaskRow)
      )
    );
  }
  return results;
}

router.get('/projects', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const userId = req.user!.userId;
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty.trim() : '';

    const rows = await db.select().from(projects).orderBy(asc(projects.id));
    let catalog = rows.map(mapProjectCatalogRow);

    const profileRows = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);
    const profile = profileRows[0] ? mapProfileRow(profileRows[0]) : null;

    let career = null;
    if (profile?.selected_career_id) {
      const cRows = await db
        .select()
        .from(careers)
        .where(eq(careers.id, profile.selected_career_id))
        .limit(1);
      if (cRows[0]) career = mapCareerRow(cRows[0]);
    }

    const latestAnalysisRows = await db
      .select()
      .from(careerAnalyses)
      .where(eq(careerAnalyses.userId, userId))
      .orderBy(desc(careerAnalyses.id))
      .limit(1);
    const latestAnalysis = latestAnalysisRows[0]
      ? safeJsonParse<CareerAnalysisData | null>(latestAnalysisRows[0].analysisJson, null)
      : null;

    const missingSkills = latestAnalysis
      ? latestAnalysis.missing_skills.map((m) => m.skill)
      : career?.required_skills ?? [];

    catalog = rankRecommendedProjects(
      catalog,
      career,
      profile?.existing_skills ?? [],
      missingSkills,
      profile?.programming_experience ?? 'Beginner'
    );

    if (category && category !== 'All') {
      catalog = catalog.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (difficulty && difficulty !== 'All') {
      catalog = catalog.filter((p) => p.difficulty.toLowerCase() === difficulty.toLowerCase());
    }

    const builds = await loadStudentProjectsForUser(userId);
    const activeByProjectId = new Map<number, number>();
    for (const sp of builds) {
      if (!activeByProjectId.has(sp.project_id)) {
        activeByProjectId.set(sp.project_id, sp.id);
      }
    }

    res.json({
      projects: catalog.map((p) => ({
        ...p,
        existing_student_project_id: activeByProjectId.get(p.id) ?? null,
      })),
    });
  } catch (err) {
    console.error('List projects error:', err);
    res.status(500).json({ error: 'Failed to load project catalog.' });
  }
});

router.get('/projects/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const projectId = Number(req.params.id);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }

    const rows = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!rows[0]) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const project = mapProjectCatalogRow(rows[0]);
    const existingBuildRows = await db
      .select({ id: studentProjects.id })
      .from(studentProjects)
      .where(and(eq(studentProjects.userId, req.user!.userId), eq(studentProjects.projectId, projectId)))
      .orderBy(desc(studentProjects.id))
      .limit(1);

    res.json({
      project: {
        ...project,
        existing_student_project_id: existingBuildRows[0]?.id ?? null,
      },
    });
  } catch (err) {
    console.error('Get project error:', err);
    res.status(500).json({ error: 'Failed to load project details.' });
  }
});

router.post('/projects/:id/build', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const projectId = Number(req.params.id);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }

    const userId = req.user!.userId;
    const projectRows = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!projectRows[0]) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const existingActive = await db
      .select({ id: studentProjects.id })
      .from(studentProjects)
      .where(
        and(
          eq(studentProjects.userId, userId),
          eq(studentProjects.projectId, projectId),
          eq(studentProjects.status, 'active')
        )
      )
      .limit(1);

    if (existingActive[0]) {
      const builds = await loadStudentProjectsForUser(userId);
      const resumed = builds.find((b) => b.id === existingActive[0].id);
      res.json({ resumed: true, studentProject: resumed });
      return;
    }

    const project = mapProjectCatalogRow(projectRows[0]);
    const [insertedBuild] = await db
      .insert(studentProjects)
      .values({
        userId,
        projectId,
        status: 'active',
        completionPercentage: 0,
      })
      .returning();

    for (let idx = 0; idx < project.task_checklist.length; idx++) {
      await db.insert(projectTasks).values({
        studentProjectId: insertedBuild.id,
        stepOrder: idx + 1,
        taskTitle: project.task_checklist[idx],
        isCompleted: false,
      });
    }

    const builds = await loadStudentProjectsForUser(userId);
    const created = builds.find((b) => b.id === insertedBuild.id);

    res.status(201).json({ resumed: false, studentProject: created });
  } catch (err) {
    console.error('Build This error:', err);
    res.status(500).json({ error: 'Failed to create project workspace.' });
  }
});

router.get('/student/projects', requireAuth, async (req: AuthRequest, res) => {
  try {
    const builds = await loadStudentProjectsForUser(req.user!.userId);
    res.json({ studentProjects: builds });
  } catch (err) {
    console.error('List student projects error:', err);
    res.status(500).json({ error: 'Failed to load student project workspaces.' });
  }
});

router.get('/student/projects/:studentProjectId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const spId = Number(req.params.studentProjectId);
    if (!Number.isInteger(spId) || spId <= 0) {
      res.status(400).json({ error: 'Invalid workspace ID.' });
      return;
    }

    const builds = await loadStudentProjectsForUser(req.user!.userId);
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

router.put('/student/projects/tasks/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      res.status(400).json({ error: 'Invalid project task ID.' });
      return;
    }

    const userId = req.user!.userId;
    const joined = await db
      .select({
        task: projectTasks,
        ownerUserId: studentProjects.userId,
      })
      .from(projectTasks)
      .innerJoin(studentProjects, eq(studentProjects.id, projectTasks.studentProjectId))
      .where(eq(projectTasks.id, taskId))
      .limit(1);

    if (!joined[0] || joined[0].ownerUserId !== userId) {
      res.status(404).json({ error: 'Project task not found.' });
      return;
    }

    const currentTask = joined[0].task;
    const studentProjectId = currentTask.studentProjectId;
    const nextCompleted =
      typeof req.body?.is_completed === 'boolean'
        ? req.body.is_completed
        : !currentTask.isCompleted;

    await db
      .update(projectTasks)
      .set({
        isCompleted: nextCompleted,
        completedAt: nextCompleted ? new Date() : null,
      })
      .where(eq(projectTasks.id, taskId));

    const allTaskRows = await db
      .select()
      .from(projectTasks)
      .where(eq(projectTasks.studentProjectId, studentProjectId))
      .orderBy(asc(projectTasks.stepOrder), asc(projectTasks.id));

    const completedCount = allTaskRows.filter((t) => t.isCompleted).length;
    const pct = calculateCompletionPercentage(completedCount, allTaskRows.length);
    const nextStatus = pct === 100 && allTaskRows.length > 0 ? 'completed' : 'active';

    await db
      .update(studentProjects)
      .set({
        completionPercentage: pct,
        status: nextStatus,
        completedAt: nextStatus === 'completed' ? new Date() : null,
      })
      .where(eq(studentProjects.id, studentProjectId));

    const builds = await loadStudentProjectsForUser(userId);
    const updatedBuild = builds.find((b) => b.id === studentProjectId);

    res.json({ studentProject: updatedBuild });
  } catch (err) {
    console.error('Update project task error:', err);
    res.status(500).json({ error: 'Failed to update project task progress.' });
  }
});

export default router;
