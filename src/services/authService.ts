import { DEFAULT_DEMO_PROFILE } from '../data/mockData';
import { resetDemoSession, saveProfile } from './storageService';

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api/auth${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Request failed.');
  return data as T;
}

/** Replaces this browser's data with the signed-in account's, so accounts never mix. */
export function loadAccountIntoBrowser(account: {
  name: string;
  profile: unknown;
  reports: unknown[];
}) {
  resetDemoSession();
  const blank = {
    ...DEFAULT_DEMO_PROFILE,
    fullName: account.name,
    age: '' as const,
    occupation: '',
    city: '',
    pincode: '',
    additionalContext: '',
    contactLensUsage: 'none' as const,
    isDemoData: false,
  };
  saveProfile((account.profile as typeof blank | null) ?? blank);
  localStorage.setItem('eyecare_ai_history_v1', JSON.stringify(account.reports));
}

export async function logout() {
  await api('/logout', 'POST').catch(() => undefined);
  resetDemoSession();
  window.location.assign('/login');
}
