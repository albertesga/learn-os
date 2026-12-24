import { Select } from '@/components/ui/field';
import { cn } from '@/lib/utils';
import { topicOptions } from './tree';
import { useTopics } from './useOrganization';

interface Props {
  domainId?: string | null;
  value: number | null;
  onChange: (id: number | null) => void;
  /** Option that selects no topic. */
  allLabel: string;
  className?: string;
}

/** Select with the topics that have cards, grouped by their parent. */
export function TopicPicker({ domainId, value, onChange, allLabel, className }: Props) {
  const topics = useTopics();
  const groups = topicOptions(topics.data ?? [], domainId);
  if (groups.length === 0) return null;
  const options = (g: (typeof groups)[number]) =>
    g.topics.map((t) => (
      <option key={t.id} value={t.id}>
        {t.name}
      </option>
    ));
  return (
    <Select aria-label="Tema" className={cn('w-80 max-w-full', className)} value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
      <option value="">{allLabel}</option>
      {groups.map((g, i) => (g.group === null ? options(g) : <optgroup key={`${g.group}:${i}`} label={g.group}>{options(g)}</optgroup>))}
    </Select>
  );
}
