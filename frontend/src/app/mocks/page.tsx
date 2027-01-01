'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getMocks } from '@/api/client';
import type { MockInfo } from '@/api/types';
import { useEffect } from 'react';
import { mockInProgress, useHydrated, useStore } from '@/lib/store';
import { GRID, Hint, LayoutChoice, Loading, Page, PageHeader, Panel } from '@/components/common';
import { useFetch, useRows } from '@/components/hooks';
import { MockRun } from '@/components/mock-run';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const sum = (m: MockInfo, k: 'n' | 'minutes') => m.sections.reduce((a, s) => a + s[k], 0);
const titles = (m: MockInfo) => m.sections.map((s) => s.title).join(', ');
const href = (m: MockInfo) => `/mocks/?id=${encodeURIComponent(m.id)}`;

export default function Mocks() {
  const id = useSearchParams().get('id');
  return id ? <MockRun key={id} id={id} /> : <MockList />;
}

function MockList() {
  const router = useRouter();
  const { data, error, retry } = useFetch(getMocks);
  const [rows] = useRows();
  const ready = useHydrated();
  const saved = useStore((s) => s.mock);
  const resume = mockInProgress(saved) ? saved!.id : undefined;
  // a finished or never started test is done with once the list is shown
  useEffect(() => {
    if (ready && !mockInProgress(useStore.getState().mock)) useStore.setState({ mock: undefined });
  }, [ready]);
  const verb = (m: MockInfo) => (m.id === resume ? 'Resume' : 'Start');

  return (
    <>
      <PageHeader crumb="Mock tests" title="Choose a test"><LayoutChoice /></PageHeader>
      <Page>
        {!data || error ? (
          <Loading error={error} retry={retry} />
        ) : !data.length ? (
          <p>No mocks</p>
        ) : rows ? (
          <Panel className="p-0">
            <Table className="rows">
              <TableHeader>
                <TableRow>
                  {['Name', 'Sections', 'Questions', 'Minutes', ''].map((h) => <TableHead key={h} className="px-4">{h}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((m) => (
                  <TableRow key={m.id} className="cursor-pointer" onClick={() => router.push(href(m))}>
                    <TableCell className="px-4 py-2.5 font-semibold">{m.name}</TableCell>
                    <TableCell className="px-4 whitespace-normal">{titles(m)}</TableCell>
                    <TableCell className="px-4 font-mono">{sum(m, 'n')}<span className="hidden phone:inline"> q</span></TableCell>
                    <TableCell className="px-4 font-mono">{sum(m, 'minutes')}<span className="hidden phone:inline"> min</span></TableCell>
                    <TableCell className="px-4">
                      <Button variant="outline" size="lg" asChild>
                        <Link href={href(m)} onClick={(e) => e.stopPropagation()}>{verb(m)}</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        ) : (
          <div className={GRID}>
            {data.map((m) => (
              <Panel key={m.id}>
                <b className="text-base font-semibold">{m.name}</b>
                <Hint>{titles(m)}</Hint>
                <div className="flex items-baseline gap-3">
                  <span><span className="font-mono text-[28px] font-semibold">{sum(m, 'minutes')}</span> min</span>
                  <Hint>{sum(m, 'n')} questions</Hint>
                </div>
                <Button size="lg" className="mt-auto" asChild><Link href={href(m)}>{verb(m)}</Link></Button>
              </Panel>
            ))}
          </div>
        )}
      </Page>
    </>
  );
}
