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
import { ArrowRight, Plus } from 'lucide-react';
import BlurText from '@/components/BlurText';
import FadeContent from '@/components/FadeContent';
import SpotlightCard from '@/components/SpotlightCard';
import CountUp from '@/components/CountUp';
import type {
  ActiveRoute,
  ColorMode,
  Complaint,
  ComplaintCategory,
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
  userId: string;
  colorMode: ColorMode;
  onNavigate: (route: ActiveRoute) => void;
  onOpenNewModal: () => void;
  onSelectComplaint: (c: Complaint) => void;
  onFilterCategory: (category: ComplaintCategory) => void;
}

export function OverviewView({
  complaints,
  role,
  userId,
  colorMode,
  onNavigate,
  onOpenNewModal,
  onSelectComplaint,
  onFilterCategory,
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

  const spotlightSurfaceStyle =
    colorMode === 'dark'
      ? {
          '--spotlight-card-surface': '#18191d',
          '--spotlight-card-border': '#282a31',
          '--spotlight-card-shadow': '0 1px 2px rgba(0,0,0,0.28)',
        }
      : {
          '--spotlight-card-surface': '#ffffff',
          '--spotlight-card-border': '#e4e2db',
          '--spotlight-card-shadow': '0 1px 2px rgba(24,24,27,0.04)',
        };

  return (
    <div className="space-y-6">
      {/* Clean Page Header with React Bits BlurText */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-1">
        <div>
          <BlurText
            text={role === 'warden' ? 'Maintenance overview' : `Welcome back, ${userId}`}
            trigger="load"
            animateBy="words"
            delay={45}
            stepDuration={0.28}
            blur={5}
            distance={14}
            className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
          />
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            {role === 'warden'
              ? 'Review incoming hostel complaints, assign updates, and close resolved rooms.'
              : 'Track your submitted room issues and check status notes from the warden desk.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('complaints')}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium cursor-pointer"
          >
            View all
            <ArrowRight size={14} />
          </button>
          <button
            onClick={onOpenNewModal}
            className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium cursor-pointer"
          >
            <Plus size={15} />
            Log complaint
          </button>
        </div>
      </div>

      {/* KPI Row — React Bits SpotlightCard + CountUp */}
      <FadeContent trigger="mount" duration={0.45} stagger={0.05} className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          { label: 'Total complaints', value: counts.total, note: role === 'warden' ? 'Across all blocks' : 'Submitted by you' },
          { label: 'Open', value: counts.open, note: 'Waiting review' },
          { label: 'In progress', value: counts.inProgress, note: 'Active maintenance' },
          { label: 'Resolution rate', value: counts.rate, suffix: '%', note: `${counts.resolved} resolved` },
        ].map((item) => (
          <SpotlightCard
            key={item.label}
            theme={colorMode}
            spotlightSize={190}
            intensity={colorMode === 'dark' ? 0.14 : 0.08}
            borderGlow={colorMode === 'dark' ? 0.35 : 0.25}
            spotlightColor={colorMode === 'dark' ? '#d8e5de' : '#1d4d3e'}
            className="rounded-xl p-5"
            style={spotlightSurfaceStyle as React.CSSProperties}
          >
            <p className="text-[12px] font-medium text-[var(--ink-secondary)]">
              {item.label}
            </p>
            <p className="mt-2.5 text-[30px] font-semibold tracking-tight text-[var(--ink-primary)] leading-none">
              <CountUp
                to={item.value}
                duration={0.9}
                suffix={item.suffix ?? ''}
                trigger="load"
              />
            </p>
            <p className="mt-2 text-[11px] text-[var(--ink-muted)]">{item.note}</p>
          </SpotlightCard>
        ))}
      </FadeContent>

      {/* Main Two-Column Content */}
      <FadeContent trigger="mount" duration={0.5} delay={0.12} className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Active Queue */}
        <section className="surface-card rounded-xl lg:col-span-7 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)]">
            <div>
              <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                Active queue
              </h2>
              <p className="text-[12px] text-[var(--ink-muted)]">
                Open and in-progress complaints awaiting closure
              </p>
            </div>
            <button
              onClick={() => onNavigate('complaints')}
              className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              See all
            </button>
          </div>

          {activeQueue.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                No pending complaints
              </p>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                Everything in this view is currently resolved.
              </p>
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
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {shortId(c.id)}
                      </span>
                      <span className="text-[11px] text-[var(--border-strong)]">•</span>
                      <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
                        Block {c.hostel_block}-{c.room_number}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13.5px] font-medium text-[var(--ink-primary)] truncate">
                      {c.title}
                    </p>
                    <div className="mt-1 flex items-center gap-3">
                      <CategoryLabel category={c.category} />
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        {formatRelativeTime(c.created_at)}
                      </span>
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

        {/* Right Column: Category Chart + Block Table */}
        <div className="space-y-5 lg:col-span-5">
          <section className="surface-card rounded-xl p-5">
            <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
              By category
            </h2>
            <p className="text-[12px] text-[var(--ink-muted)] mb-4">
              Click any bar to filter complaints
            </p>
            <div className="h-48 w-full">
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
                    radius={[0, 5, 5, 0]}
                    barSize={18}
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data?.category) onFilterCategory(data.category as ComplaintCategory);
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
                Block summary
              </h2>
            </div>
            <div className="divide-y divide-[var(--border-hairline)]">
              {blockRows.map((b) => (
                <div
                  key={b.block}
                  className="flex items-center justify-between px-5 py-3 text-[13px]"
                >
                  <span className="font-medium text-[var(--ink-primary)]">
                    Block {b.block}
                  </span>
                  <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
                    <span>{b.open} open</span>
                    <span>{b.inProgress} active</span>
                    <span className="text-[var(--ink-muted)]">{b.resolved} done</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </FadeContent>
    </div>
  );
}
