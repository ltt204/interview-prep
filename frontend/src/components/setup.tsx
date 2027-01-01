'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Difficulty, Topic } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { loadRound } from '@/lib/items';
import { startRound } from '@/lib/store';
import { countChoices, groupName } from '@/lib/view';
import { Accuracy, Choice, Heading, Meter } from './common';
import { usePhone } from './hooks';

export function Setup({ topic, accuracy, hasNotes, onClose }: { topic: Topic; accuracy: number | null; hasNotes: boolean; onClose: () => void }) {
  const router = useRouter();
  const phone = usePhone();
  const choices = countChoices(topic);
  const [n, setN] = useState(choices[0].n);
  const [difficulty, setDifficulty] = useState<'any' | Difficulty>('any');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const special = topic.generated || topic.slug === 'personality';

  async function start() {
    setBusy(true);
    setMessage('');
    const round = { topic: topic.slug, name: topic.name, n, difficulty: difficulty === 'any' || special ? undefined : difficulty };
    try {
      const items = await loadRound(round);
      if (!items.length) setMessage(`No ${round.difficulty ?? ''} questions in this topic`);
      else {
        startRound({ ...round, items });
        router.push('/practice/');
      }
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={phone ? 'bottom' : 'right'}
        showCloseButton={false}
        className="gap-2 overflow-y-auto p-6 text-[15px] data-[side=bottom]:max-h-[80vh] data-[side=bottom]:rounded-t-2xl data-[side=right]:w-[360px]"
      >
        <div className="flex items-center justify-between text-[13px] text-muted-foreground">
          <span>{groupName(topic.group)}</span>
          <SheetClose className="phone:px-2">Close (Esc)</SheetClose>
        </div>
        <SheetTitle className="text-[22px] font-semibold">{topic.name}</SheetTitle>
        <SheetDescription className="flex justify-between">
          <span>{topic.generated ? 'Generated' : `${topic.questionCount} question${topic.questionCount === 1 ? '' : 's'}`}</span>
          {topic.slug !== 'personality' && <Accuracy value={accuracy} />}
        </SheetDescription>
        {topic.slug !== 'personality' && <Meter value={accuracy} />}
        <Heading>Questions</Heading>
        <Choice label="Questions" value={String(n)} onChange={(v) => setN(Number(v))} options={choices.map((c) => ({ value: String(c.n), label: c.label, disabled: c.disabled }))} />
        {!special && (
          <>
            <Heading>Difficulty</Heading>
            <Choice
              label="Difficulty"
              value={difficulty}
              onChange={(v) => {
                setDifficulty(v as typeof difficulty);
                setMessage('');
              }}
              options={[{ value: 'any', label: 'Any' }, { value: 'normal', label: 'Normal' }, { value: 'hard', label: 'Hard' }]}
            />
          </>
        )}
        {hasNotes && (
          <p className="mt-3">
            <Button asChild variant="outline" size="lg">
              <Link href={`/notes/?topic=${topic.slug}`}>Read notes first</Link>
            </Button>
          </p>
        )}
        <p role="status" className="mt-auto text-bad">{message}</p>
        <Button size="lg" onClick={start} disabled={busy}>
          {busy ? 'Loading…' : `Start ${n} question${n === 1 ? '' : 's'}`}
        </Button>
      </SheetContent>
    </Sheet>
  );
}
