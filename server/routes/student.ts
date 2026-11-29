import { Router } from 'express';
import { db } from '../database/db.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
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

router.get('/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const row = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(req.user!.userId) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    res.json({ profile: mapProfileRow(row) });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Failed to load student profile.' });
  }
});

router.put('/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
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
      const matchedCareer = db
        .prepare('SELECT id FROM careers WHERE LOWER(title) = LOWER(?)')
        .get(preferredRoles[0]) as { id: number } | undefined;
      if (matchedCareer) {
        selectedCareerId = matchedCareer.id;
      }
    }

    const existingProfile = db
      .prepare('SELECT id, selected_career_id FROM student_profiles WHERE user_id = ?')
      .get(userId) as { id: number; selected_career_id: number | null } | undefined;

    const finalCareerId = selectedCareerId ?? existingProfile?.selected_career_id ?? null;

    if (existingProfile) {
      db.prepare(`
        UPDATE student_profiles SET
          full_name = ?,
          education_level = ?,
          degree = ?,
          branch = ?,
          academic_year = ?,
          existing_skills_json = ?,
          interests_json = ?,
          programming_experience = ?,
          preferred_roles_json = ?,
          weekly_hours = ?,
          target_timeline_weeks = ?,
          career_goal = ?,
          selected_career_id = ?,
          onboarding_completed = 1,
          updated_at = datetime('now')
        WHERE user_id = ?
      `).run(
        fullName,
        educationLevel,
        degree,
        branch,
        academicYear,
        JSON.stringify(existingSkills),
        JSON.stringify(interests),
        experience,
        JSON.stringify(preferredRoles),
        weeklyHours,
        targetTimelineWeeks,
        careerGoal,
        finalCareerId,
        userId
      );
    } else {
      db.prepare(`
        INSERT INTO student_profiles (
          user_id, full_name, education_level, degree, branch, academic_year,
          existing_skills_json, interests_json, programming_experience,
          preferred_roles_json, weekly_hours, target_timeline_weeks,
          career_goal, selected_career_id, onboarding_completed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `).run(
        userId,
        fullName,
        educationLevel,
        degree,
        branch,
        academicYear,
        JSON.stringify(existingSkills),
        JSON.stringify(interests),
        experience,
        JSON.stringify(preferredRoles),
        weeklyHours,
        targetTimelineWeeks,
        careerGoal,
        finalCareerId
      );
    }

    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(fullName, userId);

    const updated = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown>;

    res.json({ profile: mapProfileRow(updated) });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to save student profile.' });
  }
});

export default router;
