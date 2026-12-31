import type { PersonalityItem } from '../api/types';

export const LIKERT = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];

export const TRAITS: Record<PersonalityItem['trait'], string> = {
  E: 'Extraversion',
  A: 'Agreeableness',
  O: 'Openness',
  C: 'Conscientiousness',
  S: 'Emotional stability',
};

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

/** answers[i] is the LIKERT index for items[i]; null or missing if unanswered. */
export function profile(items: Pick<PersonalityItem, 'trait' | 'key'>[], answers: (number | null | undefined)[]) {
  const rows = Object.entries(TRAITS).map(([t, name]) => {
    const side = (key: 1 | -1) =>
      items.flatMap((q, i) => {
        const a = answers[i];
        return q.trait === t && q.key === key && a != null ? [key > 0 ? a + 1 : 5 - a] : [];
      });
    const p = side(1);
    const m = side(-1);
    const all = [...p, ...m];
    return {
      name,
      /** 1-5 */
      score: all.length ? mean(all) : null,
      // a big gap between the two wordings of one trait suggests contradictory answers
      mixed: p.length > 0 && m.length > 0 && Math.abs(mean(p) - mean(m)) >= 1.5,
    };
  });
  const given = answers.filter((x) => x != null);
  return {
    rows,
    answered: given.length,
    /** more than 60% of the answers are at either end of the scale */
    mostlyExtreme: given.length > 0 && given.filter((x) => x === 0 || x === 4).length / given.length > 0.6,
  };
}
