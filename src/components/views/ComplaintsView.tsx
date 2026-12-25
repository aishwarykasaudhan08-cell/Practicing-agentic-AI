import { useMemo, useState } from 'react';
import {
  List,
  Columns3,
  LayoutGrid,
  Download,
  Trash2,
  X,
  Plus,
} from 'lucide-react';
import FadeContent from '@/components/FadeContent';
import BlurText from '@/components/BlurText';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintFilters,
  ComplaintStatus,
  UserRole,
} from '@/types/complaint';
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  HOSTEL_BLOCKS,
  STATUS_META,
  STATUS_OPTIONS,
  exportComplaintsToCsv,
  formatRelativeTime,
  shortId,
} from '@/utils/themeConfig';
import { CategoryLabel, StatusTag } from '@/components/ui/Badges';

interface ComplaintsViewProps {
  complaints: Complaint[];
  filters: ComplaintFilters;
  onFiltersChange: (next: ComplaintFilters) => void;
  searchQuery: string;
  role: UserRole;
  userId: string;
  loading: boolean;
  onSelectComplaint: (c: Complaint) => void;
  onDeleteComplaint: (c: Complaint) => void;
  onUpdateStatus: (id: string, status: ComplaintStatus) => void;
  onOpenNewModal: () => void;
  onNotify: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

type ViewMode = 'table' | 'board' | 'cards';

export function ComplaintsView({
  complaints,
  filters,
  onFiltersChange,
  searchQuery,
  role,
  userId,
  loading,
  onSelectComplaint,
  onDeleteComplaint,
  onUpdateStatus,
  onOpenNewModal,
  onNotify,
}: ComplaintsViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return complaints;
    return complaints.filter((c) =>
      `${c.id} ${c.title} ${c.description} ${c.hostel_block} ${c.room_number} ${c.category} ${c.student_id} ${c.warden_note}`
        .toLowerCase()
        .includes(q)
    );
  }, [complaints, searchQuery]);

  const hasFilters = Boolean(filters.status || filters.category || filters.hostel_block);

  const canDelete = (c: Complaint) =>
    role === 'warden' || (c.student_id === userId && c.status === 'open');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <BlurText
            text="Complaints"
            trigger="load"
            animateBy="words"
            delay={40}
            stepDuration={0.25}
            blur={4}
            distance={10}
            className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)]"
          />
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            <span className="font-mono tabular-nums">{visible.length}</span> record{visible.length === 1 ? '' : 's'}
            {role === 'warden' ? ' across all hostel blocks' : ` for ${userId}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented View Toggle */}
          <div className="inline-flex rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-0.5">
            {(
              [
                { id: 'table', label: 'List', icon: List },
                { id: 'board', label: 'Board', icon: Columns3 },
                { id: 'cards', label: 'Grid', icon: LayoutGrid },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              const active = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon size={13} />
                  {v.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => {
              exportComplaintsToCsv(visible);
              onNotify('CSV exported', `Saved ${visible.length} rows.`, 'success');
            }}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            <Download size={13} />
            Export
          </button>

          <button
            onClick={onOpenNewModal}
            className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            <Plus size={14} />
            New
          </button>
        </div>
      </div>

      {/* Filter Bar — maps 1:1 to GET /api/complaints query params */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={filters.status ?? ''}
          onChange={(e) =>
            onFiltersChange({
              ...filters,
              status: e.target.value as ComplaintStatus | '',
            })
          }
          className="input-field rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>

        <select
          value={filters.category ?? ''}
          onChange={(e) =>
            onFiltersChange({
              ...filters,
              category: e.target.value as ComplaintCategory | '',
            })
          }
          className="input-field rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {CATEGORY_OPTIONS.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_META[c].label}
            </option>
          ))}
        </select>

        <select
          value={filters.hostel_block ?? ''}
          onChange={(e) =>
            onFiltersChange({
              ...filters,
              hostel_block: e.target.value,
            })
          }
          className="input-field rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
          aria-label="Filter by block"
        >
          <option value="">All blocks</option>
          {HOSTEL_BLOCKS.map((b) => (
            <option key={b} value={b}>
              Block {b}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            onClick={() => onFiltersChange({ status: '', category: '', hostel_block: '' })}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <X size={13} /> Clear filters
          </button>
        )}
      </div>

      {/* Content */}
      <FadeContent trigger="mount" duration={0.35}>
        {loading && visible.length === 0 ? (
          <div className="surface-card rounded-xl p-12 text-center text-sm text-[var(--ink-muted)]">
            Loading complaints…
          </div>
        ) : visible.length === 0 ? (
          <div className="surface-card rounded-xl p-12 text-center">
            <p className="text-sm font-medium text-[var(--ink-primary)]">
              No complaints match your filters
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Clear active filters or submit a new hostel complaint.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              {hasFilters && (
                <button
                  onClick={() => onFiltersChange({ status: '', category: '', hostel_block: '' })}
                  className="btn-ghost rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer"
                >
                  Clear filters
                </button>
              )}
              <button
                onClick={onOpenNewModal}
                className="btn-primary rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer"
              >
                Log complaint
              </button>
            </div>
          </div>
        ) : viewMode === 'table' ? (
          <div className="surface-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[740px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[11px] font-medium text-[var(--ink-muted)]">
                    <th className="py-2.5 px-4">ID</th>
                    <th className="py-2.5 px-4">Complaint</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4">Room</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Filed</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                  {visible.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => onSelectComplaint(c)}
                      className="cursor-pointer hover:bg-[var(--bg-subtle)] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-[11px] text-[var(--ink-muted)] whitespace-nowrap">
                        {shortId(c.id)}
                      </td>
                      <td className="py-3 px-4 max-w-[300px]">
                        <p className="font-medium text-[var(--ink-primary)] truncate">
                          {c.title}
                        </p>
                        <p className="text-[11px] text-[var(--ink-muted)] truncate">
                          {c.warden_note || c.description}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <CategoryLabel category={c.category} />
                      </td>
                      <td className="py-3 px-4 font-mono text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">
                        {c.hostel_block}-{c.room_number}
                      </td>
                      <td className="py-3 px-4">
                        <StatusTag status={c.status} />
                      </td>
                      <td className="py-3 px-4 text-[12px] text-[var(--ink-muted)] whitespace-nowrap">
                        {formatRelativeTime(c.created_at)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {role === 'warden' && c.status !== 'resolved' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateStatus(
                                  c.id,
                                  c.status === 'open' ? 'in_progress' : 'resolved'
                                );
                              }}
                              className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                            >
                              {c.status === 'open' ? 'Start' : 'Resolve'}
                            </button>
                          )}
                          {canDelete(c) && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteComplaint(c);
                              }}
                              className="rounded-md p-1.5 text-[var(--ink-muted)] hover:text-red-700 hover:bg-red-500/10 cursor-pointer"
                              title="Delete complaint"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : viewMode === 'board' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {STATUS_OPTIONS.map((status) => {
              const items = visible.filter((c) => c.status === status);
              const meta = STATUS_META[status];
              return (
                <div
                  key={status}
                  className="surface-subtle rounded-xl p-3 flex flex-col min-h-[360px]"
                >
                  <div className="flex items-center justify-between px-1.5 pb-2.5 mb-2.5 border-b border-[var(--border-hairline)]">
                    <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-[var(--ink-primary)]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: meta.dot }}
                      />
                      {meta.label}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {items.length}
                    </span>
                  </div>

                  <div className="space-y-2.5 flex-1">
                    {items.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => onSelectComplaint(c)}
                        className="surface-card rounded-lg p-3.5 cursor-pointer hover:border-[var(--border-strong)] transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--ink-muted)]">
                          <span>{shortId(c.id)}</span>
                          <span>
                            {c.hostel_block}-{c.room_number}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] font-medium text-[var(--ink-primary)] leading-snug">
                          {c.title}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <CategoryLabel category={c.category} />
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            {formatRelativeTime(c.created_at)}
                          </span>
                        </div>
                        {role === 'warden' && status !== 'resolved' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateStatus(
                                c.id,
                                status === 'open' ? 'in_progress' : 'resolved'
                              );
                            }}
                            className="mt-2.5 w-full rounded-md border border-[var(--border-hairline)] py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
                          >
                            Move to {status === 'open' ? 'In Progress' : 'Resolved'}
                          </button>
                        )}
                      </div>
                    ))}
                    {items.length === 0 && (
                      <p className="py-10 text-center text-xs text-[var(--ink-muted)]">
                        No items
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((c) => (
              <article
                key={c.id}
                onClick={() => onSelectComplaint(c)}
                className="surface-card rounded-xl p-4 flex flex-col justify-between cursor-pointer hover:border-[var(--border-strong)] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                      {shortId(c.id)}
                    </span>
                    <StatusTag status={c.status} />
                  </div>
                  <h3 className="mt-2.5 text-[14px] font-semibold text-[var(--ink-primary)] leading-snug">
                    {c.title}
                  </h3>
                  <p className="mt-1 text-[12.5px] text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">
                    {c.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs">
                  <CategoryLabel category={c.category} />
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                    Block {c.hostel_block}-{c.room_number}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </FadeContent>
    </div>
  );
}
