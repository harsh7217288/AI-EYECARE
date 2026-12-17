import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Eye,
  MapPin,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { UrgencyAlert } from '../components/ui/UrgencyAlert';
import { useEyeCare } from '../context/EyeCareContext';
import { getCareAdvice } from '../services/careAdvice';

const IMAGE_QUALITY_COPY: Record<string, { label: string; detail: string }> = {
  adequate: {
    label: 'Adequate lighting & framing',
    detail:
      'Submitted photographs provided clear surface visibility, though smartphone optics cannot replace microscopic slit-lamp examination.',
  },
  poor: {
    label: 'Poor / limited visual clarity',
    detail:
      'Lighting, glare, or focus limited what could be observed. An inadequate photograph never rules out eye injury or infection.',
  },
  unable_to_assess: {
    label: 'Unable to assess visually',
    detail:
      'No usable photographs were evaluated. Guidance relies on reported symptoms and deterministic safety rules.',
  },
};

export default function ScreeningResultsPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { history, getReportById, resetScreeningFlow } = useEyeCare();
  const [showLimitationsDetails, setShowLimitationsDetails] = useState(false);

  const report = id ? getReportById(id) : history[0];

  if (!report) {
    return (
      <AppShell mobileTitle="Screening Report" backTo="/dashboard">
        <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center mx-auto">
            <ClipboardList className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold text-[#10242A]">
            Screening summary not found
          </h1>
          <p className="text-sm text-[#4A5E64]">
            Start a new symptom check to generate a structured screening report.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
            <Button onClick={() => navigate('/screening')}>Start Eye Screening</Button>
            <Button variant="outline" onClick={() => navigate('/dashboard')}>
              Return to Dashboard
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  const formattedDate = new Date(report.createdAt).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const clinicTarget =
    report.urgency === 'emergency' ? '/clinics?filter=emergency' : '/clinics';

  const qualityCopy =
    IMAGE_QUALITY_COPY[report.imageQualityStatus] ?? IMAGE_QUALITY_COPY.unable_to_assess;

  const careAdvice = getCareAdvice(report);

  return (
    <AppShell mobileTitle="Screening Summary" backTo="/dashboard">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#4A5E64] tabular-nums">
              Screening Report · {formattedDate}
              {report.isDemoData ? ' · Demonstration record' : ' · AI-assisted screening'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#10242A] mt-0.5">
              Eye Screening Summary
            </h1>
          </div>
          <Link
            to="/dashboard"
            className="text-sm font-medium text-[#0D636A] hover:text-[#094C52]"
          >
            Back to Dashboard
          </Link>
        </div>

        {/* SECTION 1: URGENCY STATUS */}
        <section aria-label="Section 1: Urgency status" className="space-y-3">
          <UrgencyAlert urgency={report.urgency} title={report.urgencyTitle}>
            <p>{report.urgencySummary}</p>
            {report.safetyOverrideApplied && (
              <p className="mt-2 text-xs font-semibold text-[#10242A]">
                Safety ruleset escalation applied: deterministic red-flag criteria govern this
                recommendation.
              </p>
            )}
          </UrgencyAlert>

          {report.redFlags.length > 0 && (
            <div className="bg-[#FDF4E5] border border-[#E8CD9A] rounded-2xl p-4 sm:p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#A65E0A]">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Safety Indicators Flagged</span>
              </div>
              <ul className="space-y-1.5 text-sm text-[#3B2608] leading-relaxed">
                {report.redFlags.map((flag) => (
                  <li key={flag} className="flex items-start gap-2">
                    <span aria-hidden="true">·</span>
                    <span>{flag}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* SECTION 4: NEXT ACTION (Prominent referral block right under urgency for mobile thumb reach) */}
        <section
          aria-label="Section 4: Recommended next action"
          className="bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D636A]">
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>Recommended Next Action</span>
          </div>
          <p className="text-[15px] font-medium text-[#10242A] leading-relaxed">
            {report.recommendedNextAction}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <Button
              size="lg"
              variant={report.urgency === 'emergency' ? 'danger' : 'primary'}
              iconLeft={<MapPin className="w-4 h-4" />}
              onClick={() => navigate(clinicTarget)}
              className="w-full sm:w-auto"
            >
              {report.urgency === 'emergency'
                ? 'Find Nearest Emergency Eye Care'
                : 'Find Nearby Eye Clinics'}
            </Button>
            <Button
              size="lg"
              variant="outline"
              iconLeft={<RotateCcw className="w-4 h-4" />}
              onClick={() => {
                resetScreeningFlow();
                navigate('/screening');
              }}
              className="w-full sm:w-auto"
            >
              Start Another Screening
            </Button>
          </div>
        </section>

        <section aria-label="Self-care advice" className="bg-white border border-[#DDE5E4] rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#0D636A]">Self-care advice (not a prescription)</h2>
          {careAdvice.length > 0 ? (
            <>
              <ul className="space-y-2 text-sm">
                {careAdvice.map((item) => (
                  <li key={item.title}><strong>{item.title}:</strong> {item.advice}</li>
                ))}
              </ul>
              <p className="text-sm">See a doctor if symptoms get worse, last more than 2 days, or you notice pain or vision changes.</p>
            </>
          ) : (
            <p className="text-sm">No medicine is suggested for this result. Please see an eye doctor, and follow the next action above.</p>
          )}
          <p className="text-xs font-semibold text-[#8C4F08] border-t border-[#EFF3F2] pt-3">
            This AI-assisted result is not 100% accurate. Consult your nearest eye doctor.
          </p>
        </section>

        {/* SECTION 2: REPORTED SYMPTOMS & SECTION 3: IMAGE OBSERVATIONS */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            aria-label="Section 2: Reported symptoms"
            className="bg-white border border-[#DDE5E4] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0D636A]">
              <ClipboardList className="w-4 h-4" aria-hidden="true" />
              <span>Reported Symptoms</span>
            </div>
            <ul className="space-y-1.5 text-sm text-[#10242A]">
              {report.symptomsReported.map((symptom) => (
                <li key={symptom} className="font-medium">
                  · {symptom}
                </li>
              ))}
            </ul>
            <dl className="pt-3 border-t border-[#EFF3F2] grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#697C82]">Affected eye</dt>
                <dd className="font-semibold text-[#10242A] mt-0.5">
                  {report.affectedEyeLabel}
                </dd>
              </div>
              <div>
                <dt className="text-[#697C82]">Duration</dt>
                <dd className="font-semibold text-[#10242A] mt-0.5">
                  {report.durationLabel}
                </dd>
              </div>
            </dl>
            {report.riskFlagsTriggered.length > 0 && (
              <div className="pt-3 border-t border-[#EFF3F2]">
                <p className="text-xs text-[#697C82]">Reported risk context</p>
                <p className="text-xs font-medium text-[#A65E0A] mt-1">
                  {report.riskFlagsTriggered.join(' · ')}
                </p>
              </div>
            )}
          </div>

          <div
            aria-label="Section 3: Image observations"
            className="bg-white border border-[#DDE5E4] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0D636A]">
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>Image Quality & Observations</span>
            </div>
            <p className="text-sm font-semibold text-[#10242A]">{qualityCopy.label}</p>
            <p className="text-xs text-[#4A5E64] leading-relaxed">{qualityCopy.detail}</p>
            <ul className="pt-2 border-t border-[#EFF3F2] space-y-1.5 text-xs text-[#2D4047] leading-relaxed">
              {report.limitedObservations.map((obs) => (
                <li key={obs} className="flex items-start gap-2">
                  <Eye className="w-3.5 h-3.5 text-[#0D636A] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{obs}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* SECTION 5: GENERAL SAFETY GUIDANCE */}
        <section
          aria-label="Section 5: General safety guidance"
          className="bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D636A]">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>General Safety Guidance</span>
          </div>
          <ul className="space-y-2.5 text-sm text-[#2D4047] leading-relaxed">
            {report.educationalGuidance.map((tip, idx) => (
              <li key={tip} className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#0D636A] mt-0.5">
                  0{idx + 1}
                </span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          {/* Expandable Limitations & Provisional Ruleset Details (Mobile-friendly) */}
          <div className="pt-3 border-t border-[#EFF3F2]">
            <button
              type="button"
              aria-expanded={showLimitationsDetails}
              onClick={() => setShowLimitationsDetails((v) => !v)}
              className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left text-xs font-semibold text-[#0D636A] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Clinical Limitations & Safety Ruleset Details</span>
              </span>
              {showLimitationsDetails ? (
                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            {showLimitationsDetails && (
              <div className="mt-2.5 rounded-xl bg-[#F7F8F7] border border-[#DDE5E4] p-4 space-y-2 text-xs text-[#4A5E64] leading-relaxed">
                <p>
                  <strong className="text-[#10242A]">What this cannot establish:</strong>{' '}
                  {report.limitations}
                </p>
                <p>
                  <strong className="text-[#10242A]">Clinician review required:</strong>{' '}
                  {report.clinicianReviewRequired ? 'Yes — an in-person licensed optometrist or ophthalmologist exam is required for diagnosis or treatment.' : 'Yes.'}
                </p>
                <p>
                  <strong className="text-[#10242A]">Ruleset version:</strong>{' '}
                  <span className="font-mono">{report.rulesetVersion}</span> ({report.provisionalRulesetNotice})
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
