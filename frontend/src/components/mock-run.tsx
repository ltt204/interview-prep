'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getMock, postAnswers } from '@/api/client';
import type { AnswerRow } from '@/api/types';
import { Button } from '@/components/ui/button';
import { fromAbstract, fromPersonality, fromQuestions, type Item } from '@/lib/items';
import { answerRow, LETTERS } from '@/lib/quiz';
import { mockInProgress, useHydrated, useStore, type MockSection, type SavedMock } from '@/lib/store';
import { formatTime, isLow, startSectionTimer } from '@/lib/timer';
import { cn } from '@/lib/utils';
import { percent } from '@/lib/view';
import { Banner, Heading, Hint, Html, Loading, Meter, Option, Page, PageHeader, Panel, Prompt, SPLIT } from './common';
import { useFetch, useKeys } from './hooks';
import { ProfileTable } from './profile-table';

/** Fetches the mock and fixes its option order and puzzles once, for the whole run. */
async function loadMock(id: string, signal: AbortSignal) {
  const mock = await getMock(id, signal);
  const sections: MockSection[] = mock.sections.map((s) => ({
    title: s.title,
    minutes: s.minutes,
    personality: s.kind === 'personality',
    items: s.kind === 'abstract' ? fromAbstract(s.n) : s.kind === 'personality' ? fromPersonality(s.questions) : fromQuestions(s.questions),
  }));
  useStore.setState({
    mock: { id, name: mock.name, sections, si: 0, qi: 0, running: false, deadline: 0, answers: sections.map((s) => s.items.map(() => null)), logged: false },
  });
}

export function MockRun({ id }: { id: string }) {
  const ready = useHydrated();
  const mock = useStore((s) => (s.mock?.id === id ? s.mock : undefined));
  if (!ready) return null;
  return mock ? <Run mock={mock} /> : <NewMock id={id} />;
}

function NewMock({ id }: { id: string }) {
  const { error, retry } = useFetch((signal) => loadMock(id, signal), id);
  return (
    <Page>
      <Loading error={error} retry={retry} />
      <Button variant="outline" size="lg" className="mt-4" asChild><Link href="/mocks/">All tests</Link></Button>
    </Page>
  );
}

function Run({ mock }: { mock: SavedMock }) {
  const { id, name, sections, si, qi, running, deadline, answers, logged } = mock;
  const router = useRouter();
  const patch = (p: Partial<SavedMock>) => useStore.setState((s) => (s.mock?.id === id ? { mock: { ...s.mock, ...p } } : s));
  const [left, setLeft] = useState(() => Math.max(0, deadline - Date.now()));
  const [sure, setSure] = useState(false);
  const [unsaved, setUnsaved] = useState<AnswerRow[] | null>(null);

  const done = si >= sections.length;
  const s = sections[si];

  const save = (rows: AnswerRow[]) => {
    setUnsaved(null);
    if (!rows.length) return patch({ logged: true });
    postAnswers(rows).then(() => patch({ logged: true }), () => setUnsaved(rows));
  };

  // log the whole mock once, when the last section ends
  useEffect(() => {
    if (!done || logged) return;
    save(sections.flatMap((sec, a) => (sec.personality ? [] : sec.items.map((q, b) => answerRow('mock:' + id, q, answers[a][b])))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const finish = () => {
    setSure(false);
    patch({ running: false, qi: 0, si: si + 1 });
  };
  const start = () => {
    const end = Date.now() + s.minutes * 60000;
    setLeft(s.minutes * 60000);
    patch({ running: true, deadline: end });
  };

  useEffect(() => {
    // after a reload an expired section finishes at once
    if (running) return startSectionTimer(deadline, setLeft, finish);
    // one timer per section run; finish reads nothing that changes within a section
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, si]);

  // the sidebar is hidden while a section is on screen
  useEffect(() => {
    document.body.classList.toggle('run', !done);
    scrollTo(0, 0);
    return () => document.body.classList.remove('run');
  }, [done, si, running]);

  const quit = () => {
    if (mockInProgress(mock) && !confirm('Quit this test? Nothing will be saved.')) return;
    // no longer in progress, so the list discards it
    patch({ running: false, si: 0 });
    router.push('/mocks/');
  };

  const q = running ? s.items[qi] : undefined;
  const choose = (k: number) => {
    if (!q || k >= q.options.length) return;
    patch({ answers: answers.map((row, i) => (i === si ? Object.assign([...row], { [qi]: k }) : row)) });
    setSure(false);
  };
  const go = (k: number) => {
    patch({ qi: Math.min(Math.max(k, 0), s.items.length - 1) });
    setSure(false);
  };
  const pressFinish = () => (sure ? finish() : setSure(true));

  useKeys((key) => {
    if (done) return;
    if (!running) {
      if (key !== 'Enter') return;
      start();
    } else if (/^[1-5]$/.test(key)) choose(Number(key) - 1);
    else if (key === ' ' || key === 'ArrowRight') go(qi + 1);
    else if (key === 'ArrowLeft') go(qi - 1);
    else if (key === 'Enter') pressFinish();
    else return;
    return true;
  });

  if (done) return <Results name={name} sections={sections} answers={answers} unsaved={unsaved} retry={save} />;

  if (!running)
    return (
      <>
        <PageHeader crumb={name} title={`Section ${si + 1} of ${sections.length}`}>
          <Button size="lg" variant="outline" onClick={quit}>{si ? 'Quit' : 'Back'}</Button>
        </PageHeader>
        <Page>
          <Panel className="max-w-[460px]">
            <b>{s.title}</b>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-[44px] leading-tight font-semibold">{formatTime(s.minutes * 60000)}</span>
              <Hint>{s.items.length} questions</Hint>
            </div>
            {s.personality && <Hint>There are no right answers. Be honest and consistent.</Hint>}
            <Hint>The timer starts when you press Start. A finished section cannot be reopened.</Hint>
            <NotesLink items={s.items} />
            <Button size="lg" onClick={start}>Start section (Enter)</Button>
          </Panel>
        </Page>
      </>
    );

  const mine = answers[si];
  const unanswered = mine.filter((a) => a == null).length;
  const last = si === sections.length - 1;
  const finishButton = (className: string) => (
    <Button size="lg" className={className} onClick={pressFinish}>
      {sure ? `Press again: ${unanswered} unanswered` : last ? 'Finish test' : 'Finish section'}
    </Button>
  );

  return (
    <>
      <PageHeader crumb={`${name} · Section ${si + 1} of ${sections.length}`} title={s.title}>
        <span role="timer" className={cn('font-mono text-2xl font-semibold', isLow(left) && 'text-bad')}>{formatTime(left)}</span>
        <Button size="lg" variant="outline" onClick={quit}>Quit</Button>
      </PageHeader>
      <Page className={cn(SPLIT, 'phone:pb-4')}>
        <div className="min-w-0">
          <Hint>Question {qi + 1} of {s.items.length}</Hint>
          <Prompt context={q!.context} text={q!.text} />
          {q!.options.map((o, k) => <Option key={k} i={k} html={o} state={mine[qi] === k ? 'sel' : ''} onClick={() => choose(k)} />)}
          <div className="mt-3 flex gap-2 phone:fixed phone:inset-x-0 phone:bottom-0 phone:z-20 phone:border-t phone:bg-background phone:p-2">
            <Button size="lg" variant="outline" className="phone:flex-1" disabled={!qi} onClick={() => go(qi - 1)}>Previous</Button>
            <Button size="lg" variant="outline" className="phone:flex-1" disabled={qi === s.items.length - 1} onClick={() => go(qi + 1)}>Next</Button>
            {finishButton('hidden phone:inline-flex phone:flex-[2] phone:whitespace-normal')}
          </div>
        </div>
        <Panel className="phone:mb-16">
          <Heading>Answer sheet</Heading>
          <div className="map phone:grid-cols-[repeat(auto-fill,minmax(44px,1fr))]">
            {s.items.map((_, k) => (
              <button key={k} type="button" aria-current={k === qi || undefined} aria-label={`Question ${k + 1}${mine[k] == null ? '' : ', answered'}`} className={cn(mine[k] != null && 'done', k === qi && 'cur')} onClick={() => go(k)}>
                {k + 1}
              </button>
            ))}
          </div>
          <Hint>{unanswered} unanswered</Hint>
          {finishButton('phone:hidden')}
        </Panel>
      </Page>
    </>
  );
}

function Results({ name, sections, answers, unsaved, retry }: {
  name: string;
  sections: MockSection[];
  answers: (number | null)[][];
  unsaved: AnswerRow[] | null;
  retry: (rows: AnswerRow[]) => void;
}) {
  const score = (i: number) => sections[i].items.filter((q, k) => answers[i][k] === q.answer).length;
  return (
    <>
      <PageHeader crumb={name} title="Results">
        <Button size="lg" variant="outline" asChild><Link href="/mocks/">All tests</Link></Button>
      </PageHeader>
      <Page>
        {unsaved && (
          <Banner action={<Button variant="outline" onClick={() => retry(unsaved)}>Retry</Button>}>
            Answers not saved. Leaving this page loses the review.
          </Banner>
        )}
        <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
          {sections.map((s, i) => !s.personality && (
            <Panel key={i}>
              <Hint>{s.title}</Hint>
              <div className="font-mono text-[44px] leading-tight font-semibold">{score(i)}<Hint> / {s.items.length}</Hint></div>
              <Meter value={percent(score(i), s.items.length)} />
            </Panel>
          ))}
        </div>
        {sections.map((s, i) => {
          if (s.personality)
            return (
              <section key={i}>
                <Heading>{s.title}</Heading>
                <ProfileTable items={s.items.map((x) => ({ trait: x.trait!, key: x.key! }))} answers={answers[i]} />
              </section>
            );
          return (
            <section key={i} className="mb-7">
              <Heading small={s.title}>Review mistakes</Heading>
              <NotesLink items={s.items} />
              <Panel>
                {score(i) === s.items.length && <p>All correct</p>}
                {s.items.map((q, k) => answers[i][k] !== q.answer && <Mistake key={k} n={k + 1} q={q} chosen={answers[i][k]} />)}
              </Panel>
            </section>
          );
        })}
      </Page>
    </>
  );
}

const NOTED = new Set(['dsa', 'java', 'database', 'operating-system', 'networking']);

// new tab, so the run or the review is not lost
function NotesLink({ items }: { items: Item[] }) {
  const topic = items[0]?.topic;
  if (!topic || !NOTED.has(topic)) return null;
  return (
    <p className="my-2">
      <Link href={`/notes/?topic=${topic}`} target="_blank" className="underline">Read notes for this subject</Link>
    </p>
  );
}

function Mistake({ n, q, chosen }: { n: number; q: Item; chosen: number | null }) {
  return (
    <details>
      <summary className="phone:py-2.5">
        Question {n}: {chosen == null ? 'not answered' : `you chose ${LETTERS[chosen]}`}, the answer is {LETTERS[q.answer]}
      </summary>
      <div className="mt-3">
        <Prompt context={q.context} text={q.text} />
        {q.options.map((o, k) => <Option key={k} i={k} html={o} disabled state={k === q.answer ? 'ok' : k === chosen ? 'no' : ''} />)}
        <Html html={q.explanation} className="text-[13px] text-muted-foreground" />
      </div>
    </details>
  );
}
