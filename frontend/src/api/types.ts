// Shapes from docs/superpowers/plans/2026-12-27-contract.md
export type Group = 'technical' | 'aptitude' | 'other';
export type Difficulty = 'normal' | 'hard';

export interface Topic {
  slug: string;
  name: string;
  group: Group;
  questionCount: number;
  generated: boolean;
}

export interface Question {
  id: number;
  topic: string;
  difficulty: Difficulty;
  /** HTML */
  context: string;
  text: string;
  options: string[];
  answer: number;
  explanation: string;
  fixedOrder: boolean;
}

export interface PersonalityItem {
  id: number;
  topic: string;
  text: string;
  trait: 'E' | 'A' | 'O' | 'C' | 'S';
  key: 1 | -1;
}

export interface Note {
  id: string;
  topic: string | null;
  title: string;
  html: string;
  questionCount: number;
}

export type SectionKind = 'questions' | 'personality' | 'abstract';

export interface SectionInfo {
  title: string;
  kind: SectionKind;
  n: number;
  minutes: number;
}

export interface MockInfo {
  id: string;
  name: string;
  sections: SectionInfo[];
}

export type Section = Omit<SectionInfo, 'kind'> &
  (
    | { kind: 'questions'; questions: Question[] }
    | { kind: 'personality'; questions: PersonalityItem[] }
    | { kind: 'abstract'; questions: [] }
  );

export interface Mock {
  id: string;
  name: string;
  sections: Section[];
}

export interface AnswerRow {
  mode: string;
  topic: string;
  question: string;
  explanation: string;
  chosen: string | null;
  correct: string;
  ok: boolean;
  sec: number;
}

export interface TopicStat {
  topic: string;
  correct: number;
  total: number;
}
