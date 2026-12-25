import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Trash2, Check } from 'lucide-react';
import type {
  Complaint,
  ComplaintStatus,
  UpdateComplaintInput,
  UserRole,
} from '@/types/complaint';
import {
  ALLOWED_STATUS_CHOICES,
  STATUS_META,
  STATUS_OPTIONS,
  formatDateTime,
} from '@/utils/themeConfig';
import { CategoryLabel, StatusTag } from '@/components/ui/Badges';

interface ComplaintDetailDrawerProps {
  complaint: Complaint | null;
  role: UserRole;
  userId: string;
  onClose: () => void;
  onUpdate: (id: string, payload: UpdateComplaintInput) => Promise<void>;
  onDelete: (complaint: Complaint) => Promise<void>;
}

export function ComplaintDetailDrawer({
  complaint,
  role,
  userId,
  onClose,
  onUpdate,
  onDelete,
}: ComplaintDetailDrawerProps) {
  const [status, setStatus] = useState<ComplaintStatus>('open');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (complaint) {
      setStatus(complaint.status);
      setNote(complaint.warden_note ?? '');
    }
  }, [complaint]);

  const canDelete =
    complaint &&
    (role === 'warden' || (complaint.student_id === userId && complaint.status === 'open'));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    setSaving(true);
    try {
      await onUpdate(complaint.id, { status, warden_note: note.trim() });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {complaint && (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-[var(--bg-surface)] border-l border-[var(--border-hairline)]"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--border-hairline)]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <StatusTag status={complaint.status} />
                  <CategoryLabel category={complaint.category} />
                </div>
                <h2 className="mt-2 text-[17px] font-semibold text-[var(--ink-primary)] leading-snug">
                  {complaint.title}
                </h2>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] cursor-pointer"
                aria-label="Close details"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* 3-Step Status Progress */}
              <div>
                <p className="text-[11px] font-medium text-[var(--ink-muted)] mb-2.5">
                  Progress
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {STATUS_OPTIONS.map((s) => {
                    const meta = STATUS_META[s];
                    const activeStep = STATUS_META[complaint.status].step;
                    const reached = activeStep >= meta.step;
                    return (
                      <div key={s} className="space-y-1.5">
                        <div
                          className="h-1.5 rounded-full transition-colors"
                          style={{
                            backgroundColor: reached ? meta.dot : 'var(--border-hairline)',
                          }}
                        />
                        <p
                          className="text-[11px] font-medium"
                          style={{
                            color: reached ? 'var(--ink-primary)' : 'var(--ink-muted)',
                          }}
                        >
                          {meta.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Description */}
              <div>
                <p className="text-[11px] font-medium text-[var(--ink-muted)] mb-1.5">
                  Description
                </p>
                <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                  {complaint.description}
                </p>
              </div>

              {/* Metadata Grid */}
              <div className="surface-subtle rounded-xl divide-y divide-[var(--border-hairline)] text-[12.5px]">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[var(--ink-muted)]">Ticket ID</span>
                  <span className="font-mono text-[11px] text-[var(--ink-primary)] truncate max-w-[200px]">
                    {complaint.id}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[var(--ink-muted)]">Location</span>
                  <span className="font-mono text-[var(--ink-primary)]">
                    Block {complaint.hostel_block}, Room {complaint.room_number}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[var(--ink-muted)]">Student ID</span>
                  <span className="font-mono text-[var(--ink-primary)]">
                    {complaint.student_id}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[var(--ink-muted)]">Created</span>
                  <span className="text-[var(--ink-secondary)]">
                    {formatDateTime(complaint.created_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[var(--ink-muted)]">Updated</span>
                  <span className="text-[var(--ink-secondary)]">
                    {formatDateTime(complaint.updated_at)}
                  </span>
                </div>
              </div>

              {/* Warden Note (Student read-only view) */}
              {role === 'student' && (
                <div>
                  <p className="text-[11px] font-medium text-[var(--ink-muted)] mb-1.5">
                    Warden note
                  </p>
                  <div className="surface-subtle rounded-xl px-3.5 py-3 text-[13px] text-[var(--ink-secondary)]">
                    {complaint.warden_note || 'No note added by the warden yet.'}
                  </div>
                </div>
              )}

              {/* Warden PATCH Form */}
              {role === 'warden' && (
                <form
                  onSubmit={handleSave}
                  className="surface-subtle rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[var(--ink-primary)]">
                      Update status &amp; note
                    </p>
                    <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                      PATCH
                    </span>
                  </div>

                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ComplaintStatus)}
                    className="input-field w-full rounded-lg px-3 py-2 text-[13px]"
                  >
                    {ALLOWED_STATUS_CHOICES[complaint.status].map((s) => (
                      <option key={s} value={s}>
                        {STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-[var(--ink-muted)] -mt-1">
                    {complaint.status === 'resolved'
                      ? 'Resolved complaints cannot move backward. You can still edit the note.'
                      : 'Transitions strictly advance one step: Open → In Progress → Resolved.'}
                  </p>

                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    placeholder="Electrician assigned..."
                    className="input-field w-full rounded-lg px-3 py-2 text-[13px] resize-none"
                  />

                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium cursor-pointer disabled:opacity-60"
                  >
                    <Check size={14} />
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </form>
              )}
            </div>

            {/* Footer */}
            {canDelete && (
              <div className="border-t border-[var(--border-hairline)] px-5 py-3.5 flex items-center justify-between">
                <p className="text-[11px] text-[var(--ink-muted)]">
                  {role === 'warden'
                    ? 'Warden can remove any complaint'
                    : 'Students can delete while status is open'}
                </p>
                <button
                  onClick={async () => {
                    await onDelete(complaint);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/25 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 size={13} />
                  Delete
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
