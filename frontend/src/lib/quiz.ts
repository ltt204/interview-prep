import type { AnswerRow } from '../api/types';
import { shuffle } from './random';

export const LETTERS = 'ABCDE';

/** Shuffles the options and moves `answer` with them, unless the order is fixed. */
export function prep<T extends { options: string[]; answer: number; fixedOrder: boolean }>(q: T): T {
  if (q.fixedOrder) return q;
  const o = shuffle(q.options.map((t, i) => ({ t, correct: i === q.answer })));
  return { ...q, options: o.map((x) => x.t), answer: o.findIndex((x) => x.correct) };
}

interface Answerable {
  topic: string;
  text: string;
  explanation: string;
  options: string[];
  answer: number;
  /** set on generated abstract puzzles, whose options are SVG */
  type?: string;
}

/** One row of the answer log. mode is 'train' or 'mock:<id>'; chosen is the option index, null if unanswered. */
export function answerRow(mode: string, q: Answerable, chosen: number | null, sec = 0): AnswerRow {
  const label = (i: number) => (q.type ? LETTERS[i] : q.options[i]);
  return {
    mode,
    topic: q.topic,
    question: q.type ? 'abstract ' + q.type : q.text,
    explanation: q.explanation,
    chosen: chosen == null ? null : label(chosen),
    correct: label(q.answer),
    ok: chosen === q.answer,
    sec,
  };
}
