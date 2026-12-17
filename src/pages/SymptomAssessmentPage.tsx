import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import {
  FormField,
  SelectableOptionCard,
  TextArea,
} from '../components/ui/FormControls';
import { ImmediateRedFlagBanner } from '../components/ui/UrgencyAlert';
import { useEyeCare } from '../context/EyeCareContext';
import {
  DURATION_OPTIONS,
  RISK_FACTOR_OPTIONS,
  SYMPTOM_OPTIONS,
} from '../data/mockData';
import { evaluateImmediateSafety } from '../services/triageEngine';
import { AffectedEye, RiskFactorId, SymptomDuration, SymptomId } from '../types/eyecare';

const STEP_TITLES = [
  'Basic symptoms',
  'Affected eye',
  'Duration',
  'Risk factors',
  'Review answers',
];

export default function SymptomAssessmentPage() {
  const navigate = useNavigate();
  const { draft, updateDraft, profile } = useEyeCare();
  const [step, setStep] = useState<number>(1);
  const [stepError, setStepError] = useState<string>('');

  const safety = useMemo(() => evaluateImmediateSafety(draft), [draft]);

  const toggleSymptom = (id: SymptomId) => {
    setStepError('');
    updateDraft((prev) => {
      const exists = prev.symptoms.includes(id);
      return {
        ...prev,
        symptoms: exists ? prev.symptoms.filter((s) => s !== id) : [...prev.symptoms, id],
      };
    });
  };

  const selectAffectedEye = (eye: AffectedEye) => {
    setStepError('');
    updateDraft((prev) => ({ ...prev, affectedEye: eye }));
  };

  const selectDuration = (duration: SymptomDuration) => {
    setStepError('');
    updateDraft((prev) => ({ ...prev, duration }));
  };

  const toggleRiskFactor = (id: RiskFactorId) => {
    setStepError('');
    updateDraft((prev) => {
      const exists = prev.riskFactors.includes(id);
      return {
        ...prev,
        riskFactors: exists
          ? prev.riskFactors.filter((r) => r !== id)
          : [...prev.riskFactors, id],
      };
    });
  };

  const handleContinue = () => {
    if (step === 1 && draft.symptoms.length === 0 && draft.riskFactors.length === 0) {
      setStepError('Select at least one symptom you are currently experiencing to continue.');
      return;
    }
    if (step === 2 && !draft.affectedEye) {
      setStepError('Please select whether the left eye, right eye, or both eyes are affected.');
      return;
    }
    if (step === 3 && !draft.duration) {
      setStepError('Please select how long these symptoms have been present.');
      return;
    }
    setStepError('');
    if (step < 5) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/screening/upload');
    }
  };

  const handleBack = () => {
    setStepError('');
    if (step > 1) {
      setStep((s) => s - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/dashboard');
    }
  };

  const selectedSymptomLabels = draft.symptoms.map(
    (id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label ?? id
  );
  const selectedDurationLabel =
    DURATION_OPTIONS.find((d) => d.id === draft.duration)?.label ?? '—';
  const affectedEyeLabel =
    draft.affectedEye === 'left'
      ? 'Left eye'
      : draft.affectedEye === 'right'
        ? 'Right eye'
        : draft.affectedEye === 'both'
          ? 'Both eyes'
          : '—';
  const selectedRiskLabels = draft.riskFactors.map(
    (id) => RISK_FACTOR_OPTIONS.find((r) => r.id === id)?.label ?? id
  );

  return (
    <AppShell
      mobileTitle={`Symptom Check · ${step}/5`}
      hideBottomNav
      backTo="/dashboard"
    >
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
        {/* Progress Header */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs sm:text-[13px]">
            <span className="font-semibold text-[#0D636A] tabular-nums">
              Step {step} of 5
            </span>
            <span className="text-[#4A5E64] font-medium">{STEP_TITLES[step - 1]}</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={step}
            aria-valuemin={1}
            aria-valuemax={5}
            aria-label="Symptom screening progress"
            className="w-full h-2 bg-[#E3EBEB] rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-[#0D636A] transition-all duration-200 rounded-full"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>
        </div>

        {/* Immediate Critical Safety Banner (Synchronous — never waits for Gemini) */}
        {safety.hasCriticalRedFlag && (
          <ImmediateRedFlagBanner
            reasons={safety.criticalReasons}
            onFindEmergencyCare={() => navigate('/clinics?filter=emergency')}
          />
        )}

        {/* Caution Banner when Pain / Blurred Vision / Light Sensitivity selected */}
        {!safety.hasCriticalRedFlag && safety.hasCautionFlag && (
          <div
            role="status"
            className="rounded-2xl border border-[#E8CD9A] bg-[#FDF4E5] p-4 flex items-start gap-3"
          >
            <AlertCircle
              className="w-5 h-5 text-[#A65E0A] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-[13px] text-[#3B2608] leading-snug space-y-1">
              <p className="font-semibold text-[#8C4F08]">Priority attention noted</p>
              <p>{safety.cautionReasons[0]}</p>
            </div>
          </div>
        )}

        {/* Step Content Card */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-7 space-y-5">
          {step === 1 && (
            <>
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-[#10242A]">
                  What eye symptoms are you experiencing?
                </h1>
                <p className="text-sm text-[#4A5E64] mt-1">
                  Select all that apply right now.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SYMPTOM_OPTIONS.map((item) => (
                  <SelectableOptionCard
                    key={item.id}
                    selected={draft.symptoms.includes(item.id)}
                    onToggle={() => toggleSymptom(item.id)}
                    title={item.label}
                    description={item.description}
                    cautionText={
                      item.caution ? 'Requires in-person clinician evaluation' : undefined
                    }
                  />
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-[#10242A]">
                  Which eye is affected?
                </h1>
                <p className="text-sm text-[#4A5E64] mt-1">
                  Choose one option so your report records laterality accurately.
                </p>
              </div>
              <div className="space-y-3">
                {(
                  [
                    {
                      id: 'left',
                      title: 'Left eye',
                      description: 'Symptoms are only noticeable in your left eye.',
                    },
                    {
                      id: 'right',
                      title: 'Right eye',
                      description: 'Symptoms are only noticeable in your right eye.',
                    },
                    {
                      id: 'both',
                      title: 'Both eyes',
                      description: 'Both eyes feel affected, even if one is slightly worse.',
                    },
                  ] as const
                ).map((option) => (
                  <SelectableOptionCard
                    key={option.id}
                    type="radio"
                    selected={draft.affectedEye === option.id}
                    onToggle={() => selectAffectedEye(option.id)}
                    title={option.title}
                    description={option.description}
                  />
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-[#10242A]">
                  How long have these symptoms lasted?
                </h1>
                <p className="text-sm text-[#4A5E64] mt-1">
                  Select the closest timeframe since discomfort first started.
                </p>
              </div>
              <div className="space-y-3">
                {DURATION_OPTIONS.map((option) => (
                  <SelectableOptionCard
                    key={option.id}
                    type="radio"
                    selected={draft.duration === option.id}
                    onToggle={() => selectDuration(option.id)}
                    title={option.label}
                    description={option.hint}
                  />
                ))}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-[#10242A]">
                  Do any of these safety or risk factors apply?
                </h1>
                <p className="text-sm text-[#4A5E64] mt-1">
                  Select any that apply. If none apply, leave them unchecked and continue.
                </p>
              </div>
              <div className="space-y-3">
                {RISK_FACTOR_OPTIONS.map((option) => (
                  <SelectableOptionCard
                    key={option.id}
                    selected={draft.riskFactors.includes(option.id)}
                    onToggle={() => toggleRiskFactor(option.id)}
                    title={option.label}
                    description={option.description}
                    cautionText={
                      option.critical ? 'Emergency red-flag indicator' : undefined
                    }
                  />
                ))}
              </div>

              <div className="pt-2">
                <FormField
                  id="symptom-notes"
                  label="Optional note for your summary"
                  description="For example: started after swimming, windy commute, or wearing new lenses."
                >
                  <TextArea
                    id="symptom-notes"
                    value={draft.notes}
                    onChange={(e) =>
                      updateDraft((prev) => ({ ...prev, notes: e.target.value }))
                    }
                    placeholder="Add any brief context you would like noted…"
                  />
                </FormField>
              </div>
            </>
          )}

          {step === 5 && (
            <>
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="w-6 h-6 text-[#0D636A] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h1 className="text-xl sm:text-2xl font-semibold text-[#10242A]">
                    Review your answers
                  </h1>
                  <p className="text-sm text-[#4A5E64] mt-1">
                    Confirm everything looks accurate before adding optional eye photographs.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#EFF3F2] border border-[#DDE5E4] rounded-xl px-4">
                <div className="py-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#697C82]">Patient context</p>
                    <p className="text-sm font-medium text-[#10242A] mt-0.5">
                      Age {profile.age || '30'} · Contact lenses:{' '}
                      {profile.contactLensUsage === 'none'
                        ? 'None'
                        : profile.contactLensUsage === 'daily'
                          ? 'Daily wear'
                          : 'Occasional wear'}
                    </p>
                  </div>
                  <Link
                    to="/profile/edit"
                    className="min-h-[36px] px-2.5 text-xs font-semibold text-[#0D636A] hover:bg-[#E4F3F3] rounded-lg inline-flex items-center gap-1 shrink-0"
                  >
                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Profile</span>
                  </Link>
                </div>

                <div className="py-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#697C82]">Symptoms reported</p>
                    <p className="text-sm font-medium text-[#10242A] mt-0.5">
                      {selectedSymptomLabels.join(', ') || 'None selected'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-[36px] px-2.5 text-xs font-semibold text-[#0D636A] hover:bg-[#E4F3F3] rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="py-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#697C82]">Affected eye</p>
                    <p className="text-sm font-medium text-[#10242A] mt-0.5">
                      {affectedEyeLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-[36px] px-2.5 text-xs font-semibold text-[#0D636A] hover:bg-[#E4F3F3] rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="py-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#697C82]">Duration</p>
                    <p className="text-sm font-medium text-[#10242A] mt-0.5">
                      {selectedDurationLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="min-h-[36px] px-2.5 text-xs font-semibold text-[#0D636A] hover:bg-[#E4F3F3] rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="py-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#697C82]">Risk factors</p>
                    <p className="text-sm font-medium text-[#10242A] mt-0.5">
                      {selectedRiskLabels.length > 0
                        ? selectedRiskLabels.join(', ')
                        : 'None reported'}
                    </p>
                    {draft.notes && (
                      <p className="text-xs text-[#4A5E64] mt-1">Note: {draft.notes}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="min-h-[36px] px-2.5 text-xs font-semibold text-[#0D636A] hover:bg-[#E4F3F3] rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {stepError && (
            <div
              role="alert"
              className="rounded-xl border border-[#E7B5B5] bg-[#FDECEC] p-3.5 flex items-center gap-2.5 text-sm font-medium text-[#9E1C1C]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{stepError}</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-between gap-3">
            <Button
              variant="outline"
              size="lg"
              onClick={handleBack}
              iconLeft={<ArrowLeft className="w-4 h-4" />}
            >
              Back
            </Button>

            <Button
              size="lg"
              onClick={handleContinue}
              iconRight={<ArrowRight className="w-4 h-4" />}
              className="flex-1 sm:flex-none"
            >
              {step === 5 ? 'Continue to Eye Photos' : 'Continue'}
            </Button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
