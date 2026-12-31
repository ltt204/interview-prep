// One shape for every kind of thing that can be asked, in practice and in mocks.
import { getPersonality, getQuestions } from '../api/client';
import type { Difficulty, PersonalityItem, Question } from '../api/types';
import { generateAbstract, type AbstractQuestion } from './abstract';
import { LIKERT } from './personality';
import { prep } from './quiz';

export interface Item {
  topic: string;
  context: string;
  text: string;
  options: string[];
  /** -1 for personality: there is no right answer */
  answer: number;
  explanation: string;
  /** abstract puzzles only */
  type?: string;
  trait?: PersonalityItem['trait'];
  key?: PersonalityItem['key'];
}

export const fromQuestions = (qs: Question[]): Item[] => qs.map(prep);
export const fromPersonality = (ps: PersonalityItem[]): Item[] =>
  ps.map((p) => ({ ...p, context: '', options: LIKERT, answer: -1, explanation: '' }));
export const fromAbstract = (n: number): AbstractQuestion[] => generateAbstract(n);

export interface Round {
  topic: string;
  name: string;
  n: number;
  difficulty?: Difficulty;
}

export async function loadRound({ topic, n, difficulty }: Round): Promise<Item[]> {
  if (topic === 'abstract') return fromAbstract(n);
  if (topic === 'personality') return fromPersonality(await getPersonality(n));
  return fromQuestions(await getQuestions({ topic, n, difficulty }));
}

// the round being practised. Also kept in sessionStorage: after a rebuild, Next answers a navigation with a full page load
export let current: (Round & { items: Item[] }) | undefined;
export const setCurrent = (r: typeof current) => {
  current = r;
  sessionStorage.setItem('round', JSON.stringify(r));
};
export const savedRound = (): typeof current => JSON.parse(sessionStorage.getItem('round') ?? 'null') ?? undefined;
