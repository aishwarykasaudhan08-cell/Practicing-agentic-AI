import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import BlurText from '@/components/BlurText';
import FadeContent from '@/components/FadeContent';
import CountUp from '@/components/CountUp';
import type { ColorMode, Complaint } from '@/types/complaint';
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  HOSTEL_BLOCKS,
  STATUS_META,
  STATUS_OPTIONS,
} from '@/utils/themeConfig';

interface AnalyticsViewProps {
  complaints: Complaint[];
  colorMode: ColorMode;
}

export function AnalyticsView({ complaints, colorMode }: AnalyticsViewProps) {
  const stats = useMemo(() => {
    const total = complaints.length;
    const open = complaints.filter((c) => c.status === 'open').length;
    const inProgress = complaints.filter((c) => c.status === 'in_progress').length;
    const resolved = complaints.filter((c) => c.status === 'resolved').length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    const resolvedItems = complaints.filter((c) => c.status === 'resolved');
    const avgHours =
      resolvedItems.length > 0
        ? resolvedItems.reduce(
            (sum, c) =>
              sum +
              Math.max(
                0.5,
                (new Date(c.updated_at).getTime() - new Date(c.created_at).getTime()) /
                  3600000
              ),
            0
          ) / resolvedItems.length
        : 0;

    return { total, open, inProgress, resolved, resolutionRate, avgHours };
  }, [complaints]);

  const byBlock = useMemo(() => {
    const blocks = Array.from(
      new Set([...HOSTEL_BLOCKS, ...complaints.map((c) => c.hostel_block)])
    ).sort();
    return blocks.map((b) => {
      const items = complaints.filter((c) => c.hostel_block === b);
      return {
        block: `Block ${b}`,
        Open: items.filter((c) => c.status === 'open').length,
        'In Progress': items.filter((c) => c.status === 'in_progress').length,
        Resolved: items.filter((c) => c.status === 'resolved').length,
      };
    });
  }, [complaints]);

  const byStatus = useMemo(
    () =>
      STATUS_OPTIONS.map((s) => ({
        name: STATUS_META[s].label,
        value: complaints.filter((c) => c.status === s).length,
        color:
          s === 'open'
            ? colorMode === 'dark'
              ? '#c8a57a'
              : '#b45309'
            : s === 'in_progress'
              ? colorMode === 'dark'
                ? '#7d9ec0'
                : '#2c5d8f'
              : colorMode === 'dark'
                ? '#9fc4b2'
                : '#1d4d3e',
      })),
    [complaints, colorMode]
  );

  const byCategory = useMemo(
    () =>
      CATEGORY_OPTIONS.map((cat) => ({
        name: CATEGORY_META[cat].label,
        count: complaints.filter((c) => c.category === cat).length,
        color:
          colorMode === 'dark' ? '#9fc4b2' : CATEGORY_META[cat].chartColor,
      })).sort((a, b) => b.count - a.count),
    [complaints, colorMode]
  );

  return (
    <div className="space-y-6">
      <div>
        <BlurText
          text="Analytics"
          trigger="load"
          animateBy="words"
          delay={40}
          stepDuration={0.25}
          blur={4}
          distance={10}
          className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
        />
        <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
          Live breakdown calculated from current complaint records.
        </p>
      </div>

      <FadeContent trigger="mount" duration={0.4} className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          { label: 'Total volume', value: stats.total, suffix: '' },
          { label: 'Open backlog', value: stats.open, suffix: '' },
          { label: 'Resolution rate', value: stats.resolutionRate, suffix: '%' },
          { label: 'Avg turnaround', value: stats.avgHours, decimals: 1, suffix: 'h' },
        ].map((card) => (
          <div key={card.label} className="surface-card rounded-xl p-5">
            <p className="text-[12px] font-medium text-[var(--ink-secondary)]">
              {card.label}
            </p>
            <p className="mt-2 text-[28px] font-semibold tracking-tight text-[var(--ink-primary)] leading-none">
              <CountUp
                to={card.value}
                decimals={card.decimals}
                suffix={card.suffix}
                duration={0.9}
                trigger="load"
              />
            </p>
          </div>
        ))}
      </FadeContent>

      <FadeContent trigger="mount" duration={0.45} delay={0.1} className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="surface-card rounded-xl p-5 lg:col-span-7">
          <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
            Complaints by hostel block
          </h2>
          <p className="text-[12px] text-[var(--ink-muted)] mb-4">
            Stacked status distribution across blocks
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byBlock} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="var(--border-hairline)" vertical={false} />
                <XAxis
                  dataKey="block"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--ink-secondary)', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'var(--bg-subtle)' }}
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--ink-primary)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="Open"
                  stackId="a"
                  fill={colorMode === 'dark' ? '#c8a57a' : '#b45309'}
                />
                <Bar
                  dataKey="In Progress"
                  stackId="a"
                  fill={colorMode === 'dark' ? '#7d9ec0' : '#2c5d8f'}
                />
                <Bar
                  dataKey="Resolved"
                  stackId="a"
                  fill={colorMode === 'dark' ? '#9fc4b2' : '#1d4d3e'}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-card rounded-xl p-5 lg:col-span-5">
          <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
            Status share
          </h2>
          <p className="text-[12px] text-[var(--ink-muted)] mb-2">
            Current distribution across workflow stages
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byStatus}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={2}
                  stroke="none"
                >
                  {byStatus.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--ink-primary)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-hairline)]">
            {byStatus.map((s) => (
              <div key={s.name} className="text-center">
                <p className="text-[11px] text-[var(--ink-muted)]">{s.name}</p>
                <p className="text-sm font-semibold text-[var(--ink-primary)] font-mono tabular-nums mt-0.5">
                  {s.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="surface-card rounded-xl p-5 lg:col-span-12">
          <h2 className="text-[14px] font-semibold text-[var(--ink-primary)] mb-3">
            Category volume
          </h2>
          <div className="divide-y divide-[var(--border-hairline)]">
            {byCategory.map((cat) => {
              const pct = stats.total > 0 ? Math.round((cat.count / stats.total) * 100) : 0;
              return (
                <div key={cat.name} className="py-3 flex items-center gap-4">
                  <span className="w-24 text-[13px] font-medium text-[var(--ink-primary)]">
                    {cat.name}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                  <span className="w-16 text-right font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                    {cat.count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </FadeContent>
    </div>
  );
}
