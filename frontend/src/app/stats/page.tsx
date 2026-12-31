'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getStats, getTopics } from '@/api/client';
import { Accuracy, GRID, Hint, LayoutChoice, Loading, Meter, Page, PageHeader, Panel } from '@/components/common';
import { useFetch, useRows } from '@/components/hooks';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { groupName, percent, weakestFirst } from '@/lib/view';

const load = (signal: AbortSignal) => Promise.all([getStats(signal), getTopics(signal)]);
const BIG = 'font-mono text-[44px] leading-tight font-semibold';

export default function Stats() {
  const router = useRouter();
  const { data, error, retry } = useFetch(load);
  const [rows] = useRows();

  const [stats = [], topics = []] = data ?? [];
  const list = weakestFirst(stats).flatMap((s) => {
    const t = topics.find((x) => x.slug === s.topic);
    return t ? [{ ...s, name: t.name, group: groupName(t.group), accuracy: percent(s.correct, s.total) }] : [];
  });
  const total = list.reduce((a, s) => a + s.total, 0);
  const correct = list.reduce((a, s) => a + s.correct, 0);
  const href = (slug: string) => `/?topic=${slug}`;

  return (
    <>
      <PageHeader crumb="Stats" title="Accuracy by topic"><LayoutChoice /></PageHeader>
      <Page>
        {!data || error ? (
          <Loading error={error} retry={retry} />
        ) : !list.length ? (
          <p>Nothing answered yet. <Link href="/" className="text-primary underline">Go to Practise</Link></p>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
              <Panel><Hint>Answered</Hint><div className={BIG}>{total}</div></Panel>
              <Panel><Hint>Correct</Hint><div className={BIG}>{percent(correct, total)}%</div></Panel>
              <Panel>
                <Hint>Weakest topic</Hint>
                <b>{list[0].name}</b>
                <Button size="lg" asChild><Link href={href(list[0].topic)}>Practise it</Link></Button>
              </Panel>
            </div>
            {rows ? (
              <Panel className="p-0">
                <Table className="rows">
                  <TableHeader>
                    <TableRow>
                      {['Topic', 'Group', 'Correct', 'Accuracy'].map((h) => <TableHead key={h} className="px-4">{h}</TableHead>)}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {list.map((s) => (
                      <TableRow key={s.topic} className="cursor-pointer" onClick={() => router.push(href(s.topic))}>
                        <TableCell className="px-4 py-2.5">
                          <Link href={href(s.topic)} className="font-semibold" onClick={(e) => e.stopPropagation()}>{s.name}</Link>
                        </TableCell>
                        <TableCell className="px-4">{s.group}</TableCell>
                        <TableCell className="px-4 font-mono">{s.correct} / {s.total}</TableCell>
                        <TableCell className="px-4">
                          <Meter value={s.accuracy} className="mr-2.5 inline-block w-[120px] align-middle phone:w-16" />
                          <Accuracy value={s.accuracy} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Panel>
            ) : (
              <div className={GRID}>
                {list.map((s) => (
                  <Link key={s.topic} href={href(s.topic)} className="rounded-xl">
                    <Panel className="h-full hover:border-primary">
                      <b className="text-base font-semibold">{s.name}</b>
                      <Meter value={s.accuracy} />
                      <div className="flex justify-between text-[13px] text-muted-foreground">
                        <span className="font-mono">{s.correct} / {s.total}</span>
                        <Accuracy value={s.accuracy} />
                      </div>
                    </Panel>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </Page>
    </>
  );
}
