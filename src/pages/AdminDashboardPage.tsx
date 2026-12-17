import React, { useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { api, logout } from '../services/authService';
import { PatientProfile, ScreeningReport } from '../types/eyecare';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  lastLoginAt: string;
  profile: Partial<PatientProfile> | null;
  reports: ScreeningReport[];
  colorResults?: { id: string; createdAt: string; version: string; outcome: string; correct: number | null; total: number; examRecommended: boolean; symptomsChanged: boolean }[];
}

const DAY = 86_400_000;
const card = 'rounded-2xl border border-[#DDE5E4] bg-white p-4 sm:p-5';
const date = (iso: string) => new Date(iso).toLocaleDateString();

function count(values: string[]): [string, number][] {
  const map = new Map<string, number>();
  values.forEach((v) => map.set(v, (map.get(v) ?? 0) + 1));
  return [...map].sort((a, b) => b[1] - a[1]);
}

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className={card}>
      <h2 className="font-semibold mb-3">{title}</h2>
      {rows.length === 0 && <p className="text-sm text-[#697C82]">No data yet.</p>}
      <ul className="space-y-2 text-xs">
        {rows.map(([label, n]) => (
          <li key={label} className="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-2">
            <span className="truncate">{label}</span>
            <span className="h-2.5 rounded-full bg-[#EFF3F2]">
              <span className="block h-full rounded-full bg-[#0D636A]" style={{ width: `${(n / max) * 100}%` }} />
            </span>
            <span className="text-right tabular-nums">{n}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AdminDashboardPage() {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState('');

  const load = () =>
    api<{ users: AdminUser[] }>('/admin/users')
      .then((d) => setUsers(d.users))
      .catch((e: Error) => setError(e.message));
  useEffect(() => {
    void load();
  }, []);

  const remove = async (user: AdminUser) => {
    // eslint-disable-next-line no-alert
    if (!window.confirm(`Permanently delete ${user.email} and all their data?`)) return;
    await api(`/admin/users/${user.id}`, 'DELETE').catch((e: Error) => setError(e.message));
    await load();
  };

  const all = users ?? [];
  const reports = all.flatMap((u) => u.reports);
  const since = (days: number) => Date.now() - days * DAY;
  const stats = [
    ['Users', all.length],
    ['New in 7 days', all.filter((u) => Date.parse(u.createdAt) > since(7)).length],
    ['Screenings', reports.length],
    ['Emergency / same-day', reports.filter((r) => r.urgency === 'emergency' || r.urgency === 'same_day').length],
  ];
  const perDay: [string, number][] = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(Date.now() - (13 - i) * DAY).toDateString();
    return [day.slice(4, 10), reports.filter((r) => new Date(r.createdAt).toDateString() === day).length];
  });
  const shown = all.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <main className="min-h-dvh bg-[#F7F8F7] text-[#10242A]">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4">
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Admin dashboard</h1>
          <Button variant="outline" onClick={() => void logout()}>Sign out</Button>
        </header>
        {error && <p role="alert" className="text-[#C62828] text-sm">{error}</p>}
        {!users && !error && <p role="status">Loading…</p>}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.map(([label, value]) => (
            <div key={label} className={card}>
              <p className="text-xs text-[#4A5E64]">{label}</p>
              <p className="text-3xl font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          <Bars title="Screening urgency" rows={count(reports.map((r) => r.urgency.replace('_', '-')))} />
          <Bars title="Top symptoms" rows={count(reports.flatMap((r) => r.symptomsReported)).slice(0, 8)} />
          <Bars title="Contact lens use" rows={count(all.map((u) => u.profile?.contactLensUsage ?? 'not set'))} />
          <Bars title="Screenings, last 14 days" rows={perDay} />
        </div>

        <section className={`${card} space-y-3`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-semibold">Users</h2>
            <input
              aria-label="Search users" placeholder="Search name or email" value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[#DDE5E4] px-3 text-sm"
            />
          </div>
          {users && shown.length === 0 && <p className="text-sm text-[#697C82]">No users found.</p>}
          <ul className="divide-y divide-[#EFF3F2]">
            {shown.map((u) => (
              <li key={u.id} className="py-2 text-sm">
                <button
                  type="button" aria-expanded={openId === u.id}
                  onClick={() => setOpenId(openId === u.id ? '' : u.id)}
                  className="w-full min-h-[44px] text-left cursor-pointer flex flex-wrap justify-between gap-2"
                >
                  <span className="break-all"><strong>{u.name}</strong> · {u.email}</span>
                  <span className="text-[#4A5E64]">{u.reports.length} screening(s) · last login {date(u.lastLoginAt)}</span>
                </button>
                {openId === u.id && (
                  <div className="space-y-3 pt-2 pb-3">
                    <dl className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                      <div><dt className="text-[#697C82]">joined</dt><dd>{date(u.createdAt)}</dd></div>
                      {Object.entries(u.profile ?? {})
                        .filter(([key]) => key !== 'isDemoData' && key !== 'updatedAt')
                        .map(([key, value]) => (
                          <div key={key}>
                            <dt className="text-[#697C82]">{key}</dt>
                            <dd className="break-words">{String(value) || '—'}</dd>
                          </div>
                        ))}
                    </dl>
                    {u.reports.map((r) => (
                      <div key={r.id} className="rounded-xl bg-[#F7F8F7] p-3 text-xs space-y-1">
                        <p className="font-semibold">{date(r.createdAt)} · {r.urgency.replace('_', '-')}</p>
                        <p>Symptoms: {r.symptomsReported.join(', ')}</p>
                        {r.redFlags.length > 0 && <p>Red flags: {r.redFlags.join(', ')}</p>}
                        <p>{String(r.recommendedNextAction ?? '')}</p>
                      </div>
                    ))}
                    {u.colorResults?.map((c) => (
                      <div key={c.id} className="rounded-xl bg-[#E4F3F3] p-3 text-xs space-y-1">
                        <p className="font-semibold">{date(c.createdAt)} · Colour vision screening (v{c.version})</p>
                        <p>{c.outcome.replaceAll('_', ' ')}{c.correct !== null && ` · ${c.correct}/${c.total}`}</p>
                        {c.symptomsChanged && <p>Reports new or worsening colour vision changes</p>}
                        {c.examRecommended && <p>Professional examination recommended</p>}
                      </div>
                    ))}
                    <Button variant="danger" onClick={() => void remove(u)}>Delete user</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
