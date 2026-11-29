import { Router } from 'express';
import { db } from '../database/db.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { mapCareerRow, mapProfileRow } from '../utils/mappers.ts';

const router = Router();

router.get('/', (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM careers ORDER BY id ASC').all() as Array<Record<string, unknown>>;
    res.json({ careers: rows.map(mapCareerRow) });
  } catch (err) {
    console.error('List careers error:', err);
    res.status(500).json({ error: 'Failed to load careers.' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const idOrSlug = req.params.id;
    const row = (
      /^\d+$/.test(idOrSlug)
        ? db.prepare('SELECT * FROM careers WHERE id = ?').get(Number(idOrSlug))
        : db.prepare('SELECT * FROM careers WHERE slug = ?').get(idOrSlug)
    ) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Career path not found.' });
      return;
    }

    res.json({ career: mapCareerRow(row) });
  } catch (err) {
    console.error('Get career error:', err);
    res.status(500).json({ error: 'Failed to load career details.' });
  }
});

router.post('/:id/select', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const careerId = Number(req.params.id);
    if (!Number.isInteger(careerId) || careerId <= 0) {
      res.status(400).json({ error: 'Invalid career ID.' });
      return;
    }

    const careerRow = db.prepare('SELECT * FROM careers WHERE id = ?').get(careerId) as
      | Record<string, unknown>
      | undefined;
    if (!careerRow) {
      res.status(404).json({ error: 'Career path not found.' });
      return;
    }

    const career = mapCareerRow(careerRow);
    const userId = req.user!.userId;

    const profileRow = db
      .prepare('SELECT id, preferred_roles_json, career_goal FROM student_profiles WHERE user_id = ?')
      .get(userId) as { id: number; preferred_roles_json: string; career_goal: string } | undefined;

    if (profileRow) {
      const roles = JSON.parse(profileRow.preferred_roles_json || '[]') as string[];
      const updatedRoles = [career.title, ...roles.filter((r) => r !== career.title)].slice(0, 4);
      const updatedGoal = profileRow.career_goal || `Become a ${career.title}`;

      db.prepare(`
        UPDATE student_profiles
        SET selected_career_id = ?,
            preferred_roles_json = ?,
            career_goal = ?,
            updated_at = datetime('now')
        WHERE user_id = ?
      `).run(career.id, JSON.stringify(updatedRoles), updatedGoal, userId);
    }

    const updatedProfile = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown>;

    res.json({
      career,
      profile: mapProfileRow(updatedProfile),
    });
  } catch (err) {
    console.error('Select career error:', err);
    res.status(500).json({ error: 'Failed to select target career.' });
  }
});

export default router;
