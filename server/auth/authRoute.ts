import { createHash, randomBytes, randomUUID } from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { hashPassword, loadUsers, saveUsers, verifyPassword } from './store.ts';
import { protocol, score } from '../rules/colorVisionProtocol.ts';

type Role = 'user' | 'admin';
interface Session {
  role: Role;
  userId: string;
  expires: number;
}

const COOKIE = 'eyecare_session';
const TTL_MS = 8 * 60 * 60 * 1000;
// Sessions live in memory, so everyone signs in again after a server restart.
const sessions = new Map<string, Session>();
const attempts = new Map<string, number[]>();

const digest = (token: string) => createHash('sha256').update(token).digest('hex');

function readToken(req: Request): string {
  const match = (req.headers.cookie ?? '').match(new RegExp(`(?:^|; )${COOKIE}=([a-f0-9]+)`));
  return match?.[1] ?? '';
}

function getSession(req: Request): Session | null {
  const session = sessions.get(digest(readToken(req)));
  return session && session.expires > Date.now() ? session : null;
}

function startSession(res: Response, role: Role, userId: string) {
  const token = randomBytes(32).toString('hex');
  sessions.set(digest(token), { role, userId, expires: Date.now() + TTL_MS });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: TTL_MS,
  });
}

export function requireRole(role?: Role) {
  return (req: Request, res: Response, next: NextFunction) => {
    const session = getSession(req);
    if (!session) {
      res.status(401).json({ error: 'Please sign in.' });
    } else if (role && session.role !== role) {
      res.status(403).json({ error: 'You do not have access to this.' });
    } else {
      res.locals.session = session;
      next();
    }
  };
}

function limitAttempts(req: Request, res: Response, next: NextFunction) {
  const key = req.ip ?? 'unknown';
  const recent = (attempts.get(key) ?? []).filter((t) => t > Date.now() - 5 * 60 * 1000);
  if (recent.length >= 20) {
    res.status(429).json({ error: 'Too many attempts. Wait a few minutes.' });
    return;
  }
  attempts.set(key, [...recent, Date.now()]);
  next();
}

const credentials = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(200),
  password: z.string().min(8, 'Password needs at least 8 characters.').max(200),
});
const registration = credentials.extend({
  name: z.string().trim().min(1, 'Enter your name.').max(100),
});

const text = z.string().max(3000);
const list = z.array(text).max(40);
const syncSchema = z.object({
  profile: z.record(z.string(), z.union([z.string().max(3000), z.number(), z.boolean()])).nullable(),
  reports: z
    .array(
      z
        .object({
          id: text,
          createdAt: text,
          urgency: z.enum(['emergency', 'same_day', 'routine', 'uncertain']),
          symptomsReported: list,
          redFlags: list,
          riskFlagsTriggered: list,
        })
        .passthrough()
    )
    .max(100),
});

const router = express.Router();
router.use(express.json({ limit: '1mb' }));

router.post('/register', limitAttempts, (req, res) => {
  const parsed = registration.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return;
  }
  const { name, email, password } = parsed.data;
  const users = loadUsers();
  if (users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const now = new Date().toISOString();
  const user = {
    id: randomUUID(), name, email, passwordHash: hashPassword(password),
    createdAt: now, lastLoginAt: now, profile: null, reports: [],
  };
  saveUsers([...users, user]);
  startSession(res, 'user', user.id);
  res.status(201).json({ name, email, role: 'user', profile: null, reports: [] });
});

router.post('/login', limitAttempts, (req, res) => {
  const parsed = credentials.safeParse(req.body);
  const users = loadUsers();
  const user = parsed.success ? users.find((u) => u.email === parsed.data.email) : undefined;
  if (!parsed.success || !user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Incorrect email or password.' });
    return;
  }
  user.lastLoginAt = new Date().toISOString();
  saveUsers(users);
  startSession(res, 'user', user.id);
  const { name, email, profile, reports } = user;
  res.json({ name, email, role: 'user', profile, reports });
});

router.post('/admin/login', limitAttempts, (req, res) => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 8) {
    res.status(503).json({ error: 'Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in .env.' });
    return;
  }
  const parsed = credentials.safeParse(req.body);
  if (
    !parsed.success ||
    parsed.data.email !== email ||
    !verifyPassword(parsed.data.password, hashPassword(password))
  ) {
    res.status(401).json({ error: 'Incorrect email or password.' });
    return;
  }
  startSession(res, 'admin', 'admin');
  res.json({ name: 'Administrator', email, role: 'admin' });
});

router.post('/logout', (req, res) => {
  sessions.delete(digest(readToken(req)));
  res.clearCookie(COOKIE);
  res.json({ ok: true });
});

router.get('/me', requireRole(), (_req, res) => {
  res.json({ role: (res.locals.session as Session).role });
});

router.put('/data', requireRole('user'), (req, res) => {
  const parsed = syncSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid data.' });
    return;
  }
  const users = loadUsers();
  const user = users.find((u) => u.id === (res.locals.session as Session).userId);
  if (!user) {
    res.status(401).json({ error: 'Account no longer exists.' });
    return;
  }
  user.profile = parsed.data.profile ?? user.profile;
  user.reports = parsed.data.reports;
  saveUsers(users);
  res.json({ ok: true });
});

const colorSchema = z.object({
  submissionId: z.string().uuid(),
  answers: z.record(z.string().max(40), z.union([
    z.object({ value: z.string().max(20) }),
    z.object({ cannot: z.literal(true) }),
    z.object({ traced: z.literal(true) }),
  ])),
  symptomsChanged: z.boolean(),
  conditions: z.object({ device: z.string().max(300), viewport: z.string().max(30), readinessConfirmed: z.boolean() }),
  save: z.boolean(), // true only after explicit consent
});

// Answers and scoring rules never leave the server.
router.get('/color-vision/protocol', requireRole('user'), (_req, res) => {
  const { name, version } = protocol;
  res.json({ name, version, plates: protocol.plates.map(({ id, image, input }) => ({ id, image, input })) });
});

router.post('/color-vision/result', requireRole('user'), (req, res) => {
  const parsed = colorSchema.safeParse(req.body);
  if (!parsed.success || !protocol.plates.length) {
    res.status(400).json({ error: 'This result cannot be scored.' });
    return;
  }
  const { submissionId, answers, symptomsChanged, conditions, save } = parsed.data;
  const known = Object.fromEntries(Object.entries(answers).filter(([id]) => protocol.plates.some((p) => p.id === id)));
  const result = {
    id: submissionId, createdAt: new Date().toISOString(),
    testName: protocol.name, version: protocol.version,
    conditions, symptomsChanged, answers: known,
    ...score(protocol, known, symptomsChanged),
  };
  if (save) {
    const users = loadUsers();
    const user = users.find((u) => u.id === (res.locals.session as Session).userId);
    if (!user) {
      res.status(401).json({ error: 'Account no longer exists.' });
      return;
    }
    // Kept apart from AI screening reports; a repeat submission is ignored.
    if (!user.colorResults?.some((r) => r.id === submissionId)) {
      user.colorResults = [result, ...(user.colorResults ?? [])].slice(0, 50);
      saveUsers(users);
    }
  }
  res.json({ result });
});

router.get('/admin/users', requireRole('admin'), (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ users: loadUsers().map(({ passwordHash: _omit, ...user }) => user) });
});

router.delete('/admin/users/:id', requireRole('admin'), (req, res) => {
  saveUsers(loadUsers().filter((u) => u.id !== req.params.id));
  for (const [key, session] of sessions) {
    if (session.userId === req.params.id) sessions.delete(key);
  }
  res.json({ ok: true });
});

export default router;
