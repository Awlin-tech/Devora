import { Router } from 'express';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import {
  careerAnalyses,
  careers,
  portfolioProjects,
  projects,
  projectTasks,
  roadmaps,
  roadmapTasks,
  skillAssessments,
  studentProfiles,
  studentProjects,
} from '../../src/db/schema.ts';
import { ensureCatalogSeeded } from '../../src/db/seed.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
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

router.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureCatalogSeeded();
    const userId = req.user!.userId;

    const profileRows = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);
    const profile = profileRows[0] ? mapProfileRow(profileRows[0]) : null;

    let selectedCareer = null;
    if (profile?.selected_career_id) {
      const cRows = await db
        .select()
        .from(careers)
        .where(eq(careers.id, profile.selected_career_id))
        .limit(1);
      if (cRows[0]) selectedCareer = mapCareerRow(cRows[0]);
    }

    const assessmentRows = await db
      .select()
      .from(skillAssessments)
      .where(eq(skillAssessments.userId, userId))
      .orderBy(desc(skillAssessments.id))
      .limit(1);
    const latestAssessment = assessmentRows[0] ? mapAssessmentResultRow(assessmentRows[0]) : null;

    const analysisRows = await db
      .select()
      .from(careerAnalyses)
      .where(eq(careerAnalyses.userId, userId))
      .orderBy(desc(careerAnalyses.id))
      .limit(1);
    const analysisRow = analysisRows[0];
    const latestAnalysis = analysisRow
      ? {
          ...safeJsonParse<CareerAnalysisData>(analysisRow.analysisJson, null as unknown as CareerAnalysisData),
          id: analysisRow.id,
          created_at: analysisRow.createdAt.toISOString(),
        }
      : null;

    const roadmapRows = await db
      .select()
      .from(roadmaps)
      .where(eq(roadmaps.userId, userId))
      .orderBy(desc(roadmaps.id))
      .limit(1);
    const roadmapRow = roadmapRows[0];

    const roadmapTaskRows = roadmapRow
      ? await db
          .select()
          .from(roadmapTasks)
          .where(eq(roadmapTasks.roadmapId, roadmapRow.id))
          .orderBy(asc(roadmapTasks.phaseNumber), asc(roadmapTasks.id))
      : [];
    const mappedRoadmapTasks = roadmapTaskRows.map(mapRoadmapTaskRow);

    const completedRoadmapTasks = mappedRoadmapTasks.filter((t) => t.is_completed).length;
    const upcomingMilestones = Array.from(
      new Set(mappedRoadmapTasks.filter((t) => !t.is_completed).map((t) => t.milestone))
    ).slice(0, 4);
    const nextRoadmapTask = mappedRoadmapTasks.find((t) => !t.is_completed) ?? null;

    const spJoined = await db
      .select({
        sp: studentProjects,
        project: projects,
      })
      .from(studentProjects)
      .innerJoin(projects, eq(projects.id, studentProjects.projectId))
      .where(eq(studentProjects.userId, userId))
      .orderBy(desc(studentProjects.startedAt), desc(studentProjects.id));

    const allBuilds = [];
    for (const row of spJoined) {
      const ptRows = await db
        .select()
        .from(projectTasks)
        .where(eq(projectTasks.studentProjectId, row.sp.id))
        .orderBy(asc(projectTasks.stepOrder), asc(projectTasks.id));
      allBuilds.push(
        mapStudentProjectRow(row.sp, row.project, ptRows.map(mapProjectTaskRow))
      );
    }

    const activeProjects = allBuilds.filter((b) => b.status === 'active');
    const completedProjects = allBuilds.filter((b) => b.status === 'completed');

    const [{ count: portfolioCount }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(portfolioProjects)
      .where(eq(portfolioProjects.userId, userId));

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
        id: roadmapRow ? roadmapRow.id : null,
        title: roadmapRow ? roadmapRow.title : 'No roadmap generated yet',
        totalTasks: mappedRoadmapTasks.length,
        completedTasks: completedRoadmapTasks,
        completionPercentage: calculateCompletionPercentage(completedRoadmapTasks, mappedRoadmapTasks.length),
        upcomingMilestones,
        nextTask: nextRoadmapTask,
      },
      projects: {
        active: activeProjects,
        completed: completedProjects,
        totalBuilds: allBuilds.length,
      },
      portfolioCount,
      recommendedNextAction,
      recentActivity: recentActivity.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 5),
    };

    res.json(summary);
  } catch (err) {
    console.error('Dashboard summary error:', err);
    res.status(500).json({ error: 'Failed to load dashboard summary.' });
  }
});

router.get('/analytics', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;

    const roadmapRows = await db
      .select()
      .from(roadmaps)
      .where(eq(roadmaps.userId, userId))
      .orderBy(desc(roadmaps.id))
      .limit(1);
    const roadmapRow = roadmapRows[0];

    const roadmapTaskRows = roadmapRow
      ? await db
          .select()
          .from(roadmapTasks)
          .where(eq(roadmapTasks.roadmapId, roadmapRow.id))
          .orderBy(asc(roadmapTasks.phaseNumber), asc(roadmapTasks.id))
      : [];
    const mappedRoadmapTasks = roadmapTaskRows.map(mapRoadmapTaskRow);

    const phaseBreakdownMap = new Map<number, { phase: string; completed: number; remaining: number }>();
    for (const t of mappedRoadmapTasks) {
      const existing = phaseBreakdownMap.get(t.phase_number) ?? {
        phase: `Phase ${t.phase_number}`,
        completed: 0,
        remaining: 0,
      };
      if (t.is_completed) existing.completed += 1;
      else existing.remaining += 1;
      phaseBreakdownMap.set(t.phase_number, existing);
    }

    const assessmentRows = await db
      .select()
      .from(skillAssessments)
      .where(eq(skillAssessments.userId, userId))
      .orderBy(asc(skillAssessments.id));
    const assessmentHistory = assessmentRows.map(mapAssessmentResultRow);

    const spJoined = await db
      .select({
        sp: studentProjects,
        project: projects,
      })
      .from(studentProjects)
      .innerJoin(projects, eq(projects.id, studentProjects.projectId))
      .where(eq(studentProjects.userId, userId))
      .orderBy(desc(studentProjects.startedAt));

    const projectBuilds = [];
    for (const row of spJoined) {
      const ptRows = await db
        .select()
        .from(projectTasks)
        .where(eq(projectTasks.studentProjectId, row.sp.id))
        .orderBy(asc(projectTasks.stepOrder), asc(projectTasks.id));
      projectBuilds.push(
        mapStudentProjectRow(row.sp, row.project, ptRows.map(mapProjectTaskRow))
      );
    }

    const completedRoadmap = mappedRoadmapTasks.filter((t) => t.is_completed).length;

    res.json({
      roadmapStats: {
        completedTasks: completedRoadmap,
        remainingTasks: mappedRoadmapTasks.length - completedRoadmap,
        totalTasks: mappedRoadmapTasks.length,
        completionPercentage: calculateCompletionPercentage(completedRoadmap, mappedRoadmapTasks.length),
        phaseBreakdown: Array.from(phaseBreakdownMap.values()),
        milestonesCompleted: mappedRoadmapTasks.filter((t) => t.is_completed).map((t) => t.milestone),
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
