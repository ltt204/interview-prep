import { describe, expect, it } from 'vitest';
import { GENERATORS, generateAbstract, genOdd, svg, type Figure } from './abstract';

describe('abstract generator', () => {
  it('draws shape, fill and dots as SVG', () => {
    const s = svg({ shape: 2, rot: 90, fill: 1, size: 2, n: 2 }, 70);
    expect(s).toContain('<svg viewBox="0 0 100 100" width="70" height="70">');
    expect(s).toContain('rotate(90) scale(0.85)');
    expect(s).toContain('fill="#222"');
    expect(s.match(/<circle/g)).toHaveLength(2);
  });

  it('gives five distinct options with a valid answer', () => {
    for (const gen of GENERATORS)
      for (let i = 0; i < 300; i++) {
        const q = gen();
        expect(q.options).toHaveLength(5);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(5);
        if (q.type !== 'odd one out') expect(new Set(q.options).size).toBe(5);
        expect(q.explanation).not.toContain('undefined');
      }
  });

  it('odd one out has exactly one figure that stands alone on an attribute', () => {
    for (let i = 0; i < 500; i++) {
      const { figures, answer } = genOdd();
      const loners = new Set<number>();
      for (const a of Object.keys(figures[0]) as (keyof Figure)[])
        figures.forEach((f, j) => {
          if (figures.filter((g) => g[a] === f[a]).length === 1) loners.add(j);
        });
      expect([...loners]).toEqual([answer]);
    }
  });

  it('mixes the four kinds equally', () => {
    const count: Record<string, number> = {};
    for (const q of generateAbstract(12)) count[q.type] = (count[q.type] ?? 0) + 1;
    expect(count).toEqual({ sequence: 3, matrix: 3, analogy: 3, 'odd one out': 3 });
  });
});
