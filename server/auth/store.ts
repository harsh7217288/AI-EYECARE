import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string;
  profile: Record<string, unknown> | null;
  reports: Array<Record<string, unknown>>;
  colorResults?: Array<{ id: string } & Record<string, unknown>>;
}

// Single JSON file: fine for a pilot on one server. Move to a database before scaling.
const FILE = path.resolve(process.env.DATA_DIR || 'data', 'users.json');

export function loadUsers(): UserRecord[] {
  if (!fs.existsSync(FILE)) return [];
  // A corrupt file must fail loudly rather than be overwritten with an empty list.
  return JSON.parse(fs.readFileSync(FILE, 'utf8')) as UserRecord[];
}

export function saveUsers(users: UserRecord[]): void {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(users, null, 2), { mode: 0o600 });
  fs.renameSync(`${FILE}.tmp`, FILE);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
}
