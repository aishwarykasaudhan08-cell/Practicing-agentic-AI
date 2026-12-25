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
  formatBlockLabel,
  formatDateTime,
  shortId,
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
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (complaint) {
      setStatus(complaint.status);
      setNote(complaint.warden_note ?? '');
      setConfirmDelete(false);
    }
  }, [complaint]);

  const canDelete =
    complaint &&
    (role === 'warden' || (complaint.student_id === userId && complaint.status === 'open'));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    const trimmedNote = note.trim();
    const payload: UpdateComplaintInput = {};
    if (status !== complaint.status) {
      payload.status = status;
    }
    if (trimmedNote !== (complaint.warden_note ?? '')) {
      payload.warden_note = trimmedNote;
    }
    if (Object.keys(payload).length === 0) {
      return;
    }
    setSaving(true);
    try {
      await onUpdate(complaint.id, payload);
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
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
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
              {/* 3-Step Status Bar */}
              <div>
                <p className="text-[11px] font-medium text-[var(--ink-muted)] mb-2.5">
                  Status
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {STATUS_OPTIONS.map((s) => {
                    const meta = STATUS_META[s];
                    const activeStep = STATUS_META[complaint.status].step;
                    const reached = activeStep >= meta.step;
                    const dotVar =
                      s === 'open'
                        ? 'var(--status-open-dot)'
                        : s === 'in_progress'
                          ? 'var(--status-progress-dot)'
                          : 'var(--status-resolved-dot)';
                    return (
                      <div key={s} className="space-y-1.5">
                        <div
                          className="h-1.5 rounded-full transition-colors"
                          style={{
                            backgroundColor: reached ? dotVar : 'var(--border-hairline)',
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

              {/* Metadata */}
              <div className="surface-subtle rounded-xl divide-y divide-[var(--border-hairline)] text-[12.5px]">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[var(--ink-muted)]">Reference</span>
                  <span className="font-mono text-[12px] text-[var(--ink-primary)]">
                    #{shortId(complaint.id)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[var(--ink-muted)]">Location</span>
                  <span className="font-mono text-[12px] text-[var(--ink-primary)]">
                    {formatBlockLabel(complaint.hostel_block)}, Room {complaint.room_number}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[var(--ink-muted)]">Reported</span>
                  <span className="text-[var(--ink-secondary)]">
                    {formatDateTime(complaint.created_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[var(--ink-muted)]">Last updated</span>
                  <span className="text-[var(--ink-secondary)]">
                    {formatDateTime(complaint.updated_at)}
                  </span>
                </div>
              </div>

              {/* Student view: Warden note */}
              {role === 'student' && (
                <div>
                  <p className="text-[11px] font-medium text-[var(--ink-muted)] mb-1.5">
                    Warden note
                  </p>
                  <div className="surface-subtle rounded-xl px-3.5 py-3 text-[13px] text-[var(--ink-secondary)]">
                    {complaint.warden_note || 'No note from the warden yet.'}
                  </div>
                </div>
              )}

              {/* Warden update form */}
              {role === 'warden' && (
                <form
                  onSubmit={handleSave}
                  className="surface-subtle rounded-xl p-4 space-y-3"
                >
                  <p className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                    Update status and note
                  </p>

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

                  {complaint.status === 'resolved' && (
                    <p className="text-[11.5px] text-[var(--ink-muted)]">
                      Resolved complaints cannot be reopened, though you can still edit the note.
                    </p>
                  )}

                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    placeholder="Add a note for the student (e.g. Electrician scheduled for 4 PM)"
                    className="input-field w-full rounded-lg px-3 py-2 text-[13px] resize-none"
                  />

                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-[12.5px] font-medium cursor-pointer"
                  >
                    <Check size={14} />
                    {saving ? 'Saving…' : 'Save update'}
                  </button>
                </form>
              )}
            </div>

            {/* Footer delete with inline confirmation */}
            {canDelete && (
              <div className="border-t border-[var(--border-hairline)] px-5 py-3.5 flex items-center justify-between gap-3">
                {confirmDelete ? (
                  <>
                    <p className="text-[12px] font-medium text-[var(--ink-primary)]">
                      Delete this complaint permanently?
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => setConfirmDelete(false)}
                        className="btn-ghost rounded-lg px-2.5 py-1.5 text-[12px] font-medium cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={async () => {
                          await onDelete(complaint);
                          onClose();
                        }}
                        className="rounded-lg px-3 py-1.5 text-[12px] font-medium cursor-pointer"
                        style={{
                          backgroundColor: 'var(--danger-bg)',
                          color: 'var(--danger)',
                          border: '1px solid var(--danger-border)',
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-[11.5px] text-[var(--ink-muted)]">
                      {role === 'warden'
                        ? 'Warden can remove any record'
                        : 'Available while status is open'}
                    </p>
                    <button
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium cursor-pointer"
                      style={{
                        color: 'var(--danger)',
                        border: '1px solid var(--danger-border)',
                      }}
                    >
                      <Trash2 size={13} />
                      Remove
                    </button>
                  </>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
