import { Router } from 'express';
import { db } from '../database/db.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { mapRoadmapTaskRow } from '../utils/mappers.ts';
import { calculateCompletionPercentage } from '../../src/utils/careerLogic.ts';

const router = Router();

router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const roadmapRow = db
      .prepare('SELECT * FROM roadmaps WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;

    if (!roadmapRow) {
      res.json({ roadmap: null });
      return;
    }

    const taskRows = db
      .prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY phase_number ASC, id ASC')
      .all(Number(roadmapRow.id)) as Array<Record<string, unknown>>;

    const tasks = taskRows.map(mapRoadmapTaskRow);
    const completedCount = tasks.filter((t) => t.is_completed).length;

    res.json({
      roadmap: {
        id: Number(roadmapRow.id),
        user_id: Number(roadmapRow.user_id),
        career_title: String(roadmapRow.career_title),
        title: String(roadmapRow.title),
        total_weeks: Number(roadmapRow.total_weeks),
        source: String(roadmapRow.source),
        source_note: String(roadmapRow.source_note),
        tasks,
        completion_percentage: calculateCompletionPercentage(completedCount, tasks.length),
        created_at: String(roadmapRow.created_at),
      },
    });
  } catch (err) {
    console.error('Get roadmap error:', err);
    res.status(500).json({ error: 'Failed to load learning roadmap.' });
  }
});

router.put('/tasks/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      res.status(400).json({ error: 'Invalid roadmap task ID.' });
      return;
    }

    const userId = req.user!.userId;
    const taskRow = db
      .prepare(`
        SELECT rt.*, r.user_id
        FROM roadmap_tasks rt
        JOIN roadmaps r ON r.id = rt.roadmap_id
        WHERE rt.id = ?
      `)
      .get(taskId) as (Record<string, unknown> & { user_id: number }) | undefined;

    if (!taskRow || Number(taskRow.user_id) !== userId) {
      res.status(404).json({ error: 'Roadmap task not found.' });
      return;
    }

    const nextCompleted =
      typeof req.body?.is_completed === 'boolean'
        ? req.body.is_completed
        : !Boolean(taskRow.is_completed);

    db.prepare('UPDATE roadmap_tasks SET is_completed = ?, completed_at = ? WHERE id = ?').run(
      nextCompleted ? 1 : 0,
      nextCompleted ? new Date().toISOString() : null,
      taskId
    );

    const allTasksRows = db
      .prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY phase_number ASC, id ASC')
      .all(Number(taskRow.roadmap_id)) as Array<Record<string, unknown>>;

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
