import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CloudSun,
  Compass,
  HelpCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { ResilientImage } from '../components/ui/ResilientImage';
import { useEyeCare } from '../context/EyeCareContext';
import { EDUCATION_ARTICLES } from '../data/mockData';
import {
  buildPersonalizedEyeCareGuide,
  fetchEnvironmentForLocation,
  OCCUPATION_REGISTRY,
  OccupationTrackId,
} from '../services/educationService';
import { EnvironmentContextData } from '../types/eyecare';

export default function EducationGuidePage() {
  const { profile } = useEyeCare();
  const [environment, setEnvironment] = useState<EnvironmentContextData | null>(null);
  const [loadingEnv, setLoadingEnv] = useState<boolean>(false);
  const [previewTrack, setPreviewTrack] = useState<OccupationTrackId | 'profile'>(
    'profile'
  );

  const locationQuery = useMemo(
    () => [profile.city, profile.pincode].filter(Boolean).join(', '),
    [profile.city, profile.pincode]
  );

  const loadEnv = async () => {
    setLoadingEnv(true);
    const data = await fetchEnvironmentForLocation({ locationQuery });
    setEnvironment(data);
    setLoadingEnv(false);
  };

  useEffect(() => {
    void loadEnv();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationQuery]);

  const effectiveProfile = useMemo(() => {
    if (previewTrack === 'profile') return profile;
    const chosen = OCCUPATION_REGISTRY.find((t) => t.id === previewTrack);
    return {
      ...profile,
      occupation: chosen ? chosen.label : '',
    };
  }, [profile, previewTrack]);

  const guide = useMemo(
    () => buildPersonalizedEyeCareGuide(effectiveProfile, environment),
    [effectiveProfile, environment]
  );

  return (
    <AppShell mobileTitle="Eye Care Guide" backTo="/dashboard">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#0D636A]">
              Personalised Education & Environmental Context
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#10242A]">
              Your Eye Care Guide
            </h1>
            <p className="text-sm text-[#4A5E64] max-w-2xl">
              Practical visual-comfort habits tailored to your occupation, screen hours,
              contact lens habits, and local weather or air-quality conditions.
            </p>
          </div>
          <Link
            to="/profile/edit"
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl border border-[#DDE5E4] bg-white text-sm font-medium text-[#10242A] hover:border-[#0D636A] shrink-0"
          >
            Update Profile Context
          </Link>
        </div>

        {/* Track Switcher so patient can explore other occupation guides */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#10242A]">
              Explore occupation guidance tracks
            </p>
            <span className="text-xs text-[#4A5E64]">
              Active track: <strong className="text-[#0D636A]">{guide.occupationTrack.label}</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setPreviewTrack('profile')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                previewTrack === 'profile'
                  ? 'bg-[#0D636A] text-white'
                  : 'bg-[#EFF3F2] text-[#4A5E64] hover:text-[#10242A]'
              }`}
            >
              My Profile ({profile.occupation?.trim() || 'General'})
            </button>
            {OCCUPATION_REGISTRY.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => setPreviewTrack(track.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  previewTrack === track.id
                    ? 'bg-[#0D636A] text-white'
                    : 'bg-[#EFF3F2] text-[#4A5E64] hover:text-[#10242A]'
                }`}
              >
                {track.label}
              </button>
            ))}
          </div>
        </section>

        {/* Lifestyle Summary + Environmental Awareness */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <section className="lg:col-span-6 bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0D636A]">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Lifestyle Summary</span>
            </div>
            <p className="text-[15px] text-[#10242A] leading-relaxed">
              {guide.lifestyleSummary}
            </p>

            <div className="pt-3 border-t border-[#EFF3F2] space-y-2.5">
              <h2 className="text-sm font-semibold text-[#10242A]">
                Occupation & Routine Considerations
              </h2>
              <ul className="space-y-2 text-sm text-[#2D4047]">
                {guide.occupationConsiderations.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Compass
                      className="w-4 h-4 text-[#0D636A] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="lg:col-span-6 bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0D636A]">
                  <CloudSun className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Environmental Awareness · {guide.environmentalSummary.locationLabel}
                  </span>
                </div>
                <Button
                  size="md"
                  variant="ghost"
                  loading={loadingEnv}
                  iconLeft={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={loadEnv}
                >
                  Refresh
                </Button>
              </div>

              {guide.environmentalSummary.hasLiveMetrics ? (
                <div className="flex flex-wrap gap-2">
                  {guide.environmentalSummary.highlights.map((metric) => (
                    <span
                      key={metric}
                      className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#E4F3F3] text-[#094C52] text-xs font-semibold tabular-nums"
                    >
                      {metric}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#4A5E64] bg-[#F7F8F7] border border-[#DDE5E4] rounded-xl px-3.5 py-2.5">
                  {environment?.unavailableReason ||
                    'Live regional UV and air-quality readings are currently unavailable. General environmental guidance is shown below.'}
                </p>
              )}

              <ul className="space-y-2 text-sm text-[#2D4047]">
                {guide.environmentalSummary.guidance.map((tip) => (
                  <li key={tip} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 text-[#1D7A56] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-[11px] text-[#697C82] pt-3 border-t border-[#EFF3F2]">
              {guide.environmentalSummary.separationNotice}
            </p>
          </section>
        </div>

        {/* Educational Recommendations & Optometrist Discussion Questions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-6 bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#10242A]">
              Educational Recommendations
            </h2>
            <ul className="space-y-2.5 text-sm text-[#2D4047]">
              {guide.educationalRecommendations.map((rec, idx) => (
                <li key={rec} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#0D636A] mt-0.5">
                    0{idx + 1}
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="lg:col-span-6 bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#0D636A]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#10242A]">
                Suggested Questions for Your Optometrist
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm text-[#2D4047]">
              {guide.optometristQuestions.map((q) => (
                <li
                  key={q}
                  className="rounded-xl bg-[#F7F8F7] border border-[#EFF3F2] px-3.5 py-2.5"
                >
                  “{q}”
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Medical Boundary Disclaimer */}
        <section
          role="note"
          className="rounded-2xl border border-[#DDE5E4] bg-[#EFF3F2] p-4 flex items-start gap-3 text-xs text-[#4A5E64]"
        >
          <ShieldCheck className="w-4 h-4 text-[#0D636A] shrink-0 mt-0.5" aria-hidden="true" />
          <p>{guide.medicalBoundaryNotice}</p>
        </section>

        {/* Reference Library Articles */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[#10242A]">
            Eye-Care Reference Library
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {EDUCATION_ARTICLES.map((article) => (
              <article
                key={article.id}
                className="bg-white border border-[#DDE5E4] rounded-2xl overflow-hidden flex flex-col"
              >
                {article.imageUrl && (
                  <div className="aspect-[16/9] w-full bg-[#EFF3F2] overflow-hidden border-b border-[#DDE5E4]">
                    <ResilientImage
                      src={article.imageUrl}
                      alt={article.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 space-y-3 flex-1">
                  <div className="flex items-center gap-2 text-xs text-[#4A5E64]">
                    <BookOpen className="w-3.5 h-3.5 text-[#0D636A]" aria-hidden="true" />
                    <span className="font-medium text-[#0D636A]">{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.readTime}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#10242A] leading-snug">
                    {article.title}
                  </h3>
                  <p className="text-sm text-[#4A5E64] leading-relaxed">
                    {article.summary}
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#2D4047] pt-2 border-t border-[#EFF3F2]">
                    {article.keyTakeaways.map((tip) => (
                      <li key={tip} className="flex items-start gap-2">
                        <span className="text-[#0D636A] font-bold">·</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
