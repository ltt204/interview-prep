// Small pure rules behind the screens.
import type { Group, Note, Topic, TopicStat } from '../api/types';

export const GROUPS: [Group, string][] = [
  ['technical', 'Technical'],
  ['aptitude', 'Aptitude'],
  ['other', 'Other'],
];
export const groupName = (g: Group) => GROUPS.find(([k]) => k === g)![1];

/** Notes list filter. topic: a slug, 'general' for notes with no topic, or null for all. Every word of q must be in the title or body. */
export function filterNotes<T extends Pick<Note, 'topic' | 'title' | 'html'>>(notes: T[], topic: string | null, q: string): T[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return notes.filter((n) => {
    if (topic && (n.topic ?? 'general') !== topic) return false;
    if (!words.length) return true;
    // tags out first, so "table" does not match every <table>
    const text = `${n.title} ${n.html.replace(/<[^>]*>/g, ' ')}`.toLowerCase().replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
    return words.every((w) => text.includes(w));
  });
}

/** Where a note sits in its topic's reading order (the order the server sends). */
export function noteOrder<T extends Pick<Note, 'id' | 'topic'>>(notes: T[], note: T) {
  const same = notes.filter((n) => n.topic === note.topic);
  const i = same.findIndex((n) => n.id === note.id);
  return { n: i + 1, total: same.length, prev: same[i - 1], next: same[i + 1] };
}

export const percent = (correct: number, total: number) => (total ? Math.round((100 * correct) / total) : null);

/** Round sizes offered for a topic. The first size above the topic size becomes "All (N)"; under 10, that is the only choice. */
export function countChoices(t: Pick<Topic, 'slug' | 'questionCount' | 'generated'>) {
  if (!t.generated && t.slug !== 'personality' && t.questionCount < 10)
    return [{ n: t.questionCount, label: `All (${t.questionCount})`, disabled: false }];
  const limit = t.generated || t.slug === 'personality' ? Infinity : t.questionCount;
  return [10, 20, 50].map((n, i, sizes) => {
    if (n <= limit) return { n, label: String(n), disabled: false };
    const all = limit > (sizes[i - 1] ?? 0);
    return all ? { n: limit, label: `All (${limit})`, disabled: false } : { n, label: String(n), disabled: true };
  });
}

export const weakestFirst = (stats: TopicStat[]) =>
  [...stats].filter((s) => s.total > 0).sort((a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total);
