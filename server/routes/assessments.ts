import { Router } from 'express';
import { db } from '../database/db.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { mapAssessmentResultRow, mapQuestionRow } from '../utils/mappers.ts';
import { scoreAssessment } from '../../src/utils/careerLogic.ts';

const router = Router();

router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const assessment = db
      .prepare('SELECT * FROM assessments ORDER BY id ASC LIMIT 1')
      .get() as { id: number; title: string; description: string } | undefined;

    if (!assessment) {
      res.status(404).json({ error: 'No active assessment found.' });
      return;
    }

    const questionRows = db
      .prepare('SELECT * FROM assessment_questions WHERE assessment_id = ? ORDER BY id ASC')
      .all(assessment.id) as Array<Record<string, unknown>>;

    const historyRows = db
      .prepare('SELECT * FROM skill_assessments WHERE user_id = ? ORDER BY id DESC LIMIT 10')
      .all(req.user!.userId) as Array<Record<string, unknown>>;

    res.json({
      assessment,
      questions: questionRows.map((row) => mapQuestionRow(row, false)),
      history: historyRows.map(mapAssessmentResultRow),
    });
  } catch (err) {
    console.error('Get assessment error:', err);
    res.status(500).json({ error: 'Failed to load skill assessment.' });
  }
});

router.post('/submit', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const body = req.body ?? {};
    const selfReportedSkills = Array.isArray(body.self_reported_skills)
      ? body.self_reported_skills.map((s: unknown) => String(s).trim()).filter(Boolean)
      : [];
    const experienceLevel = ['Beginner', 'Intermediate', 'Advanced'].includes(body.experience_level)
      ? String(body.experience_level)
      : 'Beginner';
    const rawAnswers = body.answers && typeof body.answers === 'object' ? body.answers : {};

    const assessment = db
      .prepare('SELECT id FROM assessments ORDER BY id ASC LIMIT 1')
      .get() as { id: number } | undefined;
    if (!assessment) {
      res.status(404).json({ error: 'Assessment definition not found.' });
      return;
    }

    const questionRows = db
      .prepare('SELECT * FROM assessment_questions WHERE assessment_id = ? ORDER BY id ASC')
      .all(assessment.id) as Array<Record<string, unknown>>;

    const typedQuestions = questionRows.map((row) => ({
      ...mapQuestionRow(row, true),
      correct_option_index: Number(row.correct_option_index),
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

    const insertResult = db
      .prepare(`
        INSERT INTO skill_assessments (
          user_id, assessment_id, self_reported_skills_json, experience_level,
          quiz_score_percentage, correct_count, total_questions, category_breakdown_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        userId,
        assessment.id,
        JSON.stringify(selfReportedSkills),
        experienceLevel,
        scored.quizScorePercentage,
        scored.correctCount,
        scored.totalQuestions,
        JSON.stringify(scored.categoryBreakdown)
      );

    const skillAssessmentId = Number(insertResult.lastInsertRowid);
    const insertAnswer = db.prepare(`
      INSERT INTO assessment_answers (
        skill_assessment_id, question_id, selected_option_index, is_correct
      ) VALUES (?, ?, ?, ?)
    `);

    for (const q of typedQuestions) {
      const chosen = numericAnswers[q.id];
      const isCorrect = chosen === q.correct_option_index ? 1 : 0;
      insertAnswer.run(skillAssessmentId, q.id, chosen, isCorrect);
    }

    // Merge newly self-reported skills into student profile if they exist
    if (selfReportedSkills.length > 0) {
      const profileRow = db
        .prepare('SELECT existing_skills_json FROM student_profiles WHERE user_id = ?')
        .get(userId) as { existing_skills_json: string } | undefined;
      if (profileRow) {
        const current = JSON.parse(profileRow.existing_skills_json || '[]') as string[];
        const merged = Array.from(new Set([...current, ...selfReportedSkills]));
        db.prepare(
          "UPDATE student_profiles SET existing_skills_json = ?, programming_experience = ?, updated_at = datetime('now') WHERE user_id = ?"
        ).run(JSON.stringify(merged), experienceLevel, userId);
      }
    }

    const savedRow = db
      .prepare('SELECT * FROM skill_assessments WHERE id = ?')
      .get(skillAssessmentId) as Record<string, unknown>;

    res.status(201).json({
      result: mapAssessmentResultRow(savedRow),
    });
  } catch (err) {
    console.error('Submit assessment error:', err);
    res.status(500).json({ error: 'Failed to submit skill assessment.' });
  }
});

export default router;
