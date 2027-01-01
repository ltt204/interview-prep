'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { getNotes, getTopics } from '@/api/client';
import type { Note } from '@/api/types';
import { Chip, GRID, Heading, Hint, Html, LayoutChoice, Loading, Page, PageHeader, Panel, SPLIT } from '@/components/common';
import { useFetch, useRows } from '@/components/hooks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { loadRound } from '@/lib/items';
import { startRound } from '@/lib/store';
import { cn } from '@/lib/utils';
import { filterNotes, GROUPS, noteOrder } from '@/lib/view';

const load = (signal: AbortSignal) => Promise.all([getNotes(undefined, signal), getTopics(signal)]);

export default function Notes() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get('id');
  const slug = params.get('topic');
  const q = params.get('q') ?? '';
  // set by the chips, so that picking a one-note topic stays on the list
  const listed = params.has('list');
  const { data, error, retry } = useFetch(load);
  const [rows] = useRows();
  const [startError, setStartError] = useState('');

  async function practise(n: Note) {
    setStartError('');
    const round = { topic: n.topic ?? '', note: n.id, name: n.title, n: Math.min(n.questionCount, 100) };
    try {
      startRound({ ...round, items: await loadRound(round) });
      router.push('/practice/');
    } catch (e) {
      setStartError((e as Error).message);
    }
  }

  const [all = [], topics = []] = data ?? [];
  const list = filterNotes(all, slug, q);
  const topicOf = (n: Note) => topics.find((t) => t.slug === n.topic);
  const name = (n: Note) => topicOf(n)?.name ?? 'General';
  const href = (n: Note) => `/notes/?id=${encodeURIComponent(n.id)}`;
  // "read notes first" goes straight to the reader when the topic has only one
  const note = id ? all.find((n) => n.id === id) : slug && !listed && list.length === 1 ? list[0] : undefined;

  if (note) {
    const order = noteOrder(all, note);
    const headings = [...note.html.matchAll(/<h[23][^>]*>(.*?)<\/h[23]>/g)].map((m) => m[1]);
    return (
      <>
        <PageHeader crumb={<><Link href="/notes/" className="underline">Notes</Link> / {name(note)} · {order.n} of {order.total}</>} title={note.title}>
          {order.prev && <Button size="lg" variant="outline" asChild><Link href={href(order.prev)} title={order.prev.title} aria-label="Previous chapter">‹ Prev</Link></Button>}
          {order.next && <Button size="lg" variant="outline" asChild><Link href={href(order.next)} title={order.next.title} aria-label="Next chapter">Next ›</Link></Button>}
          {note.questionCount > 0
            ? <Button size="lg" onClick={() => practise(note)}>Practise ({note.questionCount})</Button>
            : topicOf(note) && <Button size="lg" asChild><Link href={`/?topic=${note.topic}`}>Practise</Link></Button>}
        </PageHeader>
        <Page className={SPLIT}>
          <article className="max-w-[68ch] min-w-0">
            <p role="status" className="text-bad">{startError}</p><Html html={note.html} />
            {note.questionCount > 0 && topicOf(note) && <p className="mt-6"><Link href={`/?topic=${note.topic}`} className="text-primary underline">Practise the whole {name(note)} topic</Link></p>}
            <nav aria-label="Notes in this topic" className="mt-8 flex flex-wrap justify-between gap-3">
              {order!.prev ? <Button size="lg" variant="outline" className="h-auto max-w-full py-1.5 whitespace-normal phone:w-full" asChild><Link href={href(order!.prev)}>← Previous chapter: {order!.prev.title}</Link></Button> : <span />}
              {order!.next && <Button size="lg" variant="outline" className="h-auto max-w-full py-1.5 whitespace-normal phone:w-full" asChild><Link href={href(order!.next)}>Next chapter: {order!.next.title} →</Link></Button>}
            </nav>
          </article>
          {headings.length > 0 && (
            <Panel className="max-[800px]:hidden">
              <b>On this page</b>
              {headings.map((h) => <Hint key={h}><span dangerouslySetInnerHTML={{ __html: h }} /></Hint>)}
            </Panel>
          )}
        </Page>
      </>
    );
  }

  const groups = [...GROUPS, [undefined, 'General'] as const]
    .map(([g, label]) => ({ label, notes: list.filter((n) => topicOf(n)?.group === g) }))
    .filter((g) => g.notes.length);

  const chips = [...topics.filter((t) => all.some((n) => n.topic === t.slug)), ...(all.some((n) => !n.topic) ? [{ slug: 'general', name: 'General' }] : [])];
  const filterHref = (topic: string | null) => {
    const p = new URLSearchParams({ ...(topic && { topic, list: '1' }), ...(q && { q }) }).toString();
    return p ? `/notes/?${p}` : '/notes/';
  };
  // history, not router: typing must not add history entries, and Back from a note keeps the search
  const search = (value: string) => {
    const p = new URLSearchParams(params);
    p.set('list', '1');
    if (value) p.set('q', value);
    else p.delete('q');
    window.history.replaceState(null, '', `/notes/?${p}`);
  };

  return (
    <>
      <PageHeader crumb="Notes" title={id ? 'Note not found' : slug ? (chips.find((t) => t.slug === slug)?.name ?? 'Notes') : 'All notes'}>
        {id && <Button size="lg" variant="outline" asChild><Link href="/notes/">All notes</Link></Button>}
        <input
          type="search"
          aria-label="Search notes"
          placeholder="Search notes"
          value={q}
          onChange={(e) => search(e.target.value)}
          className="h-9 w-56 rounded-lg border bg-card px-3 text-[14px] phone:w-full"
        />
        <LayoutChoice />
      </PageHeader>
      <Page>
        {data && !error && (
          <nav aria-label="Topic" className="mb-5 flex flex-wrap gap-2 phone:flex-nowrap phone:overflow-x-auto phone:pb-1 phone:*:shrink-0">
            <Chip href={filterHref(null)} current={!slug}>All</Chip>
            {chips.map((t) => <Chip key={t.slug} href={filterHref(t.slug)} current={t.slug === slug}>{t.name}</Chip>)}
          </nav>
        )}
        {!data || error ? (
          <Loading error={error} retry={retry} />
        ) : !list.length ? (
          <p>{q ? 'No notes match your search' : 'No notes for this topic yet'}</p>
        ) : rows ? (
          <Panel className="p-0">
            <Table className="rows">
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Title</TableHead>
                  <TableHead className="px-4">Topic</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups.flatMap((g) => g.notes).map((n) => (
                  <TableRow key={n.id} className="cursor-pointer" onClick={() => router.push(href(n))}>
                    <TableCell className="px-4 py-2.5 whitespace-normal">
                      <Link href={href(n)} className="font-semibold" onClick={(e) => e.stopPropagation()}>{noteOrder(all, n).n}. {n.title}</Link>
                    </TableCell>
                    <TableCell className="px-4"><Badge variant="secondary">{name(n)}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        ) : (
          groups.map((g) => (
            <section key={g.label}>
              <Heading small={g.notes.length}>{g.label}</Heading>
              <div className={cn(GRID, 'mb-7')}>
                {g.notes.map((n) => (
                  <Link key={n.id} href={href(n)} className="rounded-xl">
                    <Panel className="h-full hover:border-primary">
                      <Badge variant="secondary">{name(n)}</Badge>
                      <b className="text-base font-semibold">{noteOrder(all, n).n}. {n.title}</b>
                    </Panel>
                  </Link>
                ))}
              </div>
            </section>
          ))
        )}
      </Page>
    </>
  );
}
