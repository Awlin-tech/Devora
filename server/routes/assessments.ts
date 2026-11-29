import { Router } from 'express';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import {
  assessmentAnswers,
  assessmentQuestions,
  assessments,
  skillAssessments,
  studentProfiles,
} from '../../src/db/schema.ts';
import { ensureCatalogSeeded } from '../../src/db/seed.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { mapAssessmentResultRow, mapQuestionRow, safeJsonParse } from '../utils/mappers.ts';
import { scoreAssessment } from '../../src/utils/careerLogic.ts';

const router = Router();

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const assessmentRows = await db.select().from(assessments).orderBy(asc(assessments.id)).limit(1);
    const assessment = assessmentRows[0];

    if (!assessment) {
      res.status(404).json({ error: 'No active assessment found.' });
      return;
    }

    const questionRows = await db
      .select()
      .from(assessmentQuestions)
      .where(eq(assessmentQuestions.assessmentId, assessment.id))
      .orderBy(asc(assessmentQuestions.id));

    const historyRows = await db
      .select()
      .from(skillAssessments)
      .where(eq(skillAssessments.userId, req.user!.userId))
      .orderBy(desc(skillAssessments.id))
      .limit(10);

    res.json({
      assessment: {
        id: assessment.id,
        title: assessment.title,
        description: assessment.description,
      },
      questions: questionRows.map((row) => mapQuestionRow(row, false)),
      history: historyRows.map(mapAssessmentResultRow),
    });
  } catch (err) {
    console.error('Get assessment error:', err);
    res.status(500).json({ error: 'Failed to load skill assessment.' });
  }
});

router.post('/submit', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const userId = req.user!.userId;
    const body = req.body ?? {};
    const selfReportedSkills = Array.isArray(body.self_reported_skills)
      ? body.self_reported_skills.map((s: unknown) => String(s).trim()).filter(Boolean)
      : [];
    const experienceLevel = ['Beginner', 'Intermediate', 'Advanced'].includes(body.experience_level)
      ? String(body.experience_level)
      : 'Beginner';
    const rawAnswers = body.answers && typeof body.answers === 'object' ? body.answers : {};

    const assessmentRows = await db
      .select({ id: assessments.id })
      .from(assessments)
      .orderBy(asc(assessments.id))
      .limit(1);
    const assessment = assessmentRows[0];
    if (!assessment) {
      res.status(404).json({ error: 'Assessment definition not found.' });
      return;
    }

    const questionRows = await db
      .select()
      .from(assessmentQuestions)
      .where(eq(assessmentQuestions.assessmentId, assessment.id))
      .orderBy(asc(assessmentQuestions.id));

    const typedQuestions = questionRows.map((row) => ({
      ...mapQuestionRow(row, true),
      correct_option_index: row.correctOptionIndex,
    }));

    const numericAnswers: Record<number, number> = {};
    for (const q of typedQuestions) {
      const val = rawAnswers[String(q.id)] ?? rawAnswers[q.id];
      if (typeof val === 'number' && Number.isInteger(val)) {
        numericAnswers[q.id] = val;
      }
    }

    if (Object.keys(numericAnswers).length < typedQuestions.length) {
      res.status(400).json({
        error: `Please answer all ${typedQuestions.length} multiple-choice questions before submitting.`,
      });
      return;
    }

    const scored = scoreAssessment(typedQuestions, numericAnswers);

    const [savedRow] = await db
      .insert(skillAssessments)
      .values({
        userId,
        assessmentId: assessment.id,
        selfReportedSkillsJson: JSON.stringify(selfReportedSkills),
        experienceLevel,
        quizScorePercentage: scored.quizScorePercentage,
        correctCount: scored.correctCount,
        totalQuestions: scored.totalQuestions,
        categoryBreakdownJson: JSON.stringify(scored.categoryBreakdown),
      })
      .returning();

    for (const q of typedQuestions) {
      const chosen = numericAnswers[q.id];
      await db.insert(assessmentAnswers).values({
        skillAssessmentId: savedRow.id,
        questionId: q.id,
        selectedOptionIndex: chosen,
        isCorrect: chosen === q.correct_option_index,
      });
    }

    if (selfReportedSkills.length > 0) {
      const profileRows = await db
        .select({ existingSkillsJson: studentProfiles.existingSkillsJson })
        .from(studentProfiles)
        .where(eq(studentProfiles.userId, userId))
        .limit(1);

      if (profileRows[0]) {
        const current = safeJsonParse<string[]>(profileRows[0].existingSkillsJson, []);
        const merged = Array.from(new Set([...current, ...selfReportedSkills]));
        await db
          .update(studentProfiles)
          .set({
            existingSkillsJson: JSON.stringify(merged),
            programmingExperience: experienceLevel,
            updatedAt: new Date(),
          })
          .where(eq(studentProfiles.userId, userId));
      }
    }

    res.status(201).json({
      result: mapAssessmentResultRow(savedRow),
    });
  } catch (err) {
    console.error('Submit assessment error:', err);
    res.status(500).json({ error: 'Failed to submit skill assessment.' });
  }
});

export default router;
