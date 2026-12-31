'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getNotes, getStats, getTopics } from '@/api/client';
import type { Topic } from '@/api/types';
import { Accuracy, Chip, GRID, Heading, LayoutChoice, Loading, Meter, Page, PageHeader, Panel } from '@/components/common';
import { useFetch, useRows } from '@/components/hooks';
import { Setup } from '@/components/setup';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { GROUPS, groupName, noteTopic, percent } from '@/lib/view';

const load = (signal: AbortSignal) => Promise.all([getTopics(signal), getStats(signal), getNotes(undefined, signal)]);

export default function Practise() {
  const router = useRouter();
  const params = useSearchParams();
  const group = params.get('group');
  const slug = params.get('topic');
  const { data, error, retry } = useFetch(load);
  const [rows] = useRows();

  const [topics = [], stats = [], notes = []] = data ?? [];
  const shown = group ? topics.filter((t) => t.group === group) : topics;
  const accuracy = (t: Topic) => {
    const s = stats.find((x) => x.topic === t.slug);
    return t.slug === 'personality' || !s ? null : percent(s.correct, s.total);
  };
  const hasNotes = (t: Topic) => notes.some((n) => n.topic === noteTopic(t.slug));
  const href = (t?: Topic) => {
    const q = new URLSearchParams({ ...(group && { group }), ...(t && { topic: t.slug }) }).toString();
    return q ? `/?${q}` : '/';
  };
  const size = (t: Topic) => (t.generated ? 'Generated' : t.questionCount);
  const open = topics.find((t) => t.slug === slug);

  return (
    <>
      <PageHeader crumb="Practise" title="Topics">
        <div className="flex flex-wrap gap-2">
          {[[null, 'All'] as const, ...GROUPS].map(([g, label]) => (
            <Chip key={label} href={g ? `/?group=${g}` : '/'} current={g === group}>{label}</Chip>
          ))}
        </div>
        <LayoutChoice />
      </PageHeader>
      <Page>
        {!data || error ? (
          <Loading error={error} retry={retry} />
        ) : !topics.length ? (
          <p>No topics. Has the importer run?</p>
        ) : rows ? (
          <Panel className="p-0">
            <Table className="rows">
              <TableHeader>
                <TableRow>
                  {['Topic', 'Group', 'Questions', 'Accuracy', 'Notes'].map((h) => <TableHead key={h} className="px-4">{h}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((t) => (
                  <TableRow key={t.slug} className="cursor-pointer" onClick={() => router.push(href(t), { scroll: false })}>
                    <TableCell className="px-4 py-2.5">
                      <Link href={href(t)} scroll={false} className="font-semibold" onClick={(e) => e.stopPropagation()}>{t.name}</Link>
                    </TableCell>
                    <TableCell className="px-4">{groupName(t.group)}</TableCell>
                    <TableCell className="px-4 font-mono">{size(t)}<span className="hidden phone:inline">{!t.generated && ' q'}</span></TableCell>
                    <TableCell className="px-4">
                      {accuracy(t) != null && <Meter value={accuracy(t)} className="mr-2.5 inline-block w-[120px] align-middle phone:w-16" />}
                      {t.slug !== 'personality' && <Accuracy value={accuracy(t)} />}
                    </TableCell>
                    <TableCell className="px-4">{hasNotes(t) && <Badge variant="secondary">Notes</Badge>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        ) : (
          GROUPS.filter(([g]) => shown.some((t) => t.group === g)).map(([g, label]) => {
            const list = shown.filter((t) => t.group === g);
            return (
              <section key={g}>
                <Heading small={`${list.length} topic${list.length === 1 ? '' : 's'}`}>{label}</Heading>
                <div className={cn(GRID, 'mb-7')}>
                  {list.map((t) => (
                    <Link key={t.slug} href={href(t)} scroll={false} className="rounded-xl">
                      <Panel className="h-full hover:border-primary">
                        <div className="flex items-start justify-between gap-2">
                          <b className="text-base font-semibold">{t.name}</b>
                          {hasNotes(t) && <Badge variant="secondary">Notes</Badge>}
                        </div>
                        <Meter value={accuracy(t)} />
                        <div className="flex justify-between gap-2 text-[13px] text-muted-foreground">
                          <span className="font-mono">{t.generated ? 'Generated' : `${t.questionCount} question${t.questionCount === 1 ? '' : 's'}`}</span>
                          {t.slug !== 'personality' && <Accuracy value={accuracy(t)} />}
                        </div>
                      </Panel>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })
        )}
      </Page>
      {open && <Setup key={open.slug} topic={open} accuracy={accuracy(open)} hasNotes={hasNotes(open)} onClose={() => router.replace(href(), { scroll: false })} />}
    </>
  );
}
