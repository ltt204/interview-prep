import type { AnswerRow, Difficulty, Mock, MockInfo, Note, PersonalityItem, Question, Topic, TopicStat } from './types';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(path, init);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(res.status, body?.error ?? `HTTP ${res.status}`);
  }
  return res;
}

const get = async <T>(path: string, signal?: AbortSignal): Promise<T> => (await request(path, { signal })).json() as Promise<T>;

const query = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) q.set(k, String(v));
  const s = q.toString();
  return s && `?${s}`;
};

export const getTopics = (signal?: AbortSignal) => get<Topic[]>('/api/topics', signal);

/** Options arrive in source order: pass each question through prep() before showing it. */
export const getQuestions = (p: { topic: string; note?: string; n: number; difficulty?: Difficulty }, signal?: AbortSignal) =>
  get<Question[]>('/api/questions' + query(p), signal);

/** n must be a multiple of 10. */
export const getPersonality = (n: number, signal?: AbortSignal) =>
  get<PersonalityItem[]>('/api/questions' + query({ topic: 'personality', n }), signal);

export const getNotes = (topic?: string, signal?: AbortSignal) => get<Note[]>('/api/notes' + query({ topic }), signal);

export const getMocks = (signal?: AbortSignal) => get<MockInfo[]>('/api/mocks', signal);

export const getMock = (id: string, signal?: AbortSignal) => get<Mock>('/api/mocks/' + encodeURIComponent(id), signal);

export const getStats = (signal?: AbortSignal) => get<TopicStat[]>('/api/stats', signal);

export async function postAnswers(rows: AnswerRow[]): Promise<void> {
  await request('/api/answers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(rows),
  });
}
