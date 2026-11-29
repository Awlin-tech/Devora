import { GoogleGenAI, Type } from '@google/genai';
import type {
  AssessmentResult,
  Career,
  CareerAnalysisData,
  ProjectCatalogItem,
  StudentProfile,
} from '../../src/types/devora.ts';
import {
  buildRuleBasedAnalysis,
  buildRuleBasedRoadmap,
  validateAnalysisPayload,
  validateRoadmapPayload,
  type GeneratedRoadmapPayload,
} from '../../src/utils/careerLogic.ts';

const SYSTEM_INSTRUCTION =
  "You are Devora's career development assistant. Analyse the student's educational background, interests, existing skills, assessment results, target career and available learning time. Identify realistic skill gaps, explain why they matter, prioritise them and create an actionable learning roadmap. Recommend practical projects that help the student develop the missing skills. Avoid generic recommendations. Return structured JSON matching the requested schema. Never guarantee employment or claim certainty about career suitability.";

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function generateCareerAnalysisWithAi(
  profile: StudentProfile,
  career: Career,
  latestAssessment: AssessmentResult | null,
  catalogProjects: ProjectCatalogItem[]
): Promise<CareerAnalysisData> {
  const ai = getAiClient();
  if (!ai) {
    return buildRuleBasedAnalysis(profile, career, latestAssessment, catalogProjects);
  }

  const promptPayload = {
    student: {
      education_level: profile.education_level,
      degree: profile.degree,
      branch: profile.branch,
      academic_year: profile.academic_year,
      existing_skills: profile.existing_skills,
      interests: profile.interests,
      programming_experience: profile.programming_experience,
      weekly_hours: profile.weekly_hours,
      target_timeline_weeks: profile.target_timeline_weeks,
      career_goal: profile.career_goal,
    },
    target_career: {
      title: career.title,
      required_skills: career.required_skills,
      popular_technologies: career.popular_technologies,
    },
    latest_assessment: latestAssessment
      ? {
          quiz_score_percentage: latestAssessment.quiz_score_percentage,
          self_reported_skills: latestAssessment.self_reported_skills,
          category_breakdown: latestAssessment.category_breakdown,
        }
      : null,
    available_projects_to_reference: catalogProjects.map((p) => ({
      title: p.title,
      category: p.category,
      difficulty: p.difficulty,
      required_skills: p.required_skills,
    })),
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyse this student profile and produce a personalized skill-gap analysis for ${career.title}:\n${JSON.stringify(promptPayload)}`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            career_title: { type: Type.STRING },
            suitability_insights: { type: Type.STRING },
            existing_strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            missing_skills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skill: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  next_action: { type: Type.STRING },
                },
                required: ['skill', 'priority', 'reason', 'next_action'],
              },
            },
            recommended_learning_order: { type: Type.ARRAY, items: { type: Type.STRING } },
            personalised_next_steps: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggested_projects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  target_skills: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['title', 'reason', 'target_skills'],
              },
            },
          },
          required: [
            'career_title',
            'suitability_insights',
            'existing_strengths',
            'missing_skills',
            'recommended_learning_order',
            'personalised_next_steps',
            'suggested_projects',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    // Normalize priority casing defensively before strict validation
    if (Array.isArray(parsed?.missing_skills)) {
      parsed.missing_skills = parsed.missing_skills.map((m: Record<string, unknown>) => {
        const rawP = String(m.priority || 'Medium').toLowerCase();
        const priority = rawP === 'high' ? 'High' : rawP === 'low' ? 'Low' : 'Medium';
        return { ...m, priority };
      });
    }

    if (validateAnalysisPayload(parsed)) {
      return {
        ...parsed,
        source: 'gemini_ai',
        source_note: 'Generated by Gemini AI (gemini-4-hydrogen) from your profile and assessment.',
      };
    }

    console.warn('Gemini analysis failed schema validation; falling back to rule-based engine.');
    return buildRuleBasedAnalysis(profile, career, latestAssessment, catalogProjects);
  } catch (err) {
    console.warn('Gemini career analysis unavailable, using rule-based fallback:', err instanceof Error ? err.message : err);
    return buildRuleBasedAnalysis(profile, career, latestAssessment, catalogProjects);
  }
}

export async function generateRoadmapWithAi(
  profile: StudentProfile,
  career: Career,
  analysis: CareerAnalysisData | null
): Promise<GeneratedRoadmapPayload & { source: 'gemini_ai' | 'rule_based_fallback'; source_note: string }> {
  const ai = getAiClient();
  if (!ai) {
    return buildRuleBasedRoadmap(profile, career, analysis);
  }

  const promptPayload = {
    student: {
      degree: profile.degree,
      branch: profile.branch,
      academic_year: profile.academic_year,
      existing_skills: profile.existing_skills,
      programming_experience: profile.programming_experience,
      weekly_hours: profile.weekly_hours,
      target_timeline_weeks: profile.target_timeline_weeks,
    },
    target_career: career.title,
    missing_skills: analysis?.missing_skills ?? career.required_skills.map((s) => ({ skill: s, priority: 'High' })),
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate a structured 4-phase personalised learning roadmap with 2 concrete tasks per phase for this student:\n${JSON.stringify(promptPayload)}`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            total_weeks: { type: Type.INTEGER },
            phases: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  phase_number: { type: Type.INTEGER },
                  phase_title: { type: Type.STRING },
                  estimated_duration: { type: Type.STRING },
                  skills_to_learn: { type: Type.ARRAY, items: { type: Type.STRING } },
                  topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                  tasks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        task_title: { type: Type.STRING },
                        milestone: { type: Type.STRING },
                        recommended_resource: { type: Type.STRING },
                        practical_activity: { type: Type.STRING },
                      },
                      required: ['task_title', 'milestone', 'recommended_resource', 'practical_activity'],
                    },
                  },
                },
                required: [
                  'phase_number',
                  'phase_title',
                  'estimated_duration',
                  'skills_to_learn',
                  'topics',
                  'tasks',
                ],
              },
            },
          },
          required: ['title', 'total_weeks', 'phases'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    if (validateRoadmapPayload(parsed)) {
      return {
        ...parsed,
        source: 'gemini_ai',
        source_note: 'Generated by Gemini AI (gemini-4-hydrogen) from your skill gaps and weekly schedule.',
      };
    }

    console.warn('Gemini roadmap failed schema validation; falling back to rule-based engine.');
    return buildRuleBasedRoadmap(profile, career, analysis);
  } catch (err) {
    console.warn('Gemini roadmap generation unavailable, using rule-based fallback:', err instanceof Error ? err.message : err);
    return buildRuleBasedRoadmap(profile, career, analysis);
  }
}
