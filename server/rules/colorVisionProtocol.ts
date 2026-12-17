// Fill ONLY from a licensed plate set and its authorized scoring protocol.
// Images go unmodified in public/color-vision/, with names that do not reveal answers.
export interface Plate {
  id: string;
  image: string; // e.g. '/color-vision/p01.png'
  input: 'number' | 'tracing';
  classification: string;
  expected: string;
  alternatives: string[];
}
export interface Protocol {
  name: string;
  version: string;
  plates: Plate[];
  /** null until supplied by the protocol; results then stay inconclusive. */
  rules: { scoredPlateIds: string[]; noFlagMinCorrect: number; flagMaxCorrect: number } | null;
}
export const protocol: Protocol = { name: 'Color Vision Screening', version: 'unconfigured', plates: [], rules: null };

export type Answers = Record<string, { value: string } | { cannot: true } | { traced: true }>;

export function score(p: Protocol, answers: Answers, symptomsChanged: boolean) {
  let outcome: 'no_flags' | 'possible_deficiency' | 'inconclusive' = 'inconclusive';
  let correct: number | null = null;
  const r = p.rules;
  if (r && r.scoredPlateIds.length && r.scoredPlateIds.every((id) => answers[id])) {
    correct = r.scoredPlateIds.filter((id) => {
      const plate = p.plates.find((x) => x.id === id);
      const a = answers[id];
      return plate && 'value' in a && [plate.expected, ...plate.alternatives].includes(a.value.trim());
    }).length;
    if (correct >= r.noFlagMinCorrect) outcome = 'no_flags';
    else if (correct <= r.flagMaxCorrect) outcome = 'possible_deficiency';
  }
  return { outcome, correct, total: r?.scoredPlateIds.length ?? 0, examRecommended: symptomsChanged || outcome !== 'no_flags' };
}
