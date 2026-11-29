import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { studentProfiles, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, name: string) {
  try {
    const safeName = name.trim() || email.split('@')[0] || 'Student';
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name: safeName,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
        },
      })
      .returning();

    const user = result[0];

    await db
      .insert(studentProfiles)
      .values({
        userId: user.id,
        fullName: user.name || safeName,
        educationLevel: 'Undergraduate',
        degree: '',
        branch: '',
        academicYear: '',
        existingSkillsJson: '[]',
        interestsJson: '[]',
        programmingExperience: 'Beginner',
        preferredRolesJson: '[]',
        weeklyHours: 8,
        targetTimelineWeeks: 12,
        careerGoal: '',
        selectedCareerId: null,
        onboardingCompleted: false,
      })
      .onConflictDoNothing({ target: studentProfiles.userId });

    return user;
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export async function getUserProfileByUserId(userId: number) {
  try {
    const rows = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in getUserProfileByUserId:', error);
    throw new Error('Failed to load student profile.', { cause: error });
  }
}
