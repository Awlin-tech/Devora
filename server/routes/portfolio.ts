import { Router } from 'express';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import { portfolioProjects, studentProjects } from '../../src/db/schema.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { mapPortfolioRow, safeJsonParse, validateHttpUrl } from '../utils/mappers.ts';

const router = Router();

function toArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === 'string') return val.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
}

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(portfolioProjects)
      .where(eq(portfolioProjects.userId, req.user!.userId))
      .orderBy(desc(portfolioProjects.id));
    res.json({ projects: rows.map(mapPortfolioRow) });
  } catch (err) {
    console.error('List portfolio error:', err);
    res.status(500).json({ error: 'Failed to load portfolio projects.' });
  }
});

router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const technologies = toArray(body.technologies);
    const skillsDemonstrated = toArray(body.skills_demonstrated);
    const challengesFaced = typeof body.challenges_faced === 'string' ? body.challenges_faced.trim() : '';
    const whatLearned = typeof body.what_learned === 'string' ? body.what_learned.trim() : '';
    const githubUrl = typeof body.github_url === 'string' ? body.github_url.trim() : '';
    const liveDemoUrl = typeof body.live_demo_url === 'string' ? body.live_demo_url.trim() : '';
    const completionDate =
      typeof body.completion_date === 'string' && body.completion_date.trim()
        ? body.completion_date.trim()
        : new Date().toISOString().slice(0, 10);
    const studentProjectId =
      body.student_project_id != null && Number(body.student_project_id) > 0
        ? Number(body.student_project_id)
        : null;

    if (!title || !description) {
      res.status(400).json({ error: 'Project title and description are required.' });
      return;
    }

    if (!validateHttpUrl(githubUrl) || !validateHttpUrl(liveDemoUrl)) {
      res.status(400).json({ error: 'GitHub and live demo URLs must begin with http:// or https://.' });
      return;
    }

    if (studentProjectId) {
      const spOwned = await db
        .select({ id: studentProjects.id })
        .from(studentProjects)
        .where(and(eq(studentProjects.id, studentProjectId), eq(studentProjects.userId, userId)))
        .limit(1);
      if (!spOwned[0]) {
        res.status(403).json({ error: 'Cannot link another user’s workspace project.' });
        return;
      }
    }

    const [created] = await db
      .insert(portfolioProjects)
      .values({
        userId,
        studentProjectId,
        title,
        description,
        technologiesJson: JSON.stringify(technologies),
        skillsDemonstratedJson: JSON.stringify(skillsDemonstrated),
        challengesFaced,
        whatLearned,
        githubUrl,
        liveDemoUrl,
        completionDate,
      })
      .returning();

    res.status(201).json({ project: mapPortfolioRow(created) });
  } catch (err) {
    console.error('Create portfolio error:', err);
    res.status(500).json({ error: 'Failed to save portfolio project.' });
  }
});

router.put('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid portfolio project ID.' });
      return;
    }

    const userId = req.user!.userId;
    const existingRows = await db
      .select()
      .from(portfolioProjects)
      .where(and(eq(portfolioProjects.id, id), eq(portfolioProjects.userId, userId)))
      .limit(1);

    const existing = existingRows[0];
    if (!existing) {
      res.status(404).json({ error: 'Portfolio project not found.' });
      return;
    }

    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : existing.title;
    const description =
      typeof body.description === 'string' ? body.description.trim() : existing.description;
    const technologies =
      body.technologies !== undefined
        ? toArray(body.technologies)
        : safeJsonParse<string[]>(existing.technologiesJson, []);
    const skillsDemonstrated =
      body.skills_demonstrated !== undefined
        ? toArray(body.skills_demonstrated)
        : safeJsonParse<string[]>(existing.skillsDemonstratedJson, []);
    const challengesFaced =
      typeof body.challenges_faced === 'string' ? body.challenges_faced.trim() : existing.challengesFaced;
    const whatLearned =
      typeof body.what_learned === 'string' ? body.what_learned.trim() : existing.whatLearned;
    const githubUrl =
      typeof body.github_url === 'string' ? body.github_url.trim() : existing.githubUrl;
    const liveDemoUrl =
      typeof body.live_demo_url === 'string' ? body.live_demo_url.trim() : existing.liveDemoUrl;
    const completionDate =
      typeof body.completion_date === 'string' && body.completion_date.trim()
        ? body.completion_date.trim()
        : existing.completionDate;

    if (!title || !description) {
      res.status(400).json({ error: 'Project title and description are required.' });
      return;
    }
    if (!validateHttpUrl(githubUrl) || !validateHttpUrl(liveDemoUrl)) {
      res.status(400).json({ error: 'GitHub and live demo URLs must begin with http:// or https://.' });
      return;
    }

    const [updated] = await db
      .update(portfolioProjects)
      .set({
        title,
        description,
        technologiesJson: JSON.stringify(technologies),
        skillsDemonstratedJson: JSON.stringify(skillsDemonstrated),
        challengesFaced,
        whatLearned,
        githubUrl,
        liveDemoUrl,
        completionDate,
      })
      .where(and(eq(portfolioProjects.id, id), eq(portfolioProjects.userId, userId)))
      .returning();

    res.json({ project: mapPortfolioRow(updated) });
  } catch (err) {
    console.error('Update portfolio error:', err);
    res.status(500).json({ error: 'Failed to update portfolio project.' });
  }
});

router.delete('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid portfolio project ID.' });
      return;
    }

    const deleted = await db
      .delete(portfolioProjects)
      .where(and(eq(portfolioProjects.id, id), eq(portfolioProjects.userId, req.user!.userId)))
      .returning({ id: portfolioProjects.id });

    if (deleted.length === 0) {
      res.status(404).json({ error: 'Portfolio project not found.' });
      return;
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('Delete portfolio error:', err);
    res.status(500).json({ error: 'Failed to delete portfolio project.' });
  }
});

export default router;
