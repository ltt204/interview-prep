'use client';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { LETTERS } from '@/lib/quiz';
import { cn } from '@/lib/utils';
import { useRows } from './hooks';

export function PageHeader({ crumb, title, children }: { crumb: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b bg-background px-8 py-4 phone:px-4 phone:py-3">
      <div>
        <div className="text-[13px] text-muted-foreground">{crumb}</div>
        <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </header>
  );
}

export const Chip = ({ href, current, children }: { href: string; current: boolean; children: ReactNode }) => (
  <Link
    href={href}
    scroll={false}
    aria-current={current ? 'page' : undefined}
    className={cn('chip flex items-center rounded-full border bg-card px-3.5 py-1 text-[13px]', current && 'border-foreground bg-foreground text-background')}
  >
    {children}
  </Link>
);

export function Page({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('page max-w-[1120px] px-8 pt-6 pb-12 phone:p-4', className)}>{children}</div>;
}

/** Question (or article) on the left, side card on the right. */
export const SPLIT = 'grid grid-cols-[minmax(0,1fr)_260px] items-start gap-5 max-[800px]:grid-cols-1';
export const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3.5 phone:grid-cols-1';

export function Panel({ className, ...props }: React.ComponentProps<typeof Card>) {
  return <Card className={cn('gap-3 p-4 text-[15px] ring-0 border', className)} {...props} />;
}

export const Hint = ({ children }: { children: ReactNode }) => <span className="text-[13px] text-muted-foreground">{children}</span>;

export const Heading = ({ children, small }: { children: ReactNode; small?: ReactNode }) => (
  <h2 className="mt-7 mb-2.5 text-base font-semibold first:mt-0">
    {children}
    <small className="ml-2 font-mono text-xs text-muted-foreground">{small}</small>
  </h2>
);

export const Html = ({ html, className }: { html: string; className?: string }) => (
  // the app's own seed data and generator, never user input
  <div className={cn('html', className)} dangerouslySetInnerHTML={{ __html: html }} />
);

export function Choice({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: { value: string; label: string; disabled?: boolean }[];
  onChange: (value: string) => void;
}) {
  return (
    <ToggleGroup type="single" aria-label={label} value={value} onValueChange={(v) => v && onChange(v)} spacing={1} className="rounded-lg border bg-card p-[3px]">
      {options.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value} disabled={o.disabled} size="sm" className="px-3 text-[13px] text-muted-foreground data-[state=on]:text-foreground">
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function LayoutChoice() {
  const [rows, setRows] = useRows();
  return (
    <div className="phone:hidden">
      <Choice
        label="Layout"
        value={rows ? 'rows' : 'grid'}
        options={[{ value: 'grid', label: 'Grid' }, { value: 'rows', label: 'Rows' }]}
        onChange={(v) => setRows(v === 'rows')}
      />
    </div>
  );
}

export function Meter({ value, className }: { value: number | null; className?: string }) {
  return (
    <span className={cn('block h-1.5 overflow-hidden rounded-md bg-border', className)}>
      <span
        className={cn('block h-full', (value ?? 0) < 60 ? 'bg-bad' : value! < 75 ? 'bg-warn' : 'bg-good')}
        style={{ width: `${value ?? 0}%` }}
      />
    </span>
  );
}

export const Accuracy = ({ value }: { value: number | null }) =>
  value == null ? <Hint>Not tried</Hint> : <span className="font-mono text-[13px] font-medium">{value}%</span>;

export function Loading({ error, retry }: { error?: string; retry: () => void }) {
  if (error) return <Banner action={<Button variant="outline" onClick={retry}>Retry</Button>}>{error}</Banner>;
  return (
    <div className={GRID} aria-busy aria-label="Loading">
      {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
    </div>
  );
}

export function Banner({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-bad bg-card px-4 py-3">
      {children}
      {action}
    </div>
  );
}

/** An answer-sheet option. state: sel = chosen in a mock, ok / no = marked. */
export function Option({ i, html, state, disabled, onClick }: { i: number; html: string; state?: 'sel' | 'ok' | 'no' | ''; disabled?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className={cn('opt', state)} disabled={disabled} onClick={onClick} aria-pressed={state === 'sel' || undefined}>
      <span className="bub">{LETTERS[i]}</span>
      <span className="min-w-0" dangerouslySetInnerHTML={{ __html: html }} />
      {(state === 'ok' || state === 'no') && <span className="sr-only">{state === 'ok' ? 'Correct answer' : 'Wrong'}</span>}
    </button>
  );
}

export function Prompt({ context, text }: { context?: string; text: string }) {
  return (
    <>
      {context && <Html html={context} className="mb-3" />}
      <Html html={text} className="mb-3 text-lg phone:text-[17px]" />
    </>
  );
}
