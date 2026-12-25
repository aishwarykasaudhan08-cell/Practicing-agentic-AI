import { useMemo, useState } from 'react';
import {
  List,
  Columns3,
  LayoutGrid,
  Download,
  Trash2,
  X,
  Plus,
  MessageSquareText,
} from 'lucide-react';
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
  STATUS_META,
  STATUS_OPTIONS,
  buildBlockOptions,
  exportComplaintsToCsv,
  formatBlockLabel,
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return complaints;
    return complaints.filter((c) =>
      `${c.id} ${c.title} ${c.description} ${c.hostel_block} ${c.room_number} ${c.category} ${c.warden_note}`
        .toLowerCase()
        .includes(q)
    );
  }, [complaints, searchQuery]);

  const blockOptions = useMemo(
    () => buildBlockOptions([filters.hostel_block, ...complaints.map((c) => c.hostel_block)]),
    [complaints, filters.hostel_block]
  );

  const hasFilters = Boolean(filters.status || filters.category || filters.hostel_block);

  const canDelete = (c: Complaint) =>
    role === 'warden' || (c.student_id === userId && c.status === 'open');

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)] leading-tight">
            Complaints
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            <span className="font-mono tabular-nums">{visible.length}</span>{' '}
            {visible.length === 1 ? 'item' : 'items'}
            {role === 'warden' ? ' across all blocks' : ' in your list'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-all cursor-pointer ${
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
              onNotify('Exported CSV', `${visible.length} rows downloaded.`, 'success');
            }}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium cursor-pointer"
          >
            <Download size={13} />
            Export
          </button>

          {role === 'student' && (
            <button
              onClick={onOpenNewModal}
              className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium cursor-pointer"
            >
              <Plus size={14} />
              Report issue
            </button>
          )}
        </div>
      </div>

      {/* Status tabs + secondary filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-hairline)] pb-3">
        <div className="inline-flex flex-wrap items-center gap-1">
          {(
            [
              { value: '' as const, label: 'All' },
              { value: 'open' as const, label: 'Open' },
              { value: 'in_progress' as const, label: 'In Progress' },
              { value: 'resolved' as const, label: 'Resolved' },
            ]
          ).map((tab) => {
            const active = (filters.status ?? '') === tab.value;
            return (
              <button
                key={tab.label}
                onClick={() => onFiltersChange({ ...filters, status: tab.value })}
                className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.category ?? ''}
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                category: e.target.value as ComplaintCategory | '',
              })
            }
            className="input-field rounded-lg px-2.5 py-1.5 text-[12px] font-medium cursor-pointer"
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
            className="input-field rounded-lg px-2.5 py-1.5 text-[12px] font-medium cursor-pointer"
            aria-label="Filter by block"
          >
            <option value="">All blocks</option>
            {blockOptions.map((b) => (
              <option key={b} value={b}>
                {formatBlockLabel(b)}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              onClick={() => onFiltersChange({ status: '', category: '', hostel_block: '' })}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12px] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              <X size={13} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Loading skeleton */}
      {loading && visible.length === 0 ? (
        <div className="surface-card rounded-xl divide-y divide-[var(--border-hairline)] overflow-hidden">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="px-4 py-4 flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-3.5 w-2/5 rounded bg-[var(--bg-subtle)] animate-pulse" />
                <div className="h-3 w-3/5 rounded bg-[var(--bg-subtle)] animate-pulse" />
              </div>
              <div className="h-5 w-16 rounded-full bg-[var(--bg-subtle)] animate-pulse" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="surface-card rounded-xl p-12 text-center">
          <p className="text-[14px] font-medium text-[var(--ink-primary)]">
            No matching complaints
          </p>
          <p className="text-[12.5px] text-[var(--ink-muted)] mt-1">
            {hasFilters || searchQuery
              ? 'Try clearing your search or filters.'
              : 'Submitted hostel complaints will show up here.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            {hasFilters && (
              <button
                onClick={() => onFiltersChange({ status: '', category: '', hostel_block: '' })}
                className="btn-ghost rounded-lg px-3.5 py-2 text-[12px] font-medium cursor-pointer"
              >
                Clear filters
              </button>
            )}
            {role === 'student' && (
              <button
                onClick={onOpenNewModal}
                className="btn-primary rounded-lg px-3.5 py-2 text-[12px] font-medium cursor-pointer"
              >
                Report issue
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <div className="surface-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[11px] font-medium text-[var(--ink-muted)]">
                  <th className="py-2.5 px-4">Complaint</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Room</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Filed</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                {visible.map((c) => {
                  const confirming = confirmDeleteId === c.id;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => onSelectComplaint(c)}
                      className="cursor-pointer hover:bg-[var(--bg-subtle)] transition-colors"
                    >
                      <td className="py-3 px-4 max-w-[340px]">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-[var(--ink-primary)] truncate">
                            {c.title}
                          </p>
                          {c.warden_note && (
                            <span
                              className="shrink-0 text-[var(--ink-muted)]"
                              title={`Warden note: ${c.warden_note}`}
                            >
                              <MessageSquareText size={13} />
                            </span>
                          )}
                        </div>
                        <p className="text-[11.5px] text-[var(--ink-muted)] truncate mt-0.5">
                          <span className="font-mono mr-1.5">#{shortId(c.id)}</span>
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
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {confirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                onDeleteComplaint(c);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer"
                              style={{
                                backgroundColor: 'var(--danger-bg)',
                                color: 'var(--danger)',
                                border: '1px solid var(--danger-border)',
                              }}
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md px-2 py-1 text-[11px] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            {role === 'warden' && c.status !== 'resolved' && (
                              <button
                                onClick={() =>
                                  onUpdateStatus(
                                    c.id,
                                    c.status === 'open' ? 'in_progress' : 'resolved'
                                  )
                                }
                                className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                              >
                                {c.status === 'open' ? 'Start' : 'Resolve'}
                              </button>
                            )}
                            {canDelete(c) && (
                              <button
                                onClick={() => setConfirmDeleteId(c.id)}
                                className="rounded-md p-1.5 text-[var(--ink-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-bg)] cursor-pointer"
                                title="Delete complaint"
                                aria-label={`Delete ${c.title}`}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : viewMode === 'board' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {STATUS_OPTIONS.map((status) => {
            const items = visible.filter((c) => c.status === status);
            const meta = STATUS_META[status];
            const dotVar =
              status === 'open'
                ? 'var(--status-open-dot)'
                : status === 'in_progress'
                  ? 'var(--status-progress-dot)'
                  : 'var(--status-resolved-dot)';
            return (
              <div
                key={status}
                className="surface-subtle rounded-xl p-3 flex flex-col min-h-[340px]"
              >
                <div className="flex items-center justify-between px-1.5 pb-2.5 mb-2.5 border-b border-[var(--border-hairline)]">
                  <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-[var(--ink-primary)]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: dotVar }}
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
                        <span className="truncate">
                          {formatBlockLabel(c.hostel_block)}-{c.room_number}
                        </span>
                        <span className="shrink-0">{formatRelativeTime(c.created_at)}</span>
                      </div>
                      <p className="mt-1.5 text-[13px] font-medium text-[var(--ink-primary)] leading-snug">
                        {c.title}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between">
                        <CategoryLabel category={c.category} />
                        {c.warden_note && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                            <MessageSquareText size={11} />
                            Note
                          </span>
                        )}
                      </div>
                      {((role === 'warden' && status !== 'resolved') || canDelete(c)) && (
                        <div
                          className="mt-2.5 flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {confirmDeleteId === c.id ? (
                            <>
                              <button
                                onClick={() => {
                                  onDeleteComplaint(c);
                                  setConfirmDeleteId(null);
                                }}
                                className="flex-1 rounded-md py-1 text-[11px] font-medium cursor-pointer"
                                style={{
                                  backgroundColor: 'var(--danger-bg)',
                                  color: 'var(--danger)',
                                  border: '1px solid var(--danger-border)',
                                }}
                              >
                                Confirm delete
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-md px-2.5 py-1 text-[11px] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              {role === 'warden' && status !== 'resolved' && (
                                <button
                                  onClick={() =>
                                    onUpdateStatus(
                                      c.id,
                                      status === 'open' ? 'in_progress' : 'resolved'
                                    )
                                  }
                                  className="flex-1 rounded-md border border-[var(--border-hairline)] py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
                                >
                                  Move to {status === 'open' ? 'In Progress' : 'Resolved'}
                                </button>
                              )}
                              {canDelete(c) && (
                                <button
                                  onClick={() => setConfirmDeleteId(c.id)}
                                  className="rounded-md p-1.5 text-[var(--ink-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-bg)] cursor-pointer"
                                  title="Delete complaint"
                                  aria-label={`Delete ${c.title}`}
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  {items.length === 0 && (
                    <p className="py-10 text-center text-[12px] text-[var(--ink-muted)]">
                      Empty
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
                  <span className="font-mono text-[11px] text-[var(--ink-muted)] truncate">
                    {formatBlockLabel(c.hostel_block)}-{c.room_number}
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
              <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[12px]">
                <CategoryLabel category={c.category} />
                <div
                  className="flex items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {confirmDeleteId === c.id ? (
                    <>
                      <button
                        onClick={() => {
                          onDeleteComplaint(c);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer"
                        style={{
                          backgroundColor: 'var(--danger-bg)',
                          color: 'var(--danger)',
                          border: '1px solid var(--danger-border)',
                        }}
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-md px-1.5 py-0.5 text-[11px] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        {formatRelativeTime(c.created_at)}
                      </span>
                      {canDelete(c) && (
                        <button
                          onClick={() => setConfirmDeleteId(c.id)}
                          className="rounded-md p-1 text-[var(--ink-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-bg)] cursor-pointer"
                          title="Delete complaint"
                          aria-label={`Delete ${c.title}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
