'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { postAnswers } from '@/api/client';
import { Banner, Heading, Hint, Html, Meter, Option, Page, PageHeader, Panel, Prompt, SPLIT } from '@/components/common';
import { useKeys } from '@/components/hooks';
import { ProfileTable } from '@/components/profile-table';
import { Button } from '@/components/ui/button';
import { current, loadRound, savedRound, setCurrent, type Item } from '@/lib/items';
import { answerRow, LETTERS } from '@/lib/quiz';
import { cn } from '@/lib/utils';
import { percent } from '@/lib/view';

export default function Practice() {
  const router = useRouter();
  const [round, setRound] = useState(current);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [unsaved, setUnsaved] = useState(false);
  const [againError, setAgainError] = useState('');
  const shownAt = useRef(0);

  useEffect(() => {
    if (round) return;
    // read after mount, so the first render matches the prerendered HTML
    const saved = savedRound();
    if (saved) setRound(saved);
    else router.replace('/');
  }, [round, router]);
  useEffect(() => {
    shownAt.current = Date.now();
    scrollTo(0, 0);
  }, [i, round]);

  const items: Item[] = round?.items ?? [];
  const q = items[i];
  const chosen = answers[i] ?? null;
  const personality = round?.topic === 'personality';

  function choose(k: number) {
    if (!q || chosen != null || k >= q.options.length) return;
    setAnswers((a) => Object.assign([...a], { [i]: k }));
    if (!personality) postAnswers([answerRow('train', q, k, Math.round((Date.now() - shownAt.current) / 1000))]).catch(() => setUnsaved(true));
  }
  const next = () => chosen != null && setI(i + 1);

  async function again() {
    setAgainError('');
    try {
      const fresh = { ...round!, items: await loadRound(round!) };
      setCurrent(fresh);
      setRound(fresh);
      setI(0);
      setAnswers([]);
      setUnsaved(false);
    } catch (e) {
      setAgainError((e as Error).message);
    }
  }

  useKeys((key) => {
    if (!q) return;
    if (/^[1-5]$/.test(key)) choose(Number(key) - 1);
    else if (key === ' ' || key === 'ArrowRight' || key === 'Enter') next();
    else return;
    return true;
  });

  if (!round) return null;
  const crumb = `Practise / ${round.name}`;
  const banner = unsaved && <Banner>Answer not saved. The round continues.</Banner>;
  const correct = items.filter((x, k) => answers[k] === x.answer).length;

  if (!q)
    return (
      <>
        <PageHeader crumb={crumb} title="Round complete" />
        <Page>
          {banner}
          {againError && <Banner>{againError}</Banner>}
          {personality ? (
            <ProfileTable items={items.map((x) => ({ trait: x.trait!, key: x.key! }))} answers={answers} />
          ) : (
            <Panel className="max-w-[420px]">
              <div className="font-mono text-[44px] leading-tight font-semibold">{correct} / {items.length}</div>
              <Meter value={percent(correct, items.length)} />
            </Panel>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button size="lg" onClick={again}>Practise again</Button>
            <Button size="lg" variant="outline" asChild><Link href="/">All topics</Link></Button>
          </div>
        </Page>
      </>
    );

  const answered = answers.filter((a) => a != null).length;
  const right = items.filter((x, k) => answers[k] != null && answers[k] === x.answer).length;
  return (
    <>
      <PageHeader crumb={crumb} title={`Question ${i + 1} of ${items.length}`}>
        <Button size="lg" variant="outline" asChild><Link href="/">Quit</Link></Button>
      </PageHeader>
      <Page className={SPLIT}>
        <div className="min-w-0">
          {banner}
          <Prompt context={q.context} text={q.text} />
          {q.options.map((o, k) => (
            <Option
              key={k}
              i={k}
              html={o}
              disabled={chosen != null}
              state={chosen == null ? '' : personality ? (k === chosen ? 'sel' : '') : k === q.answer ? 'ok' : k === chosen ? 'no' : ''}
              onClick={() => choose(k)}
            />
          ))}
          <div aria-live="polite">
            {chosen != null && !personality && (
              <Panel className={cn('mt-3 gap-1 border-l-[3px]', chosen === q.answer ? 'border-l-good' : 'border-l-bad')}>
                <b>{chosen === q.answer ? 'Correct.' : `Not quite. The answer is ${LETTERS[q.answer]}.`}</b>
                <Html html={q.explanation} />
              </Panel>
            )}
          </div>
          {chosen != null && (
            <Button size="lg" className="mt-4" onClick={next}>{i + 1 < items.length ? 'Next question (Space)' : 'Finish (Space)'}</Button>
          )}
        </div>
        <Panel>
          <Heading>This round</Heading>
          <div className="map">
            {items.map((x, k) => (
              <span key={k} className={cn(answers[k] != null && (personality || answers[k] === x.answer ? 'done' : 'x'), k === i && 'cur')}>{k + 1}</span>
            ))}
          </div>
          <Hint>{personality ? `${answered} answered` : `${right} correct, ${answered - right} wrong`}</Hint>
          <Hint>Keys 1 to 5 choose</Hint>
        </Panel>
      </Page>
    </>
  );
}
