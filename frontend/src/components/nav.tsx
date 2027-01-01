'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { getMocks, getNotes, getTopics } from '@/api/client';
import { GROUPS } from '@/lib/view';
import { useHydrated, useStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { useFetch, useMedia } from './hooks';

const ICONS = {
  practise: 'M4 5h16M4 12h16M4 19h10',
  notes: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7',
  mocks: 'M12 7v6l4 2M12 3a9 9 0 1 0 .1 0',
  stats: 'M5 20V10M12 20V4M19 20v-7',
};

// counts are decoration: a failed fetch just leaves them blank, the page shows the error
const counts = (signal: AbortSignal) => Promise.all([getTopics(signal), getNotes(undefined, signal), getMocks(signal)]);

export function Nav() {
  const path = usePathname();
  const group = useSearchParams().get('group');
  const [topics, notes, mocks] = useFetch(counts, path).data ?? [];
  const inPractise = path === '/' || path.startsWith('/practice');
  useHydrated();
  const saved = useStore((s) => !!s.collapsed);
  // a narrow window closes the sidebar by itself; opening it there lasts until the window is widened, and is not saved
  const narrow = useMedia('(max-width: 900px)');
  const [opened, setOpened] = useState(false);
  if (!narrow && opened) setOpened(false);
  const collapsed = narrow ? !opened : saved;
  // desktop only: the phone bottom bar ignores the setting
  const hide = collapsed && 'min-[601px]:hidden';

  const item = (href: string, icon: keyof typeof ICONS, label: string, on: boolean, count?: number) => (
    <Link
      href={href}
      aria-current={on ? 'page' : undefined}
      title={collapsed ? label : undefined}
      className={cn(
        collapsed && 'min-[601px]:justify-center',
        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 phone:min-h-11 phone:flex-col phone:gap-0.5 phone:text-[11px]',
        on && 'bg-white/10 text-white shadow-[inset_3px_0_#3fc1ac] phone:shadow-none',
      )}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-[18px] fill-none stroke-current stroke-[1.8]">
        <path d={ICONS[icon]} />
      </svg>
      <span className={cn(collapsed && 'min-[601px]:sr-only')}>{label}</span>
      <small className={cn('ml-auto font-mono text-xs phone:hidden', hide)}>{count}</small>
    </Link>
  );

  return (
    <nav
      aria-label="Main"
      data-collapsed={collapsed || undefined}
      className={cn(
        'peer fixed inset-y-0 left-0 z-30 flex w-[232px] flex-col gap-0.5 overflow-y-auto bg-rail px-3.5 py-5 text-rail-ink phone:top-auto phone:right-0 phone:w-auto phone:flex-row phone:justify-around phone:p-1.5',
        collapsed && 'min-[601px]:w-16 min-[601px]:px-2',
      )}
    >
      <div className={cn('flex items-center gap-2.5 px-2.5 pb-4 font-semibold text-white phone:hidden', collapsed && 'flex-col px-0')}>
        <span className="bub border-[#3fc1ac] text-[#3fc1ac]">A</span>
        <span className={cn(collapsed && 'hidden')}>Aptitude prep</span>
        <button
          type="button"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => (narrow ? setOpened(!opened) : useStore.setState({ collapsed: !collapsed }))}
          className={cn('grid size-8 place-items-center rounded-lg text-rail-ink hover:bg-white/10 hover:text-white', !collapsed && 'ml-auto')}
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-[18px] fill-none stroke-current stroke-[1.8]">
            <path d={collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} />
          </svg>
        </button>
      </div>
      {item('/', 'practise', 'Practise', inPractise && !(path === '/' && group))}
      {GROUPS.map(([g, label]) => (
        <Link
          key={g}
          href={`/?group=${g}`}
          className={cn('flex rounded-lg py-2 pr-2.5 pl-[38px] text-sm phone:hidden', hide, path === '/' && group === g && 'bg-white/10 text-white')}
        >
          {label}
          <small className="ml-auto font-mono text-xs">{topics?.filter((t) => t.group === g).length}</small>
        </Link>
      ))}
      <hr className={cn('m-2.5 border-white/10 phone:hidden', hide)} />
      {item('/notes/', 'notes', 'Notes', path.startsWith('/notes'), notes?.length)}
      {item('/mocks/', 'mocks', 'Mock tests', path.startsWith('/mocks'), mocks?.length)}
      {item('/stats/', 'stats', 'Stats', path.startsWith('/stats'))}
      <div className={cn('mt-auto px-2.5 pt-3 text-xs phone:hidden', hide)}>1 to 5 answer · Space next · Esc close</div>
    </nav>
  );
}
