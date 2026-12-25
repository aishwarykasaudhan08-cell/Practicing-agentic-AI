import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import type { ComplaintCategory, CreateComplaintInput } from '@/types/complaint';
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  HOSTEL_SUGGESTIONS,
} from '@/utils/themeConfig';

interface NewComplaintModalProps {
  open: boolean;
  defaultBlock: string;
  defaultRoom: string;
  onClose: () => void;
  onSubmit: (payload: CreateComplaintInput) => Promise<void>;
}

export function NewComplaintModal({
  open,
  defaultBlock,
  defaultRoom,
  onClose,
  onSubmit,
}: NewComplaintModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('electrical');
  const [hostelBlock, setHostelBlock] = useState(defaultBlock || 'A');
  const [roomNumber, setRoomNumber] = useState(defaultRoom || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setHostelBlock(defaultBlock || 'A');
      setRoomNumber(defaultRoom || '');
      setError('');
    }
  }, [open, defaultBlock, defaultRoom]);

  const reset = () => {
    setTitle('');
    setDescription('');
    setCategory('electrical');
    setHostelBlock(defaultBlock || 'A');
    setRoomNumber(defaultRoom || '');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const trimmedBlock = hostelBlock.trim();
    const trimmedRoom = roomNumber.trim();
    if (!trimmedTitle) {
      setError('Enter a short title for the issue.');
      return;
    }
    if (!trimmedBlock) {
      setError('Enter your hostel or block.');
      return;
    }
    if (!trimmedRoom) {
      setError('Enter your room number.');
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
      setError(err instanceof Error ? err.message : 'Could not submit complaint.');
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
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-complaint-title"
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)]">
              <h2
                id="new-complaint-title"
                className="text-[15px] font-semibold text-[var(--ink-primary)]"
              >
                Report a room issue
              </h2>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] cursor-pointer"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="complaint-title"
                  className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5"
                >
                  Title
                </label>
                <input
                  id="complaint-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Ceiling fan not working"
                  className="input-field w-full rounded-lg px-3 py-2 text-[13.5px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="complaint-category"
                    className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="complaint-category"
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
                  <label
                    htmlFor="complaint-block"
                    className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5"
                  >
                    Block
                  </label>
                  <input
                    id="complaint-block"
                    type="text"
                    list="complaint-block-options"
                    value={hostelBlock}
                    onChange={(e) => setHostelBlock(e.target.value)}
                    placeholder="A or Raman Bhawan"
                    className="input-field w-full rounded-lg px-3 py-2 text-[13px]"
                  />
                  <datalist id="complaint-block-options">
                    {HOSTEL_SUGGESTIONS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label
                    htmlFor="complaint-room"
                    className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5"
                  >
                    Room
                  </label>
                  <input
                    id="complaint-room"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="204"
                    className="input-field w-full rounded-lg px-3 py-2 text-[13px] font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="complaint-desc"
                    className="block text-[12px] font-medium text-[var(--ink-secondary)]"
                  >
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
                  id="complaint-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  minLength={5}
                  maxLength={500}
                  placeholder="Describe the issue clearly so the right technician can come prepared."
                  className="input-field w-full rounded-lg px-3 py-2 text-[13.5px] resize-none"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg px-3 py-2 text-[12.5px]"
                  style={{
                    backgroundColor: 'var(--danger-bg)',
                    border: '1px solid var(--danger-border)',
                    color: 'var(--danger)',
                  }}
                >
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-ghost rounded-lg px-4 py-2 text-[12.5px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary rounded-lg px-4 py-2 text-[12.5px] font-medium cursor-pointer"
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
