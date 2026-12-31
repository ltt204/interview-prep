export const shuffle = <T>(a: readonly T[]): T[] => {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

export const pick = <T>(a: readonly T[]): T => a[(Math.random() * a.length) | 0];
