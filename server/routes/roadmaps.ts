import { Router } from 'express';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import { roadmaps, roadmapTasks } from '../../src/db/schema.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { mapRoadmapTaskRow } from '../utils/mappers.ts';
import { calculateCompletionPercentage } from '../../src/utils/careerLogic.ts';

const router = Router();

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const roadmapRows = await db
      .select()
      .from(roadmaps)
      .where(eq(roadmaps.userId, userId))
      .orderBy(desc(roadmaps.id))
      .limit(1);

    const roadmapRow = roadmapRows[0];
    if (!roadmapRow) {
      res.json({ roadmap: null });
      return;
    }

    const taskRows = await db
      .select()
      .from(roadmapTasks)
      .where(eq(roadmapTasks.roadmapId, roadmapRow.id))
      .orderBy(asc(roadmapTasks.phaseNumber), asc(roadmapTasks.id));

    const tasks = taskRows.map(mapRoadmapTaskRow);
    const completedCount = tasks.filter((t) => t.is_completed).length;

    res.json({
      roadmap: {
        id: roadmapRow.id,
        user_id: roadmapRow.userId,
        career_title: roadmapRow.careerTitle,
        title: roadmapRow.title,
        total_weeks: roadmapRow.totalWeeks,
        source: roadmapRow.source,
        source_note: roadmapRow.sourceNote,
        tasks,
        completion_percentage: calculateCompletionPercentage(completedCount, tasks.length),
        created_at: roadmapRow.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('Get roadmap error:', err);
    res.status(500).json({ error: 'Failed to load learning roadmap.' });
  }
});

router.put('/tasks/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      res.status(400).json({ error: 'Invalid roadmap task ID.' });
      return;
    }

    const userId = req.user!.userId;
    const joined = await db
      .select({
        task: roadmapTasks,
        ownerUserId: roadmaps.userId,
      })
      .from(roadmapTasks)
      .innerJoin(roadmaps, eq(roadmaps.id, roadmapTasks.roadmapId))
      .where(eq(roadmapTasks.id, taskId))
      .limit(1);

    if (!joined[0] || joined[0].ownerUserId !== userId) {
      res.status(404).json({ error: 'Roadmap task not found.' });
      return;
    }

    const currentTask = joined[0].task;
    const nextCompleted =
      typeof req.body?.is_completed === 'boolean'
        ? req.body.is_completed
        : !currentTask.isCompleted;

    await db
      .update(roadmapTasks)
      .set({
        isCompleted: nextCompleted,
        completedAt: nextCompleted ? new Date() : null,
      })
      .where(eq(roadmapTasks.id, taskId));

    const allTasksRows = await db
      .select()
      .from(roadmapTasks)
      .where(eq(roadmapTasks.roadmapId, currentTask.roadmapId))
      .orderBy(asc(roadmapTasks.phaseNumber), asc(roadmapTasks.id));

    const tasks = allTasksRows.map(mapRoadmapTaskRow);
    const completedCount = tasks.filter((t) => t.is_completed).length;

    res.json({
      task: tasks.find((t) => t.id === taskId),
      completion_percentage: calculateCompletionPercentage(completedCount, tasks.length),
      completed_count: completedCount,
      total_count: tasks.length,
    });
  } catch (err) {
    console.error('Toggle roadmap task error:', err);
    res.status(500).json({ error: 'Failed to update roadmap task status.' });
  }
});

export default router;
