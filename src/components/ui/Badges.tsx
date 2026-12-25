import type { ComplaintCategory, ComplaintStatus } from '@/types/complaint';
import { CATEGORY_META, STATUS_META } from '@/utils/themeConfig';

export function StatusTag({ status }: { status: ComplaintStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
      style={{
        backgroundColor: meta.bg,
        color: meta.text,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.dot }}
      />
      {meta.label}
    </span>
  );
}

export function CategoryLabel({ category }: { category: ComplaintCategory }) {
  const meta = CATEGORY_META[category];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] whitespace-nowrap">
      <span
        className="h-2 w-2 rounded-xs shrink-0 opacity-85"
        style={{ backgroundColor: meta.dot }}
      />
      {meta.label}
    </span>
  );
}
