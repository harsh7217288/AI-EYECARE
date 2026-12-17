import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  CloudSun,
  HelpCircle,
  MapPin,
  RotateCcw,
  Ruler,
  ScanEye,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { ResilientImage } from '../components/ui/ResilientImage';
import { useEyeCare } from '../context/EyeCareContext';
import { ASSET_IMAGES, EDUCATION_ARTICLES } from '../data/mockData';
import {
  buildPersonalizedEyeCareGuide,
  fetchEnvironmentForLocation,
} from '../services/educationService';
import {
  EducationArticle,
  EnvironmentContextData,
  TriageUrgency,
} from '../types/eyecare';

function urgencyLabel(urgency: TriageUrgency): string {
  switch (urgency) {
    case 'emergency':
      return 'Emergency';
    case 'same_day':
      return 'Same-day assessment';
    case 'routine':
      return 'Routine assessment';
    default:
      return 'Unable to assess';
  }
}

function urgencyColor(urgency: TriageUrgency): string {
  switch (urgency) {
    case 'emergency':
      return 'text-[#C62828]';
    case 'same_day':
      return 'text-[#A65E0A]';
    case 'routine':
      return 'text-[#1D7A56]';
    default:
      return 'text-[#4A5E64]';
  }
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { profile, history, draft, resetScreeningFlow } = useEyeCare();
  const [selectedArticle, setSelectedArticle] = useState<EducationArticle | null>(null);
  const [environment, setEnvironment] = useState<EnvironmentContextData | null>(null);
  const [guideExpanded, setGuideExpanded] = useState<boolean>(false);

  const hasDraftInProgress =
    draft.symptoms.length > 0 || Boolean(draft.affectedEye) || Boolean(draft.duration);

  useEffect(() => {
    const locationQuery = [profile.city, profile.pincode].filter(Boolean).join(', ');
    let active = true;
    void fetchEnvironmentForLocation({ locationQuery }).then((res) => {
      if (active) setEnvironment(res);
    });
    return () => {
      active = false;
    };
  }, [profile.city, profile.pincode]);

  const eyeCareGuide = useMemo(
    () => buildPersonalizedEyeCareGuide(profile, environment),
    [profile, environment]
  );

  const personalizedArticles = useMemo(() => {
    const scored = EDUCATION_ARTICLES.map((article) => {
      let score = 0;
      if (
        profile.dailyScreenHours === '5_to_8' ||
        profile.dailyScreenHours === 'over_8'
      ) {
        if (article.id === 'edu-screen-ergonomics') score += 3;
      }
      if (profile.contactLensUsage !== 'none' && article.id === 'edu-contact-lens-safety') {
        score += 3;
      }
      if (profile.outdoorExposure !== 'minimal' && article.id === 'edu-uv-outdoor') {
        score += 2;
      }
      if (
        article.relevantOccupations.some((occ) =>
          profile.occupation.toLowerCase().includes(occ.toLowerCase())
        )
      ) {
        score += 2;
      }
      return { article, score };
    });

    return scored.sort((a, b) => b.score - a.score).map((s) => s.article);
  }, [profile]);

  const firstName = profile.fullName.split(' ')[0] || 'Patient';

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
        {/* Greeting Header */}
        <section className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs sm:text-[13px] font-medium text-[#4A5E64]">
              Patient Dashboard
              {profile.isDemoData && (
                <>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>Demonstration profile</span>
                </>
              )}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#10242A] mt-0.5 truncate">
              Good day, {firstName}
            </h1>
            <p className="text-sm text-[#4A5E64] mt-1">
              {profile.occupation?.trim() || 'General eye wellness'} · {profile.city} (
              {profile.pincode})
            </p>
          </div>

          <Link
            to="/profile"
            className="flex items-center gap-3 p-1.5 pr-3 rounded-2xl bg-white border border-[#DDE5E4] hover:border-[#0D636A] transition-colors shrink-0"
          >
            <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#E4F3F3] shrink-0">
              <ResilientImage
                src={ASSET_IMAGES.patientAvatar}
                alt={profile.fullName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-sm font-semibold text-[#10242A] leading-tight">
                {profile.fullName}
              </p>
              <p className="text-xs text-[#4A5E64]">Edit profile & privacy</p>
            </div>
          </Link>
        </section>

        {/* Primary Grid: Screening CTA + Incomplete Action + Clinic Quick Card */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 bg-[#0D636A] text-white rounded-2xl p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#CBE7E8]">
                <ScanEye className="w-4 h-4" aria-hidden="true" />
                <span>Guided Eye Check</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold text-white mt-2 leading-snug">
                Start Eye Screening
              </h2>
              <p className="text-sm sm:text-[15px] text-[#E4F3F3] mt-2 leading-relaxed max-w-xl">
                Check new redness, irritation, watering, or vision discomfort in 5 structured steps,
                with eye photo review and deterministic safety checks.
              </p>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
              <Button
                variant="outline"
                size="lg"
                onClick={() => {
                  if (hasDraftInProgress) {
                    resetScreeningFlow();
                  }
                  navigate('/screening');
                }}
                iconRight={<ArrowRight className="w-4 h-4" />}
                className="!bg-white !text-[#094C52] !border-white hover:!bg-[#E4F3F3] w-full sm:w-auto"
              >
                Start New Screening
              </Button>
              <span className="text-xs text-[#CBE7E8]">
                Takes ~2–3 minutes · Non-diagnostic guidance
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            {hasDraftInProgress && (
              <div className="bg-[#FDF4E5] border border-[#E8CD9A] rounded-2xl p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#A65E0A] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Screening in progress</span>
                    </p>
                    <h3 className="text-base font-semibold text-[#10242A] mt-1">
                      Unfinished symptom check ({draft.symptoms.length} selected)
                    </h3>
                    <p className="text-xs text-[#4A5E64] mt-1">
                      Your answers are saved locally so you can continue where you left off.
                    </p>
                  </div>
                </div>
                <div className="mt-3.5 flex items-center gap-2.5">
                  <Button
                    size="md"
                    onClick={() => navigate('/screening')}
                    className="flex-1"
                  >
                    Resume Screening
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={resetScreeningFlow}
                    iconLeft={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Discard
                  </Button>
                </div>
              </div>
            )}

            <Link
              to="/clinics"
              className="flex-1 bg-white border border-[#DDE5E4] rounded-2xl p-5 hover:border-[#0D636A] transition-colors flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#4A5E64]">
                    Care Navigation · {profile.city}
                  </p>
                  <h3 className="text-base font-semibold text-[#10242A] mt-0.5">
                    Find Eye Care Near You
                  </h3>
                  <p className="text-xs text-[#4A5E64] mt-1">
                    Search eye hospitals, ophthalmologists & optometrists near{' '}
                    {profile.city || profile.pincode}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[#697C82] shrink-0" aria-hidden="true" />
            </Link>

           <Link
  to="/color-vision"
  className="flex-1 bg-white border border-[#DDE5E4] rounded-2xl p-5 hover:border-[#0D636A] transition-colors flex items-center justify-between gap-4"
>
  <div className="flex items-start gap-3.5 min-w-0">
    <div className="w-11 h-11 rounded-xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center shrink-0">
      <Palette className="w-5 h-5" aria-hidden="true" />
    </div>
    <div className="min-w-0">
      <p className="text-xs font-medium text-[#4A5E64]">Vision Screening</p>
      <h3 className="text-base font-semibold text-[#10242A] mt-0.5">
        Color Vision Test
      </h3>
      <p className="text-xs text-[#4A5E64] mt-1">
        Screen for possible colour vision deficiency
      </p>
    </div>
  </div>
  <ChevronRight className="w-5 h-5 text-[#697C82] shrink-0" aria-hidden="true" />
</Link>

            <Link
              to="/ipd"
              className="flex-1 bg-white border border-[#DDE5E4] rounded-2xl p-5 hover:border-[#0D636A] transition-colors flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#EFF3F2] text-[#0D636A] flex items-center justify-center shrink-0">
                  <Ruler className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#4A5E64]">
                    Experimental Lab · Demonstration Mode
                  </p>
                  <h3 className="text-base font-semibold text-[#10242A] mt-0.5">
                    Try IPD Measurement Guide
                  </h3>
                  <p className="text-xs text-[#4A5E64] mt-1">
                    Explore camera alignment for Interpupillary Distance estimation
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[#697C82] shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Screening History */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#EFF3F2]">
            <div>
              <h2 className="text-lg font-semibold text-[#10242A]">
                Previous Screening History
              </h2>
              <p className="text-xs text-[#4A5E64] mt-0.5">
                AI screening reports generated in this session appear alongside clearly labelled
                demonstration records.
              </p>
            </div>
            <Link
              to="/profile"
              className="text-sm font-medium text-[#0D636A] hover:text-[#094C52] whitespace-nowrap"
            >
              View all in Profile
            </Link>
          </div>

          {history.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-[#10242A]">No screening records yet</p>
              <p className="text-xs text-[#4A5E64] mt-1">
                Start a screening to generate your first structured summary.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFF3F2]">
              {history.map((item) => {
                const dateLabel = new Date(item.createdAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });
                return (
                  <Link
                    key={item.id}
                    to={`/screening/results/${item.id}`}
                    className="py-4 flex items-center justify-between gap-4 hover:bg-[#FAFBFB] -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className={`font-semibold ${urgencyColor(item.urgency)}`}>
                          {urgencyLabel(item.urgency)}
                        </span>
                        <span aria-hidden="true" className="text-[#9BB8B9]">·</span>
                        <span className="text-[#4A5E64] tabular-nums">{dateLabel}</span>
                        <span aria-hidden="true" className="text-[#9BB8B9]">·</span>
                        <span className="text-[#697C82]">
                          {item.isDemoData ? 'Demo data' : 'AI screening'}
                        </span>
                      </div>
                      <p className="text-[15px] font-medium text-[#10242A] truncate">
                        {item.symptomsReported.join(', ')} ({item.affectedEyeLabel})
                      </p>
                      <p className="text-xs text-[#4A5E64] line-clamp-1">
                        {item.urgencyTitle}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#697C82] shrink-0" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Your Eye Care Guide (Module 2 Personalized Education + Environment) */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#EFF3F2]">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D636A]">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{eyeCareGuide.occupationTrack.label}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-semibold text-[#10242A] mt-1">
                Your Eye Care Guide
              </h2>
              <p className="text-sm text-[#4A5E64] mt-0.5">
                {eyeCareGuide.lifestyleSummary}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/education"
                className="text-sm font-semibold text-[#0D636A] hover:text-[#094C52] whitespace-nowrap"
              >
                View all guidance
              </Link>
              <Link
                to="/profile/edit"
                className="text-xs font-medium text-[#4A5E64] hover:text-[#10242A] whitespace-nowrap"
              >
                Edit profile
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Occupation & Recommendations */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-xl bg-[#F7F8F7] border border-[#EFF3F2] p-4 space-y-2">
                <h3 className="text-sm font-semibold text-[#10242A]">
                  Occupation-related considerations
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#2D4047]">
                  {eyeCareGuide.occupationConsiderations.slice(0, 3).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="text-[#0D636A] font-bold">·</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#10242A]">
                  Educational recommendations
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-[#2D4047]">
                  {eyeCareGuide.educationalRecommendations.slice(0, 3).map((rec) => (
                    <li key={rec} className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-4 h-4 text-[#1D7A56] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Environmental Awareness + Suggested Optometrist Questions */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-xl border border-[#DDE5E4] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0D636A]">
                  <CloudSun className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Environmental awareness ·{' '}
                    {eyeCareGuide.environmentalSummary.locationLabel}
                  </span>
                </div>

                {eyeCareGuide.environmentalSummary.hasLiveMetrics && (
                  <div className="flex flex-wrap gap-1.5">
                    {eyeCareGuide.environmentalSummary.highlights.map((h) => (
                      <span
                        key={h}
                        className="px-2.5 py-1 rounded-lg bg-[#E4F3F3] text-[#094C52] text-[11px] font-semibold tabular-nums"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-xs text-[#2D4047] leading-relaxed">
                  {eyeCareGuide.environmentalSummary.guidance[0]}
                </p>
                <p className="text-[11px] text-[#697C82]">
                  {eyeCareGuide.environmentalSummary.separationNotice}
                </p>
              </div>

              <div className="rounded-xl bg-[#F7F8F7] border border-[#EFF3F2] p-4 space-y-2">
                <button
                  type="button"
                  onClick={() => setGuideExpanded((prev) => !prev)}
                  aria-expanded={guideExpanded}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-[#10242A]">
                    <HelpCircle className="w-4 h-4 text-[#0D636A]" aria-hidden="true" />
                    <span>Questions for your optometrist</span>
                  </span>
                  {guideExpanded ? (
                    <ChevronUp className="w-4 h-4 text-[#4A5E64]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#4A5E64]" aria-hidden="true" />
                  )}
                </button>
                <ul className="space-y-1.5 text-xs text-[#2D4047]">
                  {(guideExpanded
                    ? eyeCareGuide.optometristQuestions
                    : eyeCareGuide.optometristQuestions.slice(0, 2)
                  ).map((q) => (
                    <li key={q}>“{q}”</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#697C82] pt-2 border-t border-[#EFF3F2]">
            {eyeCareGuide.medicalBoundaryNotice}
          </p>
        </section>

        {/* Reference Library Articles */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-[#10242A]">
                Eye-Care Articles
              </h2>
              <p className="text-sm text-[#4A5E64] mt-0.5">
                Quick educational reads prioritised for your daily habits
              </p>
            </div>
            <Link
              to="/education"
              className="text-sm font-medium text-[#0D636A] hover:text-[#094C52] whitespace-nowrap"
            >
              View all guidance
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {personalizedArticles.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => setSelectedArticle(article)}
                className="text-left bg-white border border-[#DDE5E4] rounded-2xl overflow-hidden hover:border-[#0D636A] transition-colors flex flex-col cursor-pointer"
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
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#4A5E64]">
                      <span className="font-medium text-[#0D636A]">{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readTime}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#10242A] mt-1.5 leading-snug">
                      {article.title}
                    </h3>
                    <p className="text-sm text-[#4A5E64] mt-2 leading-relaxed">
                      {article.summary}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#EFF3F2] flex items-center justify-between text-xs font-semibold text-[#0D636A]">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Read key takeaways</span>
                    </span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {selectedArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#10242A]/45 p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl border border-[#DDE5E4] p-5 sm:p-6 shadow-xl pb-safe">
            <div className="w-10 h-1 bg-[#D2DCDB] rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#0D636A]">
                  {selectedArticle.category} · {selectedArticle.readTime}
                </p>
                <h3
                  id="article-modal-title"
                  className="text-xl font-semibold text-[#10242A] mt-1 leading-snug"
                >
                  {selectedArticle.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                aria-label="Close article"
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#4A5E64] hover:bg-[#EFF3F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[15px] text-[#4A5E64] mt-3 leading-relaxed">
              {selectedArticle.summary}
            </p>
            <div className="mt-5 pt-4 border-t border-[#EFF3F2]">
              <h4 className="text-sm font-semibold text-[#10242A]">Practical habits</h4>
              <ul className="mt-2.5 space-y-2.5 text-sm text-[#2D4047]">
                {selectedArticle.keyTakeaways.map((tip, idx) => (
                  <li key={tip} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#0D636A] mt-0.5">
                      0{idx + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6">
              <Button fullWidth onClick={() => setSelectedArticle(null)}>
                Done Reading
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
