import { Router } from 'express';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import {
  careerAnalyses,
  careers,
  projects,
  roadmaps,
  roadmapTasks,
  skillAssessments,
  studentProfiles,
} from '../../src/db/schema.ts';
import { ensureCatalogSeeded } from '../../src/db/seed.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import {
  generateCareerAnalysisWithAi,
  generateCareerMarketSearch,
  generateRoadmapWithAi,
} from '../services/aiService.ts';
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

async function getStudentTargetCareer(
  profileRow: typeof studentProfiles.$inferSelect,
  overrideCareerId?: number
) {
  const profile = mapProfileRow(profileRow);
  const targetId = overrideCareerId || profile.selected_career_id;
  let careerRow: typeof careers.$inferSelect | undefined;

  if (targetId) {
    const rows = await db.select().from(careers).where(eq(careers.id, targetId)).limit(1);
    careerRow = rows[0];
  }
  if (!careerRow && profile.preferred_roles.length > 0) {
    const rows = await db
      .select()
      .from(careers)
      .where(sql`LOWER(${careers.title}) = LOWER(${profile.preferred_roles[0]})`)
      .limit(1);
    careerRow = rows[0];
  }
  if (!careerRow) {
    const rows = await db.select().from(careers).orderBy(asc(careers.id)).limit(1);
    careerRow = rows[0];
  }
  return { profile, career: careerRow ? mapCareerRow(careerRow) : null };
}

router.post('/market-search', async (req, res) => {
  try {
    const careerTitle = typeof req.body?.careerTitle === 'string' ? req.body.careerTitle.trim() : '';
    const focusQuery = typeof req.body?.focusQuery === 'string' ? req.body.focusQuery.trim() : '';

    if (!careerTitle || careerTitle.length < 2 || careerTitle.length > 120) {
      res.status(400).json({ error: 'Please specify a valid career title (2–120 characters).' });
      return;
    }

    const result = await generateCareerMarketSearch(careerTitle, focusQuery);
    res.json({ insight: result });
  } catch (err) {
    console.error('Market search grounding error:', err);
    const rawMsg = err instanceof Error ? err.message : String(err);

    if (rawMsg.includes('not configured')) {
      res.status(503).json({ error: 'Gemini API key is not configured in Settings > Secrets.' });
      return;
    }
    if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error:
          'Live Google Search quota has been reached for the current API key. Please wait a moment and try again, or update your billing-enabled key in Settings > Secrets.',
      });
      return;
    }
    if (rawMsg.includes('403') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY_INVALID')) {
      res.status(403).json({
        error: 'Gemini API key permission check failed. Please verify your API key in Settings > Secrets.',
      });
      return;
    }

    res.status(502).json({
      error: 'Unable to complete live Google Search grounding right now. Please try again shortly.',
    });
  }
});

router.get('/latest-analysis', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(careerAnalyses)
      .where(eq(careerAnalyses.userId, req.user!.userId))
      .orderBy(desc(careerAnalyses.id))
      .limit(1);

    const row = rows[0];
    if (!row) {
      res.json({ analysis: null });
      return;
    }

    const parsed = safeJsonParse<CareerAnalysisData | null>(row.analysisJson, null);
    if (!parsed) {
      res.json({ analysis: null });
      return;
    }

    res.json({
      analysis: {
        ...parsed,
        id: row.id,
        created_at: row.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('Latest analysis error:', err);
    res.status(500).json({ error: 'Failed to load career analysis.' });
  }
});

router.post('/career-analysis', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const userId = req.user!.userId;
    const overrideCareerId = req.body?.career_id ? Number(req.body.career_id) : undefined;

    const profileRows = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);
    const profileRow = profileRows[0];
    if (!profileRow) {
      res.status(400).json({ error: 'Please complete your student profile before running analysis.' });
      return;
    }

    const { profile, career } = await getStudentTargetCareer(profileRow, overrideCareerId);
    if (!career) {
      res.status(404).json({ error: 'No target career found in catalog.' });
      return;
    }

    const latestAssessmentRows = await db
      .select()
      .from(skillAssessments)
      .where(eq(skillAssessments.userId, userId))
      .orderBy(desc(skillAssessments.id))
      .limit(1);
    const latestAssessment = latestAssessmentRows[0]
      ? mapAssessmentResultRow(latestAssessmentRows[0])
      : null;

    const projectRows = await db.select().from(projects).orderBy(asc(projects.id));
    const catalogProjects = projectRows.map(mapProjectCatalogRow);

    const analysis = await generateCareerAnalysisWithAi(
      profile,
      career,
      latestAssessment,
      catalogProjects
    );

    const [inserted] = await db
      .insert(careerAnalyses)
      .values({
        userId,
        careerId: career.id,
        careerTitle: career.title,
        analysisJson: JSON.stringify(analysis),
        source: analysis.source,
      })
      .returning();

    res.status(201).json({
      analysis: {
        ...analysis,
        id: inserted.id,
        created_at: inserted.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('Career analysis error:', err);
    res.status(500).json({ error: 'Failed to generate career analysis.' });
  }
});

router.post('/generate-roadmap', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const userId = req.user!.userId;
    const overrideCareerId = req.body?.career_id ? Number(req.body.career_id) : undefined;

    const profileRows = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);
    const profileRow = profileRows[0];
    if (!profileRow) {
      res.status(400).json({ error: 'Please complete your student profile before generating a roadmap.' });
      return;
    }

    const { profile, career } = await getStudentTargetCareer(profileRow, overrideCareerId);
    if (!career) {
      res.status(404).json({ error: 'Target career not found.' });
      return;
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

    const generated = await generateRoadmapWithAi(profile, career, latestAnalysis);

    const [roadmapRow] = await db
      .insert(roadmaps)
      .values({
        userId,
        careerId: career.id,
        careerTitle: career.title,
        title: generated.title,
        totalWeeks: generated.total_weeks,
        source: generated.source,
        sourceNote: generated.source_note,
      })
      .returning();

    for (const phase of generated.phases) {
      for (const task of phase.tasks) {
        await db.insert(roadmapTasks).values({
          roadmapId: roadmapRow.id,
          phaseNumber: phase.phase_number,
          phaseTitle: phase.phase_title,
          estimatedDuration: phase.estimated_duration,
          skillsToLearnJson: JSON.stringify(phase.skills_to_learn),
          topicsJson: JSON.stringify(phase.topics),
          taskTitle: task.task_title,
          milestone: task.milestone,
          recommendedResource: task.recommended_resource,
          practicalActivity: task.practical_activity,
          isCompleted: false,
        });
      }
    }

    const taskRows = await db
      .select()
      .from(roadmapTasks)
      .where(eq(roadmapTasks.roadmapId, roadmapRow.id))
      .orderBy(asc(roadmapTasks.phaseNumber), asc(roadmapTasks.id));

    const tasks = taskRows.map(mapRoadmapTaskRow);
    const completedCount = tasks.filter((t) => t.is_completed).length;

    res.status(201).json({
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
    console.error('Generate roadmap error:', err);
    res.status(500).json({ error: 'Failed to generate learning roadmap.' });
  }
});

router.post('/recommend-projects', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const userId = req.user!.userId;
    const profileRows = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    const { profile, career } = profileRows[0]
      ? await getStudentTargetCareer(profileRows[0])
      : { profile: null, career: null };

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

    const projectRows = await db.select().from(projects).orderBy(asc(projects.id));
    const catalog = projectRows.map(mapProjectCatalogRow);

    const ranked = rankRecommendedProjects(
      catalog,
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
