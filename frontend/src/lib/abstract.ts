// Abstract reasoning generator, ported from app.js. The RNG call order matches the original.
import { pick, shuffle } from './random';

export interface Figure {
  shape: number;
  rot: number;
  fill: number;
  size: number;
  n: number;
}
type Attr = keyof Figure;

export type PuzzleType = 'sequence' | 'matrix' | 'analogy' | 'odd one out';

export interface AbstractQuestion {
  topic: 'abstract';
  type: PuzzleType;
  /** HTML using the classes "seq" and "mx"; empty for odd one out */
  context: string;
  text: string;
  /** SVG markup */
  options: string[];
  answer: number;
  explanation: string;
  fixedOrder: true;
}

const SHAPES = [
  'M50 12 L82 55 L62 55 L62 88 L38 88 L38 55 L18 55 Z',
  'M22 18 H46 V54 H78 V78 H22 Z',
  'M18 66 A32 32 0 0 1 82 66 Z',
  'M28 12 H36 V88 H28 Z M36 12 L80 32 L36 52 Z',
];
const SIZES = [0.6, 0.8, 1];

export function svg(it: Figure, sz = 84): string {
  let g =
    '<g transform="translate(50 46) rotate(' + it.rot + ') scale(' + SIZES[it.size] * 0.85 + ') translate(-50 -50)"><path d="' +
    SHAPES[it.shape] + '" fill="' + (it.fill ? '#222' : '#fff') + '" stroke="#222" stroke-width="4" fill-rule="evenodd"/></g>';
  for (let i = 0; i < it.n; i++) g += '<circle cx="' + (50 + (i - (it.n - 1) / 2) * 12) + '" cy="93" r="4" fill="#d33"/>';
  return '<svg viewBox="0 0 100 100" width="' + sz + '" height="' + sz + '">' + g + '</svg>';
}

const key = (o: Figure) => JSON.stringify(o);

/** The correct figure plus 4 near misses, each differing in one attribute. */
export function choices(ok: Figure): { options: string[]; answer: number; figures: Figure[] } {
  const seen = new Set([key(ok)]);
  const wrong: Figure[] = [];
  while (wrong.length < 4) {
    const o = { ...ok };
    const a = pick<Attr>(['rot', 'fill', 'size', 'n', 'shape']);
    if (a === 'rot') o.rot = (o.rot + pick([45, 90, 180, 270])) % 360;
    if (a === 'fill') o.fill = 1 - o.fill;
    if (a === 'size') o.size = (o.size + pick([1, 2])) % 3;
    if (a === 'n') o.n = o.n + (o.n >= 5 ? -1 : o.n <= 0 ? 1 : pick([1, -1]));
    if (a === 'shape') o.shape = (o.shape + pick([1, 2, 3])) % 4;
    if (!seen.has(key(o))) {
      seen.add(key(o));
      wrong.push(o);
    }
  }
  const figures = shuffle([ok, ...wrong]);
  return { options: figures.map((o) => svg(o, 70)), answer: figures.findIndex((o) => key(o) === key(ok)), figures };
}

const figure = (): Figure => ({
  shape: pick([0, 1, 2, 3]),
  rot: pick([0, 90, 180, 270]),
  fill: pick([0, 1]),
  size: pick([0, 1, 2]),
  n: pick([0, 1, 2]),
});

const NAMES: Record<Attr, string> = { shape: 'shape', rot: 'rotation', fill: 'fill', size: 'size', n: 'number of dots' };

const puzzle = (type: PuzzleType, context: string, text: string, c: { options: string[]; answer: number }, explanation: string): AbstractQuestion => ({
  topic: 'abstract',
  type,
  context,
  text,
  options: c.options,
  answer: c.answer,
  explanation,
  fixedOrder: true,
});

export function genSequence(): AbstractQuestion {
  const rules = shuffle<Attr>(['rot', 'fill', 'size', 'n', 'shape']).slice(0, Math.random() < 0.4 ? 3 : 2);
  const has = (r: Attr) => rules.includes(r);
  const step = pick([45, 90, -90, 135]);
  const nd = pick([1, -1]);
  const b: Figure = {
    shape: pick([0, 1, 2, 3]),
    rot: pick([0, 90, 180, 270]),
    fill: pick([0, 1]),
    size: pick([0, 1, 2]),
    n: has('n') ? (nd > 0 ? pick([0, 1]) : 4) : pick([0, 1, 2]),
  };
  const at = (k: number): Figure => ({
    shape: has('shape') ? (b.shape + k) % 4 : b.shape,
    rot: has('rot') ? (((b.rot + k * step) % 360) + 360) % 360 : b.rot,
    fill: has('fill') ? (b.fill + k) % 2 : b.fill,
    size: has('size') ? (b.size + k) % 3 : b.size,
    n: has('n') ? b.n + nd * k : b.n,
  });
  const seq = [0, 1, 2, 3].map(at);
  const why: Record<Attr, string> = {
    rot: 'Rotation changes by ' + step + '° each step.',
    fill: 'Fill alternates solid/empty.',
    size: 'Size cycles small→medium→large.',
    n: 'Red dots ' + (nd > 0 ? 'increase' : 'decrease') + ' by 1 each step.',
    shape: 'Shapes repeat in the order arrow → L → half-circle → flag, then start again.',
  };
  return puzzle(
    'sequence',
    '<div class="seq">' + seq.map((s) => svg(s)).join('') + '<b style="font-size:40px">?</b></div>',
    'Which figure comes next in the sequence?',
    choices(at(4)),
    rules.map((r) => why[r]).join(' '),
  );
}

/** 3x3 grid: one attribute changes down the rows, another across the columns, sometimes a third diagonally. */
export function genMatrix(): AbstractQuestion {
  const [r, c, d] = shuffle(['shape', 'rot', 'size', 'n'] as const);
  const diag = Math.random() < 0.5;
  const b = figure();
  const vals = { shape: shuffle([0, 1, 2, 3]), rot: shuffle([0, 90, 180, 270]), size: shuffle([0, 1, 2]), n: shuffle([0, 1, 2, 3]) };
  const at = (y: number, x: number): Figure => {
    const o = { ...b, [r]: vals[r][y], [c]: vals[c][x] };
    if (diag) o[d] = vals[d][(x + y) % 3];
    return o;
  };
  const cells = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => svg(at(Math.floor(i / 3), i % 3)));
  return puzzle(
    'matrix',
    '<div class="mx">' + cells.join('') + '<b>?</b></div>',
    'Which figure completes the grid?',
    choices(at(2, 2)),
    'Down the rows the ' + NAMES[r] + ' changes; across the columns the ' + NAMES[c] + ' changes.' +
      (diag ? ' The ' + NAMES[d] + ' appears once in every row and column.' : ''),
  );
}

/** A is to B as C is to ? */
export function genAnalogy(): AbstractQuestion {
  const rules = shuffle(['rot', 'fill', 'size', 'n'] as const).slice(0, 2);
  const step = pick([90, -90, 180]);
  const ds = pick([1, -1]);
  const dn = pick([1, -1]);
  const start = () => {
    const o = figure();
    if (rules.includes('size')) o.size = ds > 0 ? pick([0, 1]) : pick([1, 2]);
    if (rules.includes('n')) o.n = dn > 0 ? pick([0, 1, 2]) : pick([1, 2, 3]);
    return o;
  };
  const change = (o: Figure) => {
    const t = { ...o };
    if (rules.includes('rot')) t.rot = (t.rot + step + 360) % 360;
    if (rules.includes('fill')) t.fill = 1 - t.fill;
    if (rules.includes('size')) t.size += ds;
    if (rules.includes('n')) t.n += dn;
    return t;
  };
  const A = start();
  const C = start();
  C.shape = (A.shape + pick([1, 2, 3])) % 4;
  const why = {
    rot: 'rotates by ' + step + '°',
    fill: 'swaps solid/empty',
    size: 'gets one size ' + (ds > 0 ? 'bigger' : 'smaller'),
    n: (dn > 0 ? 'gains' : 'loses') + ' one dot',
  };
  return puzzle(
    'analogy',
    '<div class="seq">' + svg(A) + '<b>→</b>' + svg(change(A)) + '</div><div class="seq">' + svg(C) + '<b>→</b><b>?</b></div>',
    'The first figure changes into the second. What does the third change into?',
    choices(change(C)),
    'The figure ' + rules.map((k) => why[k]).join(' and ') + '.',
  );
}

/**
 * Four figures share one attribute, one does not. Every other attribute value appears at least twice,
 * so no second figure can stand out on a single attribute.
 */
export function genOdd(): AbstractQuestion & { figures: Figure[] } {
  const k = pick<Attr>(['shape', 'fill', 'size', 'n', 'rot']);
  const range: Record<Attr, number[]> = { shape: [0, 1, 2, 3], fill: [0, 1], size: [0, 1, 2], n: [0, 1, 2, 3], rot: [0, 90, 180, 270] };
  const base = figure();
  const [same, other] = shuffle(range[k]);
  const figs = [0, 1, 2, 3, 4].map((i) => ({ ...base, [k]: i ? same : other }));
  const free = shuffle((['shape', 'fill', 'size', 'n'] as const).filter((a) => a !== k && !(k === 'rot' && a === 'shape'))).slice(0, 2);
  for (const a of free) {
    const [x, y] = shuffle(range[a]);
    shuffle([x, x, y, y, y]).forEach((v, i) => (figs[i][a] = v));
  }
  const all = shuffle(figs.map((f, i) => ({ f, odd: !i })));
  return {
    ...puzzle(
      'odd one out',
      '',
      'Which figure is the odd one out?',
      { options: all.map((o) => svg(o.f, 70)), answer: all.findIndex((o) => o.odd) },
      'The other four share the same ' + NAMES[k] + '.',
    ),
    figures: all.map((o) => o.f),
  };
}

export const GENERATORS: (() => AbstractQuestion)[] = [genSequence, genMatrix, genAnalogy, genOdd];

/** n puzzles, the four kinds in equal shares, in random order. */
export const generateAbstract = (n: number): AbstractQuestion[] =>
  shuffle(Array.from({ length: n }, (_, i) => GENERATORS[i % GENERATORS.length])).map((g) => g());
