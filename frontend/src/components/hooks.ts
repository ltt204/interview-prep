'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useHydrated, useStore } from '@/lib/store';

/** Runs load on mount and whenever key changes; retry runs it again. */
export function useFetch<T>(load: (signal: AbortSignal) => Promise<T>, key: unknown = '') {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  const [attempt, setAttempt] = useState(0);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });
  useEffect(() => {
    const c = new AbortController();
    setState((s) => ({ data: s.data }));
    loader.current(c.signal).then(
      (data) => !c.signal.aborted && setState({ data }),
      (e: Error) => !c.signal.aborted && setState({ error: e.message }),
    );
    return () => c.abort();
  }, [key, attempt]);
  return { ...state, retry: () => setAttempt((a) => a + 1) };
}

/** The Grid / Rows choice: one setting for every list. */
export function useRows() {
  useHydrated();
  const rows = useStore((s) => s.rows);
  return [rows, (v: boolean) => useStore.setState({ rows: v })] as const;
}

export function useMedia(query: string) {
  return useSyncExternalStore(
    (f) => {
      const m = matchMedia(query);
      m.addEventListener('change', f);
      return () => m.removeEventListener('change', f);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

export const usePhone = () => useMedia('(max-width: 600px)');

/** Keyboard shortcuts. handle returns true when it used the key. */
export function useKeys(handle: (key: string) => boolean | void) {
  const ref = useRef(handle);
  useEffect(() => {
    ref.current = handle;
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const el = e.target as Element;
      if (e.ctrlKey || e.metaKey || e.altKey || el.closest('input, select, textarea')) return;
      // a focused control keeps its own action; Space still means "next" from an option
      const control = el.closest('button:not(:disabled), a, summary');
      if (control && (e.key === 'Enter' || (e.key === ' ' && !control.matches('.opt')))) return;
      if (ref.current(e.key)) e.preventDefault();
    };
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, []);
}
