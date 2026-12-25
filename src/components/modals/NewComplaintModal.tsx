import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import type { ComplaintCategory, CreateComplaintInput } from '@/types/complaint';
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  HOSTEL_BLOCKS,
} from '@/utils/themeConfig';

interface NewComplaintModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateComplaintInput) => Promise<void>;
}

export function NewComplaintModal({
  open,
  onClose,
  onSubmit,
}: NewComplaintModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('electrical');
  const [hostelBlock, setHostelBlock] = useState('A');
  const [roomNumber, setRoomNumber] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setTitle('');
    setDescription('');
    setCategory('electrical');
    setHostelBlock('A');
    setRoomNumber('');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const trimmedRoom = roomNumber.trim();
    if (!trimmedTitle || !trimmedRoom) {
      setError('Please enter a title and room number.');
      return;
    }
    if (trimmedDesc.length < 5 || trimmedDesc.length > 500) {
      setError('Description must be between 5 and 500 characters.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onSubmit({
        title: trimmedTitle,
        description: trimmedDesc,
        category,
        hostel_block: hostelBlock.trim(),
        room_number: trimmedRoom,
      });
      reset();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)]">
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                  Log a complaint
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Sends <span className="font-mono">POST /api/complaints</span>
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] cursor-pointer"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Fan not working"
                  className="input-field w-full rounded-lg px-3 py-2 text-[13px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                    className="input-field w-full rounded-lg px-3 py-2 text-[13px]"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_META[c].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Hostel block
                  </label>
                  <select
                    value={hostelBlock}
                    onChange={(e) => setHostelBlock(e.target.value)}
                    className="input-field w-full rounded-lg px-3 py-2 text-[13px]"
                  >
                    {HOSTEL_BLOCKS.map((b) => (
                      <option key={b} value={b}>
                        Block {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Room number
                  </label>
                  <input
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="204"
                    className="input-field w-full rounded-lg px-3 py-2 text-[13px] font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Description
                  </label>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      description.trim().length > 0 && description.trim().length < 5
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {description.length}/500
                  </span>
                </div>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  minLength={5}
                  maxLength={500}
                  required
                  placeholder="Ceiling fan stopped spinning since last night (5–500 characters)"
                  className="input-field w-full rounded-lg px-3 py-2 text-[13px] resize-none"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-red-500/10 border border-red-500/25 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-ghost rounded-lg px-4 py-2 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary rounded-lg px-4 py-2 text-xs font-medium cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Submitting…' : 'Submit complaint'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
