import { describe, expect, it } from 'vitest';
import { profile } from './personality';

const items = [
  { trait: 'E', key: 1 },
  { trait: 'E', key: -1 },
  { trait: 'A', key: 1 },
] as const;

describe('profile', () => {
  it('reverses negatively worded items', () => {
    const r = profile([...items], [4, 0, null]);
    expect(r.rows[0]).toEqual({ name: 'Extraversion', score: 5, mixed: false });
    expect(r.rows[1]).toEqual({ name: 'Agreeableness', score: null, mixed: false });
    expect(r).toMatchObject({ answered: 2, mostlyExtreme: true });
  });

  it('flags contradictory wordings', () => {
    const r = profile([...items], [4, 4, 2]);
    expect(r.rows[0]).toMatchObject({ score: 3, mixed: true });
  });

  it('copes with no answers', () => {
    expect(profile([...items], [])).toMatchObject({ answered: 0, mostlyExtreme: false });
  });
});
