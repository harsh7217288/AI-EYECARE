import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { api } from '../services/authService';

type Answer = { value: string } | { cannot: true } | { traced: true };
interface Test { name: string; version: string; plates: { id: string; image: string; input: 'number' | 'tracing' }[] }
interface Result {
  createdAt: string; testName: string; version: string; correct: number | null; total: number;
  outcome: 'no_flags' | 'possible_deficiency' | 'inconclusive'; examRecommended: boolean;
  conditions: { device: string; viewport: string };
}
interface Session { stage: 'intro' | 'ready' | 'test' | 'review'; index: number; answers: Record<string, Answer>; changed: boolean; id: string; version: string }

const KEY = 'eyecare_cv_session';
const fresh = (): Session => ({ stage: 'intro', index: 0, answers: {}, changed: false, id: crypto.randomUUID(), version: '' });
const load = (): Session => {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? '') as Session; } catch { return fresh(); }
};
const card = 'rounded-2xl border border-[#DDE5E4] bg-white p-4 space-y-2';
const CHECKS = [
  'Turn off Night Mode, blue light filters and colour filters.',
  'Turn off colour enhancement (use the standard or natural screen mode).',
  'Set a comfortable fixed brightness and turn off auto-brightness.',
  'Avoid glare, reflections and tinted or unusual lighting.',
  'Keep the display at its normal scale and do not zoom.',
];
const OUTCOME = {
  no_flags: 'No screening flags detected',
  possible_deficiency: 'Possible colour vision deficiency',
  inconclusive: 'Inconclusive result',
};

export default function ColorVisionPage() {
  const [s, setS] = useState<Session>(load);
  const [test, setTest] = useState<Test | null>(null);
  const [checks, setChecks] = useState<boolean[]>(CHECKS.map(() => false));
  const [result, setResult] = useState<Result | null>(null);
  const [consent, setConsent] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [externalStarted, setExternalStarted] = useState(false);
  const [embedFailed, setEmbedFailed] = useState(false);
  const lock = useRef(false);
  const update = (patch: Partial<Session>) => setS((old) => ({ ...old, ...patch }));

  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ }
  }, [s]);
  useEffect(() => {
    api<Test>('/color-vision/protocol').then((t) => {
      setTest(t);
      // A changed plate set invalidates an unfinished session.
      setS((old) => (old.version && old.version !== t.version ? fresh() : old));
    }).catch((e: Error) => setError(e.message));
  }, []);

  const submit = async (save: boolean) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const { result: r } = await api<{ result: Result }>('/color-vision/result', 'POST', {
        submissionId: s.id, answers: s.answers, symptomsChanged: s.changed, save,
        conditions: { device: navigator.userAgent.slice(0, 300), viewport: `${window.innerWidth}x${window.innerHeight}`, readinessConfirmed: true },
      });
      setResult(r);
      if (save) setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const restart = () => { setS(fresh()); setResult(null); setSaved(false); setConsent(false); setChecks(CHECKS.map(() => false)); };
  const problem = error && <p role="alert" className="text-sm text-[#C62828]">{error}</p>;

  const plates = test?.plates ?? [];
  const plate = plates[Math.min(s.index, plates.length - 1)];

  // Full-screen test view: no app navigation to cover the controls.
  if (s.stage === 'test' && plate) {
    const a = s.answers[plate.id];
    const value = a && 'value' in a ? a.value : '';
    const set = (next?: Answer) => {
      const answers = { ...s.answers };
      if (next) answers[plate.id] = next; else delete answers[plate.id];
      update({ answers });
    };
    const forward = () => (s.index >= plates.length - 1 ? update({ stage: 'review' }) : update({ index: s.index + 1 }));
    return (
      <main className="fixed inset-0 h-dvh flex flex-col bg-white text-[#10242A] px-4 pt-safe pb-safe">
        <div className="flex items-center justify-between py-2 text-sm">
          <span>Plate {s.index + 1} of {plates.length}</span>
          <Button variant="ghost" onClick={() => update({ stage: 'intro' })}>Pause</Button>
        </div>
        <progress className="w-full h-1.5 accent-[#0D636A]" value={s.index + 1} max={plates.length} aria-label="Test progress" />
        <div className="relative flex-1 min-h-0 my-3">
          <img key={plate.id} src={plate.image} alt="Colour vision test plate" className="absolute inset-0 w-full h-full object-contain" />
          {plate.input === 'tracing' && <Trace key={plate.id} onTrace={() => set({ traced: true })} onClear={() => set()} />}
        </div>
        <form className="w-full max-w-md mx-auto space-y-2 pb-3" onSubmit={(e) => { e.preventDefault(); if (a) forward(); }}>
          {plate.input === 'number' && (
            <input inputMode="numeric" enterKeyHint="next" autoComplete="off" maxLength={3} value={value}
              aria-label="Number you see" placeholder="Number you see"
              onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); set(v ? { value: v } : undefined); }}
              className="w-full min-h-[52px] rounded-xl border border-[#DDE5E4] text-center text-xl" />
          )}
          <Button variant="outline" size="lg" fullWidth aria-pressed={Boolean(a && 'cannot' in a)} onClick={() => set({ cannot: true })}
            className={a && 'cannot' in a ? '!bg-[#E4F3F3] !border-[#0D636A]' : ''}>Cannot identify</Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" size="lg" disabled={s.index === 0} onClick={() => update({ index: s.index - 1 })}>Previous</Button>
            <Button type="submit" size="lg" disabled={!a}>{s.index >= plates.length - 1 ? 'Review' : 'Next'}</Button>
          </div>
        </form>
      </main>
    );
  }

  return (
    <AppShell mobileTitle="Color Vision Test" backTo="/dashboard">
      <div className="max-w-xl mx-auto p-4 space-y-4 text-sm">
        <h1 className="text-2xl font-semibold">Color Vision Test</h1>
        {problem}

        {result ? (
          <>
            <section className={card}>
              <h2 className="text-lg font-semibold">{OUTCOME[result.outcome]}</h2>
              {result.examRecommended && <p className="font-semibold">Professional examination recommended.</p>}
              <p>This screening cannot confirm normal colour vision and is not a diagnosis. An eye-care professional can assess it properly.</p>
              <p>{result.testName}, version {result.version}<br />{new Date(result.createdAt).toLocaleString()}</p>
              <p>Scoring: {result.correct === null ? 'not scored (incomplete or no applicable rule)' : `${result.correct} of ${result.total} scored plates matched`}</p>
              <p className="break-words">Device: {result.conditions.device}, {result.conditions.viewport}. Readiness steps confirmed by you.</p>
              <p>Limitations: phone screens are not clinically calibrated, and lighting and settings change how colours appear.</p>
            </section>
            <section className={card}>
              <h2 className="font-semibold">Your responses</h2>
              <ul>{plates.map((p, i) => { const a = s.answers[p.id]; return <li key={p.id}>Plate {i + 1}: {!a ? 'no response' : 'value' in a ? a.value : 'traced' in a ? 'traced (not auto-scored)' : 'cannot identify'}</li>; })}</ul>
            </section>
            {saved ? <p role="status">Result saved to your account.</p> : (
              <section className={card}>
                <label className="flex gap-3 min-h-[44px]"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  I agree to save this result, including my responses and device details, to my account, where the administrator can see it.</label>
                <Button fullWidth size="lg" loading={busy} disabled={!consent} onClick={() => void submit(true)}>Save result</Button>
              </section>
            )}
            <Button variant="outline" fullWidth onClick={restart}>Start again</Button>
          </>
        ) : s.stage === 'review' ? (
          <section className={card}>
            <p>You answered {Object.keys(s.answers).length} of {plates.length} plates. You can go back and change responses before getting your report.</p>
            <Button variant="outline" fullWidth onClick={() => update({ stage: 'test' })}>Back to plates</Button>
            <Button fullWidth size="lg" loading={busy} onClick={() => void submit(false)}>Get report</Button>
          </section>
        ) : s.stage === 'ready' ? (
          <>
            <section className={card}>
              <h2 className="font-semibold">Prepare your display</h2>
              {CHECKS.map((text, i) => (
                <label key={text} className="flex gap-3 min-h-[44px] items-center">
                  <input type="checkbox" checked={checks[i]} onChange={(e) => setChecks(checks.map((c, j) => (j === i ? e.target.checked : c)))} />{text}
                </label>
              ))}
              <p>These steps do not clinically calibrate your screen.</p>
            </section>
            <label className={`${card} flex gap-3`}><input type="checkbox" checked={s.changed} onChange={(e) => update({ changed: e.target.checked })} />
              My colour vision has recently changed or is getting worse.</label>
            {s.changed && <p role="alert" className="font-semibold text-[#C62828]">Please arrange a professional eye examination, whatever this screening shows. Seek urgent care for sudden vision loss or eye pain.</p>}
            {!externalStarted ? (
              <Button fullWidth size="lg" disabled={!checks.every(Boolean)} onClick={() => { setExternalStarted(true); setEmbedFailed(false); }}>Start Test</Button>
            ) : (
              <section className={card}>
                <h2 className="font-semibold">Fonlow Ishihara Color Vision Test</h2>
                <p>This externally hosted preliminary screening is not a medical diagnosis. Digital-screen results are indicative only and require confirmation by an eye-care professional. EyeCare AI does not receive or save your Fonlow answers or score.</p>
                {embedFailed ? (
                  <a className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0D636A] px-4 font-semibold text-white" href="https://cbt.fonlow.org/en/" target="_blank" rel="noopener noreferrer">Open official Fonlow test in a new tab</a>
                ) : (
                  <>
                    <iframe title="Official Fonlow Ishihara Color Vision Test" src="https://cbt.fonlow.org/en/" className="w-full h-[75dvh] min-h-[560px] rounded-xl border border-[#DDE5E4]" referrerPolicy="strict-origin-when-cross-origin" onError={() => setEmbedFailed(true)} />
                    <p className="text-xs">Ishihara test provided by Fonlow. Copyright and licensing belong to Fonlow and the respective rights holders. EyeCare AI does not develop or score this test.</p>
                    <a className="font-semibold text-[#0D636A] underline" href="https://cbt.fonlow.org/en/" target="_blank" rel="noopener noreferrer">If the test does not appear, open the official Fonlow test</a>
                  </>
                )}
              </section>
            )}
          </>
        ) : (
          <>
            {[
              ['What is colour vision?', 'It is how your eyes and brain tell colours apart, using three types of light-sensing cells in the retina called cones.'],
              ['What is colour vision deficiency?', 'It means some colours, often reds and greens, are harder to tell apart. It is often inherited, and can also develop with eye or health conditions or some medicines.'],
              ['Why screen?', 'It can flag difficulties that affect study, work or safety tasks, so you can get them assessed.'],
              ['Limits of testing on a phone', 'Screens and lighting differ, and phones are not clinically calibrated. This is a screening tool and does not replace clinical testing.'],
            ].map(([h, p]) => (<section key={h} className={card}><h2 className="font-semibold">{h}</h2><p>{p}</p></section>))}
            <Button fullWidth size="lg" onClick={() => update({ stage: 'ready' })}>Start Test</Button>
          </>
        )}
      </div>
    </AppShell>
  );
}

/** Drawing overlay for tracing plates. The path is not stored. */
function Trace({ onTrace, onClear }: { onTrace: () => void; onClear: () => void }) {
  const [path, setPath] = useState('');
  const drawing = useRef(false);
  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return `${e.clientX - r.left} ${e.clientY - r.top}`;
  };
  return (
    <>
      <svg className="absolute inset-0 w-full h-full touch-none" aria-label="Trace the line with your finger"
        onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); setPath((d) => `${d}M${p}`); }}
        onPointerMove={(e) => { if (drawing.current) { const p = point(e); setPath((d) => `${d}L${p}`); } }}
        onPointerUp={() => { drawing.current = false; if (path.includes('L')) onTrace(); }}>
        <path d={path} fill="none" stroke="#10242A" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {path && <button type="button" className="absolute top-0 right-0 min-h-[44px] px-3 bg-white rounded-xl" onClick={() => { setPath(''); onClear(); }}>Clear trace</button>}
    </>
  );
}
