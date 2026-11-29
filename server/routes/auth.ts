import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../database/db.ts';
import {
  clearAuthCookie,
  parseCookieHeader,
  requireAuth,
  setAuthCookie,
  signAuthToken,
  verifyAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { mapProfileRow } from '../utils/mappers.ts';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name, email, passwordHash);
    const userId = Number(result.lastInsertRowid);

    // Create initial empty student_profile linked to user
    db.prepare(`
      INSERT INTO student_profiles (
        user_id, full_name, education_level, degree, branch, academic_year,
        existing_skills_json, interests_json, programming_experience,
        preferred_roles_json, weekly_hours, target_timeline_weeks,
        career_goal, selected_career_id, onboarding_completed
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0)
    `).run(
      userId,
      name,
      'Undergraduate',
      '',
      '',
      '',
      '[]',
      '[]',
      'Beginner',
      '[]',
      8,
      12,
      ''
    );

    const userRow = db
      .prepare('SELECT id, name, email, created_at FROM users WHERE id = ?')
      .get(userId) as Record<string, unknown>;
    const profileRow = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown>;

    const token = signAuthToken({ userId, email, name });
    setAuthCookie(res, token);

    res.status(201).json({
      user: userRow,
      profile: mapProfileRow(profileRow),
      token,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed due to a server error.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_RE.test(email) || !password) {
      res.status(400).json({ error: 'Please provide both a valid email and password.' });
      return;
    }

    const userRow = db
      .prepare('SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?')
      .get(email) as { id: number; name: string; email: string; password_hash: string; created_at: string } | undefined;

    if (!userRow) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const profileRow = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userRow.id) as Record<string, unknown> | undefined;

    const token = signAuthToken({ userId: userRow.id, email: userRow.email, name: userRow.name });
    setAuthCookie(res, token);

    res.json({
      user: {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        created_at: userRow.created_at,
      },
      profile: profileRow ? mapProfileRow(profileRow) : null,
      token,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed due to a server error.' });
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/session', (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    let token: string | undefined;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      const cookies = parseCookieHeader(req.headers.cookie);
      if (cookies.devora_token) {
        token = cookies.devora_token;
      }
    }

    if (!token) {
      res.json({ authenticated: false, user: null, profile: null });
      return;
    }

    const decoded = verifyAuthToken(token);
    const userRow = db
      .prepare('SELECT id, name, email, created_at FROM users WHERE id = ?')
      .get(decoded.userId) as Record<string, unknown> | undefined;

    if (!userRow) {
      res.json({ authenticated: false, user: null, profile: null });
      return;
    }

    const profileRow = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(decoded.userId) as Record<string, unknown> | undefined;

    res.json({
      authenticated: true,
      user: userRow,
      profile: profileRow ? mapProfileRow(profileRow) : null,
    });
  } catch {
    res.json({ authenticated: false, user: null, profile: null });
  }
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const userRow = db
      .prepare('SELECT id, name, email, created_at FROM users WHERE id = ?')
      .get(userId) as Record<string, unknown> | undefined;

    if (!userRow) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const profileRow = db
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown> | undefined;

    res.json({
      user: userRow,
      profile: profileRow ? mapProfileRow(profileRow) : null,
    });
  } catch (err) {
    console.error('Auth me error:', err);
    res.status(500).json({ error: 'Failed to retrieve current session.' });
  }
});

export default router;
