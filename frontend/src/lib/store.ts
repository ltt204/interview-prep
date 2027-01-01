import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Item, Round } from './items';

export interface SavedRound extends Round {
  items: Item[];
  i: number;
  answers: (number | null)[];
}

export interface MockSection {
  title: string;
  minutes: number;
  personality: boolean;
  items: Item[];
}

export interface SavedMock {
  id: string;
  name: string;
  sections: MockSection[];
  si: number;
  qi: number;
  running: boolean;
  /** wall clock, so a reload does not add time */
  deadline: number;
  answers: (number | null)[][];
  /** the answers reached the server */
  logged: boolean;
}

export const useStore = create<{ rows: boolean; collapsed?: boolean; round?: SavedRound; mock?: SavedMock }>()(
  // skipHydration: the first render must match the prerendered HTML
  persist((): { rows: boolean; collapsed?: boolean; round?: SavedRound; mock?: SavedMock } => ({ rows: false }), { name: 'aptitude', skipHydration: true }),
);

/** False on the first render, then true with the saved state loaded. */
export function useHydrated() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!useStore.persist.hasHydrated()) void useStore.persist.rehydrate();
    setReady(true);
  }, []);
  return ready;
}

export const startRound = (r: Round & { items: Item[] }) => useStore.setState({ round: { ...r, i: 0, answers: [] } });

export const mockInProgress = (m?: SavedMock) => !!m && (m.running || m.si > 0) && m.si < m.sections.length;
