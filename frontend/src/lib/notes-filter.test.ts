import { expect, it } from 'vitest';
import { filterNotes } from './view';

it('filters notes by topic and words in the title or text', () => {
  const notes = [
    { topic: 'java', title: 'Generics', html: '<p>List&lt;T&gt; and type <b>erasure</b></p>' },
    { topic: null, title: 'Plan', html: '<table><tr><td>days</td></tr></table>' },
  ];
  const titles = (topic: string | null, q: string) => filterNotes(notes, topic, q).map((n) => n.title);
  expect(titles(null, '')).toEqual(['Generics', 'Plan']);
  expect(titles('general', '')).toEqual(['Plan']);
  expect(titles('java', 'days')).toEqual([]);
  expect(titles(null, 'ERASURE  generics')).toEqual(['Generics']);
  expect(titles(null, 'list<t>')).toEqual(['Generics']);
  expect(titles(null, 'table')).toEqual([]);
});
