import { Router } from 'express';
import { adminAuth } from '../../src/lib/firebase-admin.ts';
import { getOrCreateUser, getUserProfileByUserId } from '../../src/db/users.ts';
import { requireAuth, type AuthRequest } from '../../src/middleware/auth.ts';
import { mapProfileRow } from '../utils/mappers.ts';

const router = Router();

router.post('/logout', (_req, res) => {
  res.json({ ok: true });
});

router.get('/session', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.json({ authenticated: false, user: null, profile: null });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.json({ authenticated: false, user: null, profile: null });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const dbUser = await getOrCreateUser(
      decoded.uid,
      decoded.email || '',
      typeof decoded.name === 'string' ? decoded.name : ''
    );
    const profileRow = await getUserProfileByUserId(dbUser.id);

    res.json({
      authenticated: true,
      user: {
        id: dbUser.id,
        uid: dbUser.uid,
        name: dbUser.name,
        email: dbUser.email,
        created_at: dbUser.createdAt.toISOString(),
      },
      profile: profileRow ? mapProfileRow(profileRow) : null,
    });
  } catch (err) {
    console.error('Session check failed:', err);
    res.json({ authenticated: false, user: null, profile: null });
  }
});

router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.user!.dbUser;
    const profileRow = await getUserProfileByUserId(dbUser.id);

    res.json({
      user: {
        id: dbUser.id,
        uid: dbUser.uid,
        name: dbUser.name,
        email: dbUser.email,
        created_at: dbUser.createdAt.toISOString(),
      },
      profile: profileRow ? mapProfileRow(profileRow) : null,
    });
  } catch (err) {
    console.error('Auth me error:', err);
    res.status(500).json({ error: 'Failed to retrieve current session.' });
  }
});

export default router;
