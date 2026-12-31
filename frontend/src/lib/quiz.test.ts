import { describe, expect, it } from 'vitest';
import { answerRow, prep } from './quiz';
import { shuffle } from './random';

const q = { topic: 'java', text: 'T', explanation: 'E', options: ['a', 'b', 'c', 'd'], answer: 2, fixedOrder: false };

describe('shuffle and prep', () => {
  it('shuffle keeps the items and leaves the input alone', () => {
    const a = [1, 2, 3, 4, 5];
    expect(shuffle(a).sort()).toEqual(a);
    expect(a).toEqual([1, 2, 3, 4, 5]);
  });

  it('keeps the answer on the same text', () => {
    for (let i = 0; i < 100; i++) {
      const p = prep(q);
      expect(p.options[p.answer]).toBe('c');
      expect([...p.options].sort()).toEqual(q.options);
    }
  });

  it('respects fixedOrder', () => {
    const fixed = { ...q, fixedOrder: true };
    expect(prep(fixed)).toBe(fixed);
  });
});

describe('answerRow', () => {
  it('logs option text, or letters for abstract puzzles', () => {
    expect(answerRow('train', q, 0, 7)).toEqual({
      mode: 'train', topic: 'java', question: 'T', explanation: 'E', chosen: 'a', correct: 'c', ok: false, sec: 7,
    });
    expect(answerRow('mock:cognitive', { ...q, type: 'matrix' }, null)).toMatchObject({
      question: 'abstract matrix', chosen: null, correct: 'C', ok: false, sec: 0,
    });
  });
});
