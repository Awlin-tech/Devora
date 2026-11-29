import { Router } from 'express';
import { asc, eq } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import { careers, studentProfiles } from '../../src/db/schema.ts';
import { ensureCatalogSeeded } from '../../src/db/seed.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { mapCareerRow, mapProfileRow, safeJsonParse } from '../utils/mappers.ts';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    await ensureCatalogSeeded();
    const rows = await db.select().from(careers).orderBy(asc(careers.id));
    res.json({ careers: rows.map(mapCareerRow) });
  } catch (err) {
    console.error('List careers error:', err);
    res.status(500).json({ error: 'Failed to load careers.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    await ensureCatalogSeeded();
    const idOrSlug = req.params.id;
    const rows = /^\d+$/.test(idOrSlug)
      ? await db.select().from(careers).where(eq(careers.id, Number(idOrSlug))).limit(1)
      : await db.select().from(careers).where(eq(careers.slug, idOrSlug)).limit(1);

    if (!rows[0]) {
      res.status(404).json({ error: 'Career path not found.' });
      return;
    }

    res.json({ career: mapCareerRow(rows[0]) });
  } catch (err) {
    console.error('Get career error:', err);
    res.status(500).json({ error: 'Failed to load career details.' });
  }
});

router.post('/:id/select', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const careerId = Number(req.params.id);
    if (!Number.isInteger(careerId) || careerId <= 0) {
      res.status(400).json({ error: 'Invalid career ID.' });
      return;
    }

    const careerRows = await db.select().from(careers).where(eq(careers.id, careerId)).limit(1);
    if (!careerRows[0]) {
      res.status(404).json({ error: 'Career path not found.' });
      return;
    }

    const career = mapCareerRow(careerRows[0]);
    const userId = req.user!.userId;

    const existingRows = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    if (existingRows[0]) {
      const roles = safeJsonParse<string[]>(existingRows[0].preferredRolesJson, []);
      const updatedRoles = [career.title, ...roles.filter((r) => r !== career.title)].slice(0, 4);
      const updatedGoal = existingRows[0].careerGoal || `Become a ${career.title}`;

      const [updatedProfile] = await db
        .update(studentProfiles)
        .set({
          selectedCareerId: career.id,
          preferredRolesJson: JSON.stringify(updatedRoles),
          careerGoal: updatedGoal,
          updatedAt: new Date(),
        })
        .where(eq(studentProfiles.userId, userId))
        .returning();

      res.json({ career, profile: mapProfileRow(updatedProfile) });
      return;
    }

    res.json({ career, profile: null });
  } catch (err) {
    console.error('Select career error:', err);
    res.status(500).json({ error: 'Failed to select target career.' });
  }
});

export default router;
