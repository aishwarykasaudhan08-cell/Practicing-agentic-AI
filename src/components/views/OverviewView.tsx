import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { ArrowRight, Plus, MessageSquareText } from 'lucide-react';
import type {
  ActiveRoute,
  ColorMode,
  Complaint,
  ComplaintFilters,
  UserRole,
} from '@/types/complaint';
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  HOSTEL_BLOCKS,
  formatRelativeTime,
  shortId,
} from '@/utils/themeConfig';
import { CategoryLabel, StatusTag } from '@/components/ui/Badges';

interface OverviewViewProps {
  complaints: Complaint[];
  role: UserRole;
  displayName: string;
  colorMode: ColorMode;
  onNavigate: (route: ActiveRoute) => void;
  onOpenNewModal: () => void;
  onSelectComplaint: (c: Complaint) => void;
  onFilterComplaints: (filters: ComplaintFilters) => void;
}

export function OverviewView({
  complaints,
  role,
  displayName,
  colorMode,
  onNavigate,
  onOpenNewModal,
  onSelectComplaint,
  onFilterComplaints,
}: OverviewViewProps) {
  const counts = useMemo(() => {
    const total = complaints.length;
    const open = complaints.filter((c) => c.status === 'open').length;
    const inProgress = complaints.filter((c) => c.status === 'in_progress').length;
    const resolved = complaints.filter((c) => c.status === 'resolved').length;
    const rate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return { total, open, inProgress, resolved, rate };
  }, [complaints]);

  const activeQueue = useMemo(
    () =>
      complaints
        .filter((c) => c.status !== 'resolved')
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 6),
    [complaints]
  );

  const categoryData = useMemo(
    () =>
      CATEGORY_OPTIONS.map((cat) => ({
        category: cat,
        label: CATEGORY_META[cat].label,
        count: complaints.filter((c) => c.category === cat).length,
        color:
          colorMode === 'dark'
            ? cat === 'cleaning'
              ? '#9fc4b2'
              : cat === 'electrical'
                ? '#c8a57a'
                : cat === 'plumbing'
                  ? '#7d9ec0'
                  : cat === 'internet'
                    ? '#9399ba'
                    : '#7b7c84'
            : CATEGORY_META[cat].chartColor,
      })),
    [complaints, colorMode]
  );

  const blockRows = useMemo(() => {
    const extras = Array.from(new Set(complaints.map((c) => c.hostel_block)));
    const allBlocks = Array.from(new Set([...HOSTEL_BLOCKS, ...extras])).sort();
    return allBlocks.map((block) => {
      const items = complaints.filter((c) => c.hostel_block === block);
      return {
        block,
        total: items.length,
        open: items.filter((c) => c.status === 'open').length,
        inProgress: items.filter((c) => c.status === 'in_progress').length,
        resolved: items.filter((c) => c.status === 'resolved').length,
      };
    });
  }, [complaints]);

  const kpis: {
    label: string;
    value: string | number;
    note: string;
    onClick: () => void;
  }[] = [
    {
      label: 'Total',
      value: counts.total,
      note: role === 'warden' ? 'Across all blocks' : 'Submitted by you',
      onClick: () => onFilterComplaints({}),
    },
    {
      label: 'Open',
      value: counts.open,
      note: 'Awaiting review',
      onClick: () => onFilterComplaints({ status: 'open' }),
    },
    {
      label: 'In progress',
      value: counts.inProgress,
      note: 'Being handled',
      onClick: () => onFilterComplaints({ status: 'in_progress' }),
    },
    {
      label: 'Resolved',
      value: `${counts.rate}%`,
      note: `${counts.resolved} of ${counts.total} closed`,
      onClick: () => onFilterComplaints({ status: 'resolved' }),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)] leading-tight">
            {role === 'warden'
              ? 'Hostel queue'
              : displayName
                ? `Welcome, ${displayName}`
                : 'Your complaints'}
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            {role === 'warden'
              ? 'Review incoming room issues, leave notes, and mark completed repairs.'
              : 'Check the progress of your room issues and read replies from the warden.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onNavigate('complaints')}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium cursor-pointer"
          >
            View all
            <ArrowRight size={14} />
          </button>
          {role === 'student' && (
            <button
              onClick={onOpenNewModal}
              className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium cursor-pointer"
            >
              <Plus size={15} />
              Report issue
            </button>
          )}
        </div>
      </div>

      {/* Clickable Summary Tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((item) => (
          <button
            key={item.label}
            onClick={item.onClick}
            className="surface-card rounded-xl p-4 sm:p-5 text-left hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <p className="text-[12px] font-medium text-[var(--ink-secondary)]">
              {item.label}
            </p>
            <p className="mt-2 text-[28px] font-semibold tracking-tight tabular-nums text-[var(--ink-primary)] leading-none">
              {item.value}
            </p>
            <p className="mt-2 text-[11.5px] text-[var(--ink-muted)]">{item.note}</p>
          </button>
        ))}
      </div>

      {/* Two-Column Body */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Active Queue */}
        <section className="surface-card rounded-xl lg:col-span-7 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-hairline)]">
            <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
              Needs attention
            </h2>
            <button
              onClick={() => onNavigate('complaints')}
              className="text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              See all
            </button>
          </div>

          {activeQueue.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                All caught up
              </p>
              <p className="text-[12.5px] text-[var(--ink-muted)] mt-1">
                No open or in-progress complaints right now.
              </p>
              {role === 'student' && (
                <button
                  onClick={onOpenNewModal}
                  className="btn-primary mt-4 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-medium cursor-pointer"
                >
                  <Plus size={14} />
                  Report an issue
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {activeQueue.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onSelectComplaint(c)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                      <span className="font-mono">Block {c.hostel_block}-{c.room_number}</span>
                      <span>·</span>
                      <span>{formatRelativeTime(c.created_at)}</span>
                      <span className="hidden sm:inline font-mono opacity-75">
                        #{shortId(c.id)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13.5px] font-medium text-[var(--ink-primary)] truncate">
                      {c.title}
                    </p>
                    <div className="mt-1 flex items-center gap-3">
                      <CategoryLabel category={c.category} />
                      {c.warden_note && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                          <MessageSquareText size={11} />
                          Note added
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <StatusTag status={c.status} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right Column */}
        <div className="space-y-5 lg:col-span-5">
          <section className="surface-card rounded-xl p-5">
            <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
              By category
            </h2>
            <p className="text-[12px] text-[var(--ink-muted)] mb-3">
              Select a bar to filter the list
            </p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryData}
                  layout="vertical"
                  margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
                >
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis
                    dataKey="label"
                    type="category"
                    width={72}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--ink-secondary)', fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--bg-subtle)' }}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: '8px',
                      color: 'var(--ink-primary)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    radius={[0, 4, 4, 0]}
                    barSize={16}
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data?.category) {
                        onFilterComplaints({ category: data.category });
                      }
                    }}
                  >
                    {categoryData.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="surface-card rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-hairline)]">
              <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                By block
              </h2>
            </div>
            <div className="divide-y divide-[var(--border-hairline)]">
              {blockRows.map((b) => (
                <button
                  key={b.block}
                  onClick={() => onFilterComplaints({ hostel_block: b.block })}
                  className="w-full flex items-center justify-between px-5 py-2.5 text-[13px] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <span className="font-medium text-[var(--ink-primary)]">
                    Block {b.block}
                  </span>
                  <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
                    <span>{b.open} open</span>
                    <span>{b.inProgress} active</span>
                    <span className="text-[var(--ink-muted)]">{b.resolved} done</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
