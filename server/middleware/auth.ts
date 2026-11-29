import crypto from 'node:crypto';
import type { CookieOptions, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const IN_MEMORY_JWT_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  return process.env.JWT_SECRET?.trim() || IN_MEMORY_JWT_SECRET;
}

export interface JwtPayload {
  userId: number;
  email: string;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
  authViaCookie?: boolean;
}

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyAuthToken(token: string): JwtPayload {
  return jwt.verify(token, getJwtSecret()) as JwtPayload;
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function setAuthCookie(res: Response, token: string): void {
  const options: CookieOptions & { partitioned?: boolean } = {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
  res.cookie('devora_token', token, options);
}

export function clearAuthCookie(res: Response): void {
  const options: CookieOptions & { partitioned?: boolean } = {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
  };
  res.clearCookie('devora_token', options);
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  let token: string | undefined;
  let viaCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookieHeader(req.headers.cookie);
    if (cookies.devora_token) {
      token = cookies.devora_token;
      viaCookie = true;
    }
  }

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  // CSRF check for cookie-authenticated state-changing requests
  const method = req.method.toUpperCase();
  if (viaCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
    const origin = req.headers.origin;
    const expectedHost = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;

    let originMatches = false;
    if (origin && expectedHost) {
      try {
        const parsedOrigin = new URL(origin);
        originMatches = parsedOrigin.host === expectedHost;
      } catch {
        originMatches = false;
      }
    }

    if (!hasCustomHeader && !originMatches) {
      res.status(403).json({ error: 'Forbidden: cross-origin state mutation blocked.' });
      return;
    }
  }

  try {
    const decoded = verifyAuthToken(token);
    req.user = decoded;
    req.authViaCookie = viaCookie;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}
