import { describe, expect, it } from 'vitest';
import { countChoices, noteOrder, percent, weakestFirst } from './view';

const t = (questionCount: number, slug = 'java', generated = false) => ({ slug, questionCount, generated });
const enabled = (x: ReturnType<typeof t>) => countChoices(x).filter((c) => !c.disabled).map((c) => c.label);

describe('view rules', () => {
  it('limits round sizes to the topic size', () => {
    expect(enabled(t(100))).toEqual(['10', '20', '50']);
    expect(enabled(t(14))).toEqual(['10', 'All (14)']);
    expect(enabled(t(20))).toEqual(['10', '20']);
    expect(enabled(t(23))).toEqual(['10', '20', 'All (23)']);
    expect(enabled(t(1))).toEqual(['All (1)']);
    expect(enabled(t(0, 'abstract', true))).toEqual(['10', '20', '50']);
  });

  it('numbers notes within their topic', () => {
    const notes = [{ id: 'a', topic: 'os' }, { id: 'b', topic: 'db' }, { id: 'c', topic: 'os' }];
    expect(noteOrder(notes, notes[2])).toEqual({ n: 2, total: 2, prev: notes[0], next: undefined });
  });

  it('orders stats weakest first and handles no answers', () => {
    const s = (topic: string, correct: number, total: number) => ({ topic, correct, total });
    expect(weakestFirst([s('a', 9, 10), s('b', 1, 4), s('c', 0, 0)]).map((x) => x.topic)).toEqual(['b', 'a']);
    expect(percent(0, 0)).toBeNull();
    expect(percent(2, 3)).toBe(67);
  });
});
