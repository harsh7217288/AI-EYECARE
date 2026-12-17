import { ScreeningReport } from '../types/eyecare';

/**
 * Fixed self-care advice, deliberately not AI-generated: no prescription medicines,
 * and nothing at all when the report suggests a clinician is needed.
 */
const NEEDS_DOCTOR = /pain|blur|vision|light sensi|foreign|chemical|trauma|injur|discharge|surgery|contact lens/i;

const RULES: Array<[RegExp, string, string]> = [
  [/itch/i, 'Itching', 'Do not rub. Use a clean cool compress for 5–10 minutes.'],
  [/red|irrit|dry|grit|water|tear/i, 'Redness, irritation or watering',
    'Rest from screens. You can ask a pharmacist about preservative-free lubricating eye drops (artificial tears). Do not use “redness relief” or steroid drops.'],
  [/swell/i, 'Eyelid swelling', 'For a small tender lump on the lid, use a clean warm compress for 5–10 minutes. Do not squeeze it.'],
];

export function getCareAdvice(report: ScreeningReport): Array<{ title: string; advice: string }> {
  const symptoms = report.symptomsReported.join(' | ');
  if (
    report.urgency !== 'routine' ||
    report.redFlags.length > 0 ||
    report.riskFlagsTriggered.length > 0 ||
    NEEDS_DOCTOR.test(symptoms)
  ) {
    return [];
  }
  const matches = RULES.filter(([pattern]) => report.symptomsReported.some((s) => pattern.test(s)));
  // Any symptom we have no advice for means the whole case goes to a doctor.
  const allCovered = report.symptomsReported.every((s) => RULES.some(([pattern]) => pattern.test(s)));
  return allCovered ? matches.map(([, title, advice]) => ({ title, advice })) : [];
}
