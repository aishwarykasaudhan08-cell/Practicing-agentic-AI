import type { ComplaintCategory, ComplaintStatus } from '@/types/complaint';
import { CATEGORY_META, STATUS_META } from '@/utils/themeConfig';

const STATUS_VARS: Record<ComplaintStatus, { bg: string; fg: string; dot: string }> = {
  open: {
    bg: 'var(--status-open-bg)',
    fg: 'var(--status-open-fg)',
    dot: 'var(--status-open-dot)',
  },
  in_progress: {
    bg: 'var(--status-progress-bg)',
    fg: 'var(--status-progress-fg)',
    dot: 'var(--status-progress-dot)',
  },
  resolved: {
    bg: 'var(--status-resolved-bg)',
    fg: 'var(--status-resolved-fg)',
    dot: 'var(--status-resolved-dot)',
  },
};

export function StatusTag({ status }: { status: ComplaintStatus }) {
  const meta = STATUS_META[status];
  const vars = STATUS_VARS[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
      style={{
        backgroundColor: vars.bg,
        color: vars.fg,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: vars.dot }}
      />
      {meta.label}
    </span>
  );
}

export function CategoryLabel({ category }: { category: ComplaintCategory }) {
  const meta = CATEGORY_META[category];
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">
      <span
        className="h-2 w-2 rounded-[2px] shrink-0"
        style={{ backgroundColor: meta.dot }}
      />
      {meta.label}
    </span>
  );
}
