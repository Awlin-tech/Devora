import { Router } from 'express';
import { db } from '../database/db.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { mapPortfolioRow, validateHttpUrl } from '../utils/mappers.ts';

const router = Router();

function toArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === 'string') return val.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
}

router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const rows = db
      .prepare('SELECT * FROM portfolio_projects WHERE user_id = ? ORDER BY id DESC')
      .all(req.user!.userId) as Array<Record<string, unknown>>;
    res.json({ projects: rows.map(mapPortfolioRow) });
  } catch (err) {
    console.error('List portfolio error:', err);
    res.status(500).json({ error: 'Failed to load portfolio projects.' });
  }
});

router.post('/', requireAuth, (req: AuthenticatedRequest, res) => {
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
      const spOwned = db
        .prepare('SELECT id FROM student_projects WHERE id = ? AND user_id = ?')
        .get(studentProjectId, userId) as { id: number } | undefined;
      if (!spOwned) {
        res.status(403).json({ error: 'Cannot link another user’s workspace project.' });
        return;
      }
    }

    const insertRes = db
      .prepare(`
        INSERT INTO portfolio_projects (
          user_id, student_project_id, title, description,
          technologies_json, skills_demonstrated_json,
          challenges_faced, what_learned, github_url, live_demo_url, completion_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        userId,
        studentProjectId,
        title,
        description,
        JSON.stringify(technologies),
        JSON.stringify(skillsDemonstrated),
        challengesFaced,
        whatLearned,
        githubUrl,
        liveDemoUrl,
        completionDate
      );

    const created = db
      .prepare('SELECT * FROM portfolio_projects WHERE id = ?')
      .get(Number(insertRes.lastInsertRowid)) as Record<string, unknown>;

    res.status(201).json({ project: mapPortfolioRow(created) });
  } catch (err) {
    console.error('Create portfolio error:', err);
    res.status(500).json({ error: 'Failed to save portfolio project.' });
  }
});

router.put('/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid portfolio project ID.' });
      return;
    }

    const userId = req.user!.userId;
    const existing = db
      .prepare('SELECT * FROM portfolio_projects WHERE id = ? AND user_id = ?')
      .get(id, userId) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Portfolio project not found.' });
      return;
    }

    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : String(existing.title);
    const description =
      typeof body.description === 'string' ? body.description.trim() : String(existing.description);
    const technologies =
      body.technologies !== undefined ? toArray(body.technologies) : JSON.parse(String(existing.technologies_json));
    const skillsDemonstrated =
      body.skills_demonstrated !== undefined
        ? toArray(body.skills_demonstrated)
        : JSON.parse(String(existing.skills_demonstrated_json));
    const challengesFaced =
      typeof body.challenges_faced === 'string'
        ? body.challenges_faced.trim()
        : String(existing.challenges_faced);
    const whatLearned =
      typeof body.what_learned === 'string' ? body.what_learned.trim() : String(existing.what_learned);
    const githubUrl =
      typeof body.github_url === 'string' ? body.github_url.trim() : String(existing.github_url);
    const liveDemoUrl =
      typeof body.live_demo_url === 'string' ? body.live_demo_url.trim() : String(existing.live_demo_url);
    const completionDate =
      typeof body.completion_date === 'string' && body.completion_date.trim()
        ? body.completion_date.trim()
        : String(existing.completion_date);

    if (!title || !description) {
      res.status(400).json({ error: 'Project title and description are required.' });
      return;
    }
    if (!validateHttpUrl(githubUrl) || !validateHttpUrl(liveDemoUrl)) {
      res.status(400).json({ error: 'GitHub and live demo URLs must begin with http:// or https://.' });
      return;
    }

    db.prepare(`
      UPDATE portfolio_projects SET
        title = ?, description = ?, technologies_json = ?, skills_demonstrated_json = ?,
        challenges_faced = ?, what_learned = ?, github_url = ?, live_demo_url = ?, completion_date = ?
      WHERE id = ? AND user_id = ?
    `).run(
      title,
      description,
      JSON.stringify(technologies),
      JSON.stringify(skillsDemonstrated),
      challengesFaced,
      whatLearned,
      githubUrl,
      liveDemoUrl,
      completionDate,
      id,
      userId
    );

    const updated = db
      .prepare('SELECT * FROM portfolio_projects WHERE id = ?')
      .get(id) as Record<string, unknown>;

    res.json({ project: mapPortfolioRow(updated) });
  } catch (err) {
    console.error('Update portfolio error:', err);
    res.status(500).json({ error: 'Failed to update portfolio project.' });
  }
});

router.delete('/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid portfolio project ID.' });
      return;
    }

    const result = db
      .prepare('DELETE FROM portfolio_projects WHERE id = ? AND user_id = ?')
      .run(id, req.user!.userId);

    if (result.changes === 0) {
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
