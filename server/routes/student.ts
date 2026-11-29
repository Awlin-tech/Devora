import { Router } from 'express';
import { eq, sql } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import { careers, studentProfiles, users } from '../../src/db/schema.ts';
import { ensureCatalogSeeded } from '../../src/db/seed.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { mapProfileRow } from '../utils/mappers.ts';

const router = Router();

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

router.get('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, req.user!.userId))
      .limit(1);

    if (!rows[0]) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    res.json({ profile: mapProfileRow(rows[0]) });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Failed to load student profile.' });
  }
});

router.put('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const userId = req.user!.userId;
    const body = req.body ?? {};

    const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
    const educationLevel = typeof body.education_level === 'string' ? body.education_level.trim() : 'Undergraduate';
    const degree = typeof body.degree === 'string' ? body.degree.trim() : '';
    const branch = typeof body.branch === 'string' ? body.branch.trim() : '';
    const academicYear = typeof body.academic_year === 'string' ? body.academic_year.trim() : '';
    const existingSkills = toStringArray(body.existing_skills);
    const interests = toStringArray(body.interests);
    const preferredRoles = toStringArray(body.preferred_roles);
    const experience = ['Beginner', 'Intermediate', 'Advanced'].includes(body.programming_experience)
      ? body.programming_experience
      : 'Beginner';
    const weeklyHours = Math.max(1, Math.min(80, Number(body.weekly_hours) || 8));
    const targetTimelineWeeks = Math.max(2, Math.min(104, Number(body.target_timeline_weeks) || 12));
    const careerGoal = typeof body.career_goal === 'string' ? body.career_goal.trim() : '';

    if (!fullName || !degree || !branch || !academicYear) {
      res.status(400).json({
        error: 'Please fill in your full name, degree, branch/department, and current academic year.',
      });
      return;
    }

    let selectedCareerId: number | null =
      body.selected_career_id != null && Number(body.selected_career_id) > 0
        ? Number(body.selected_career_id)
        : null;

    if (!selectedCareerId && preferredRoles.length > 0) {
      const matched = await db
        .select({ id: careers.id })
        .from(careers)
        .where(sql`LOWER(${careers.title}) = LOWER(${preferredRoles[0]})`)
        .limit(1);
      if (matched[0]) {
        selectedCareerId = matched[0].id;
      }
    }

    const existingRows = await db
      .select({ id: studentProfiles.id, selectedCareerId: studentProfiles.selectedCareerId })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    const finalCareerId = selectedCareerId ?? existingRows[0]?.selectedCareerId ?? null;

    const [savedProfile] = await db
      .insert(studentProfiles)
      .values({
        userId,
        fullName,
        educationLevel,
        degree,
        branch,
        academicYear,
        existingSkillsJson: JSON.stringify(existingSkills),
        interestsJson: JSON.stringify(interests),
        programmingExperience: experience,
        preferredRolesJson: JSON.stringify(preferredRoles),
        weeklyHours,
        targetTimelineWeeks,
        careerGoal,
        selectedCareerId: finalCareerId,
        onboardingCompleted: true,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: studentProfiles.userId,
        set: {
          fullName,
          educationLevel,
          degree,
          branch,
          academicYear,
          existingSkillsJson: JSON.stringify(existingSkills),
          interestsJson: JSON.stringify(interests),
          programmingExperience: experience,
          preferredRolesJson: JSON.stringify(preferredRoles),
          weeklyHours,
          targetTimelineWeeks,
          careerGoal,
          selectedCareerId: finalCareerId,
          onboardingCompleted: true,
          updatedAt: new Date(),
        },
      })
      .returning();

    await db.update(users).set({ name: fullName }).where(eq(users.id, userId));

    res.json({ profile: mapProfileRow(savedProfile) });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to save student profile.' });
  }
});

export default router;
