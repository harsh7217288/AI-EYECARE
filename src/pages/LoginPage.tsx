import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { api, loadAccountIntoBrowser } from '../services/authService';

export default function LoginPage({ admin = false }: { admin?: boolean }) {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (admin) {
        await api('/admin/login', 'POST', fields);
        window.location.assign('/admin');
      } else {
        const account = await api<Parameters<typeof loadAccountIntoBrowser>[0]>(
          creating ? '/register' : '/login',
          'POST',
          fields
        );
        loadAccountIntoBrowser(account);
        window.location.assign('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
      setBusy(false);
    }
  };

  const input = 'mt-1 w-full min-h-[44px] rounded-xl border border-[#DDE5E4] bg-white px-3';
  return (
    <main className="min-h-dvh flex items-center justify-center bg-[#F7F8F7] p-4 text-[#10242A]">
      <div className="w-full max-w-sm rounded-2xl border border-[#DDE5E4] bg-white p-6 space-y-4">
        <h1 className="text-xl font-semibold">
          {admin ? 'Admin sign in' : creating ? 'Create your account' : 'Sign in to EyeCare AI'}
        </h1>
        <form onSubmit={submit} className="space-y-3 text-sm font-medium">
          {creating && (
            <label className="block">
              Full name
              <input name="name" required autoComplete="name" className={input} />
            </label>
          )}
          <label className="block">
            Email
            <input name="email" type="email" required autoComplete="email" className={input} />
          </label>
          <label className="block">
            Password
            <input
              name="password" type="password" required minLength={8}
              autoComplete={creating ? 'new-password' : 'current-password'} className={input}
            />
          </label>
          {creating && (
            <label className="flex gap-2 font-normal">
              <input type="checkbox" required />
              <span>
                I agree that my profile and screening reports are saved on the server and can be
                viewed by the app administrator.
              </span>
            </label>
          )}
          {error && <p role="alert" className="text-[#C62828]">{error}</p>}
          <Button type="submit" size="lg" fullWidth loading={busy}>
            {creating ? 'Create account' : 'Sign in'}
          </Button>
        </form>
        <div className="flex flex-wrap justify-between gap-2 text-sm text-[#0D636A]">
          {!admin && (
            <button type="button" className="cursor-pointer underline" onClick={() => setCreating(!creating)}>
              {creating ? 'I already have an account' : 'Create an account'}
            </button>
          )}
          <Link to={admin ? '/login' : '/admin/login'} className="underline">
            {admin ? 'User sign in' : 'Admin sign in'}
          </Link>
        </div>
      </div>
    </main>
  );
}
