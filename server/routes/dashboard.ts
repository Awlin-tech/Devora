import { Router } from 'express';
import { db } from '../database/db.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  mapAssessmentResultRow,
  mapCareerRow,
  mapProfileRow,
  mapProjectTaskRow,
  mapRoadmapTaskRow,
  mapStudentProjectRow,
  safeJsonParse,
} from '../utils/mappers.ts';
import { calculateCompletionPercentage } from '../../src/utils/careerLogic.ts';
import type { CareerAnalysisData, DashboardSummary } from '../../src/types/devora.ts';

const router = Router();

router.get('/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;

    const profileRow = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown> | undefined;
    const profile = profileRow ? mapProfileRow(profileRow) : null;

    let selectedCareer = null;
    if (profile?.selected_career_id) {
      const cRow = db
        .prepare('SELECT * FROM careers WHERE id = ?')
        .get(profile.selected_career_id) as Record<string, unknown> | undefined;
      if (cRow) selectedCareer = mapCareerRow(cRow);
    }

    const assessmentRow = db
      .prepare('SELECT * FROM skill_assessments WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;
    const latestAssessment = assessmentRow ? mapAssessmentResultRow(assessmentRow) : null;

    const analysisRow = db
      .prepare('SELECT * FROM career_analyses WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;
    const latestAnalysis = analysisRow
      ? {
          ...safeJsonParse<CareerAnalysisData>(analysisRow.analysis_json, null as unknown as CareerAnalysisData),
          id: Number(analysisRow.id),
          created_at: String(analysisRow.created_at),
        }
      : null;

    const roadmapRow = db
      .prepare('SELECT * FROM roadmaps WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;
    const roadmapTasks = roadmapRow
      ? (
          db
            .prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY phase_number ASC, id ASC')
            .all(Number(roadmapRow.id)) as Array<Record<string, unknown>>
        ).map(mapRoadmapTaskRow)
      : [];

    const completedRoadmapTasks = roadmapTasks.filter((t) => t.is_completed).length;
    const upcomingMilestones = Array.from(
      new Set(roadmapTasks.filter((t) => !t.is_completed).map((t) => t.milestone))
    ).slice(0, 4);
    const nextRoadmapTask = roadmapTasks.find((t) => !t.is_completed) ?? null;

    const spRows = db
      .prepare(`
        SELECT sp.*, p.title, p.category, p.difficulty, p.estimated_duration,
               p.description, p.technologies_json, p.required_skills_json
        FROM student_projects sp
        JOIN projects p ON p.id = sp.project_id
        WHERE sp.user_id = ?
        ORDER BY sp.started_at DESC, sp.id DESC
      `)
      .all(userId) as Array<Record<string, unknown>>;

    const allBuilds = spRows.map((row) => {
      const tasks = (
        db
          .prepare('SELECT * FROM project_tasks WHERE student_project_id = ? ORDER BY step_order ASC, id ASC')
          .all(Number(row.id)) as Array<Record<string, unknown>>
      ).map(mapProjectTaskRow);
      return mapStudentProjectRow(row, tasks);
    });

    const activeProjects = allBuilds.filter((b) => b.status === 'active');
    const completedProjects = allBuilds.filter((b) => b.status === 'completed');

    const portfolioCountRow = db
      .prepare('SELECT COUNT(*) as count FROM portfolio_projects WHERE user_id = ?')
      .get(userId) as { count: number };

    // Determine single concrete recommended next action
    let recommendedNextAction = {
      title: 'Complete Student Onboarding',
      description: 'Tell Devora your academic background, skills, and target role to unlock tailored guidance.',
      ctaLabel: 'Complete Onboarding',
      ctaPath: '/onboarding',
    };

    if (profile?.onboarding_completed && !selectedCareer) {
      recommendedNextAction = {
        title: 'Choose Your Target Career',
        description: 'Explore 10 technology career paths and lock in your target role.',
        ctaLabel: 'Explore Careers',
        ctaPath: '/careers',
      };
    } else if (profile?.onboarding_completed && !latestAssessment) {
      recommendedNextAction = {
        title: 'Take the Skill Assessment',
        description: 'Benchmark your core fundamentals so Devora can distinguish quiz performance from self-reported skills.',
        ctaLabel: 'Start Assessment',
        ctaPath: '/assessment',
      };
    } else if (!latestAnalysis) {
      recommendedNextAction = {
        title: 'Run AI Career Intelligence',
        description: 'Generate your skill-gap breakdown and ranked missing skills for your target career.',
        ctaLabel: 'Analyse Skill Gaps',
        ctaPath: '/analysis',
      };
    } else if (!roadmapRow) {
      recommendedNextAction = {
        title: 'Generate Personalised Roadmap',
        description: 'Turn your skill gaps into a week-by-week learning plan matched to your schedule.',
        ctaLabel: 'Build Roadmap',
        ctaPath: '/roadmap',
      };
    } else if (activeProjects.length === 0) {
      recommendedNextAction = {
        title: 'Start Your First Guided Project',
        description: 'Pick a recommended project and click Build This to prove your new skills.',
        ctaLabel: 'Discover Projects',
        ctaPath: '/projects',
      };
    } else {
      recommendedNextAction = {
        title: `Continue "${activeProjects[0].title}"`,
        description: `${activeProjects[0].completion_percentage}% complete — finish your next task in Build Workspace.`,
        ctaLabel: 'Continue Building',
        ctaPath: `/workspace/${activeProjects[0].id}`,
      };
    }

    const recentActivity: DashboardSummary['recentActivity'] = [];
    for (const sp of allBuilds.slice(0, 3)) {
      recentActivity.push({
        type: 'project',
        label: `${sp.status === 'completed' ? 'Completed' : 'Building'} ${sp.title} (${sp.completion_percentage}%)`,
        timestamp: sp.completed_at || sp.started_at,
      });
    }
    if (latestAssessment) {
      recentActivity.push({
        type: 'assessment',
        label: `Skill assessment scored ${latestAssessment.quiz_score_percentage}% (${latestAssessment.correct_count}/${latestAssessment.total_questions})`,
        timestamp: latestAssessment.created_at,
      });
    }
    if (latestAnalysis) {
      recentActivity.push({
        type: 'analysis',
        label: `Career analysis generated for ${latestAnalysis.career_title}`,
        timestamp: latestAnalysis.created_at || new Date().toISOString(),
      });
    }

    const summary: DashboardSummary = {
      profile,
      selectedCareer,
      latestAssessment,
      latestAnalysis,
      roadmap: {
        id: roadmapRow ? Number(roadmapRow.id) : null,
        title: roadmapRow ? String(roadmapRow.title) : 'No roadmap generated yet',
        totalTasks: roadmapTasks.length,
        completedTasks: completedRoadmapTasks,
        completionPercentage: calculateCompletionPercentage(completedRoadmapTasks, roadmapTasks.length),
        upcomingMilestones,
        nextTask: nextRoadmapTask,
      },
      projects: {
        active: activeProjects,
        completed: completedProjects,
        totalBuilds: allBuilds.length,
      },
      portfolioCount: Number(portfolioCountRow.count),
      recommendedNextAction,
      recentActivity: recentActivity.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 5),
    };

    res.json(summary);
  } catch (err) {
    console.error('Dashboard summary error:', err);
    res.status(500).json({ error: 'Failed to load dashboard summary.' });
  }
});

router.get('/analytics', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;

    const roadmapRow = db
      .prepare('SELECT * FROM roadmaps WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;

    const roadmapTasks = roadmapRow
      ? (
          db
            .prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY phase_number ASC, id ASC')
            .all(Number(roadmapRow.id)) as Array<Record<string, unknown>>
        ).map(mapRoadmapTaskRow)
      : [];

    const phaseBreakdownMap = new Map<number, { phase: string; completed: number; remaining: number }>();
    for (const t of roadmapTasks) {
      const existing = phaseBreakdownMap.get(t.phase_number) ?? {
        phase: `Phase ${t.phase_number}`,
        completed: 0,
        remaining: 0,
      };
      if (t.is_completed) existing.completed += 1;
      else existing.remaining += 1;
      phaseBreakdownMap.set(t.phase_number, existing);
    }

    const assessmentHistory = (
      db
        .prepare('SELECT * FROM skill_assessments WHERE user_id = ? ORDER BY id ASC')
        .all(userId) as Array<Record<string, unknown>>
    ).map(mapAssessmentResultRow);

    const spRows = db
      .prepare(`
        SELECT sp.*, p.title, p.category, p.difficulty, p.estimated_duration,
               p.description, p.technologies_json, p.required_skills_json
        FROM student_projects sp
        JOIN projects p ON p.id = sp.project_id
        WHERE sp.user_id = ?
        ORDER BY sp.started_at DESC
      `)
      .all(userId) as Array<Record<string, unknown>>;

    const projectBuilds = spRows.map((row) => {
      const tasks = (
        db
          .prepare('SELECT * FROM project_tasks WHERE student_project_id = ? ORDER BY step_order ASC, id ASC')
          .all(Number(row.id)) as Array<Record<string, unknown>>
      ).map(mapProjectTaskRow);
      return mapStudentProjectRow(row, tasks);
    });

    const completedRoadmap = roadmapTasks.filter((t) => t.is_completed).length;

    res.json({
      roadmapStats: {
        completedTasks: completedRoadmap,
        remainingTasks: roadmapTasks.length - completedRoadmap,
        totalTasks: roadmapTasks.length,
        completionPercentage: calculateCompletionPercentage(completedRoadmap, roadmapTasks.length),
        phaseBreakdown: Array.from(phaseBreakdownMap.values()),
        milestonesCompleted: roadmapTasks.filter((t) => t.is_completed).map((t) => t.milestone),
      },
      projectStats: {
        activeCount: projectBuilds.filter((p) => p.status === 'active').length,
        completedCount: projectBuilds.filter((p) => p.status === 'completed').length,
        builds: projectBuilds.map((p) => ({
          id: p.id,
          title: p.title,
          status: p.status,
          completion_percentage: p.completion_percentage,
          completed_tasks: p.tasks.filter((t) => t.is_completed).length,
          total_tasks: p.tasks.length,
        })),
      },
      assessmentHistory,
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Failed to load progress analytics.' });
  }
});

export default router;
