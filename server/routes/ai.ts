import { Router } from 'express';
import { db } from '../database/db.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { generateCareerAnalysisWithAi, generateRoadmapWithAi } from '../services/aiService.ts';
import {
  mapAssessmentResultRow,
  mapCareerRow,
  mapProfileRow,
  mapProjectCatalogRow,
  mapRoadmapTaskRow,
  safeJsonParse,
} from '../utils/mappers.ts';
import { calculateCompletionPercentage, rankRecommendedProjects } from '../../src/utils/careerLogic.ts';
import type { CareerAnalysisData } from '../../src/types/devora.ts';

const router = Router();

function getStudentTargetCareer(profileRow: Record<string, unknown>, overrideCareerId?: number) {
  const profile = mapProfileRow(profileRow);
  const targetId = overrideCareerId || profile.selected_career_id;
  let careerRow: Record<string, unknown> | undefined;

  if (targetId) {
    careerRow = db.prepare('SELECT * FROM careers WHERE id = ?').get(targetId) as
      | Record<string, unknown>
      | undefined;
  }
  if (!careerRow && profile.preferred_roles.length > 0) {
    careerRow = db
      .prepare('SELECT * FROM careers WHERE LOWER(title) = LOWER(?)')
      .get(profile.preferred_roles[0]) as Record<string, unknown> | undefined;
  }
  if (!careerRow) {
    careerRow = db.prepare('SELECT * FROM careers ORDER BY id ASC LIMIT 1').get() as
      | Record<string, unknown>
      | undefined;
  }
  return { profile, career: careerRow ? mapCareerRow(careerRow) : null };
}

router.get('/latest-analysis', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const row = db
      .prepare('SELECT * FROM career_analyses WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(req.user!.userId) as Record<string, unknown> | undefined;

    if (!row) {
      res.json({ analysis: null });
      return;
    }

    const parsed = safeJsonParse<CareerAnalysisData | null>(row.analysis_json, null);
    if (!parsed) {
      res.json({ analysis: null });
      return;
    }

    res.json({
      analysis: {
        ...parsed,
        id: Number(row.id),
        created_at: String(row.created_at),
      },
    });
  } catch (err) {
    console.error('Latest analysis error:', err);
    res.status(500).json({ error: 'Failed to load career analysis.' });
  }
});

router.post('/career-analysis', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const overrideCareerId = req.body?.career_id ? Number(req.body.career_id) : undefined;

    const profileRow = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown> | undefined;
    if (!profileRow) {
      res.status(400).json({ error: 'Please complete your student profile before running analysis.' });
      return;
    }

    const { profile, career } = getStudentTargetCareer(profileRow, overrideCareerId);
    if (!career) {
      res.status(404).json({ error: 'No target career found in catalog.' });
      return;
    }

    const latestAssessmentRow = db
      .prepare('SELECT * FROM skill_assessments WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;
    const latestAssessment = latestAssessmentRow ? mapAssessmentResultRow(latestAssessmentRow) : null;

    const projectRows = db.prepare('SELECT * FROM projects ORDER BY id ASC').all() as Array<
      Record<string, unknown>
    >;
    const catalogProjects = projectRows.map(mapProjectCatalogRow);

    const analysis = await generateCareerAnalysisWithAi(
      profile,
      career,
      latestAssessment,
      catalogProjects
    );

    const insertRes = db
      .prepare(
        'INSERT INTO career_analyses (user_id, career_id, career_title, analysis_json, source) VALUES (?, ?, ?, ?, ?)'
      )
      .run(userId, career.id, career.title, JSON.stringify(analysis), analysis.source);

    res.status(201).json({
      analysis: {
        ...analysis,
        id: Number(insertRes.lastInsertRowid),
        created_at: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Career analysis error:', err);
    res.status(500).json({ error: 'Failed to generate career analysis.' });
  }
});

router.post('/generate-roadmap', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const overrideCareerId = req.body?.career_id ? Number(req.body.career_id) : undefined;

    const profileRow = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown> | undefined;
    if (!profileRow) {
      res.status(400).json({ error: 'Please complete your student profile before generating a roadmap.' });
      return;
    }

    const { profile, career } = getStudentTargetCareer(profileRow, overrideCareerId);
    if (!career) {
      res.status(404).json({ error: 'Target career not found.' });
      return;
    }

    const latestAnalysisRow = db
      .prepare('SELECT * FROM career_analyses WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;
    const latestAnalysis = latestAnalysisRow
      ? safeJsonParse<CareerAnalysisData | null>(latestAnalysisRow.analysis_json, null)
      : null;

    const generated = await generateRoadmapWithAi(profile, career, latestAnalysis);

    const roadmapRes = db
      .prepare(
        'INSERT INTO roadmaps (user_id, career_id, career_title, title, total_weeks, source, source_note) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        userId,
        career.id,
        career.title,
        generated.title,
        generated.total_weeks,
        generated.source,
        generated.source_note
      );
    const roadmapId = Number(roadmapRes.lastInsertRowid);

    const insertTask = db.prepare(`
      INSERT INTO roadmap_tasks (
        roadmap_id, phase_number, phase_title, estimated_duration,
        skills_to_learn_json, topics_json, task_title, milestone,
        recommended_resource, practical_activity, is_completed
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);

    for (const phase of generated.phases) {
      for (const task of phase.tasks) {
        insertTask.run(
          roadmapId,
          phase.phase_number,
          phase.phase_title,
          phase.estimated_duration,
          JSON.stringify(phase.skills_to_learn),
          JSON.stringify(phase.topics),
          task.task_title,
          task.milestone,
          task.recommended_resource,
          task.practical_activity
        );
      }
    }

    const roadmapRow = db.prepare('SELECT * FROM roadmaps WHERE id = ?').get(roadmapId) as Record<
      string,
      unknown
    >;
    const taskRows = db
      .prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY phase_number ASC, id ASC')
      .all(roadmapId) as Array<Record<string, unknown>>;

    const tasks = taskRows.map(mapRoadmapTaskRow);
    const completedCount = tasks.filter((t) => t.is_completed).length;

    res.status(201).json({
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
    console.error('Generate roadmap error:', err);
    res.status(500).json({ error: 'Failed to generate learning roadmap.' });
  }
});

router.post('/recommend-projects', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const profileRow = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown> | undefined;

    const { profile, career } = profileRow
      ? getStudentTargetCareer(profileRow)
      : { profile: null, career: null };

    const latestAnalysisRow = db
      .prepare('SELECT * FROM career_analyses WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;
    const latestAnalysis = latestAnalysisRow
      ? safeJsonParse<CareerAnalysisData | null>(latestAnalysisRow.analysis_json, null)
      : null;

    const missingSkills = latestAnalysis
      ? latestAnalysis.missing_skills.map((m) => m.skill)
      : career?.required_skills ?? [];

    const projectRows = db.prepare('SELECT * FROM projects ORDER BY id ASC').all() as Array<
      Record<string, unknown>
    >;
    const projects = projectRows.map(mapProjectCatalogRow);

    const ranked = rankRecommendedProjects(
      projects,
      career,
      profile?.existing_skills ?? [],
      missingSkills,
      profile?.programming_experience ?? 'Beginner'
    );

    res.json({ projects: ranked });
  } catch (err) {
    console.error('Recommend projects error:', err);
    res.status(500).json({ error: 'Failed to rank recommended projects.' });
  }
});

export default router;
