import type { PersonalityItem } from '@/api/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { profile } from '@/lib/personality';
import { Panel } from './common';

export function ProfileTable({ items, answers }: { items: Pick<PersonalityItem, 'trait' | 'key'>[]; answers: (number | null)[] }) {
  const p = profile(items, answers);
  return (
    <Panel className="max-w-xl">
      <p>{p.answered} / {items.length} answered. No right or wrong: this is a practice profile, not the real scoring.</p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Dimension</TableHead>
            <TableHead>Score (1-5)</TableHead>
            <TableHead>Consistency</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {p.rows.map((r) => (
            <TableRow key={r.name}>
              <TableCell className="whitespace-normal">{r.name}</TableCell>
              <TableCell className="font-mono">{r.score?.toFixed(1) ?? '-'}</TableCell>
              <TableCell className="whitespace-normal">{r.score == null ? '-' : r.mixed ? '⚠ answers contradict' : 'ok'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {p.mostlyExtreme && <p>⚠ Most answers are at the extremes.</p>}
    </Panel>
  );
}
