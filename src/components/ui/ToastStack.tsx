import { AnimatePresence, motion } from 'motion/react';
import { Check, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'error' | 'info';
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2 w-[min(92vw,340px)] pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => {
          const Icon =
            t.type === 'success' ? Check : t.type === 'error' ? AlertCircle : Info;
          const accent =
            t.type === 'success'
              ? '#15803d'
              : t.type === 'error'
                ? '#b91c1c'
                : 'var(--ink-secondary)';
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto rounded-xl px-3.5 py-3 flex items-start gap-2.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
              style={{ boxShadow: 'var(--shadow-float)' }}
            >
              <Icon size={15} className="mt-0.5 shrink-0" style={{ color: accent }} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-[var(--ink-primary)]">
                  {t.title}
                </p>
                {t.description && (
                  <p className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-snug">
                    {t.description}
                  </p>
                )}
              </div>
              <button
                onClick={() => onDismiss(t.id)}
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] p-0.5 cursor-pointer"
                aria-label="Dismiss"
              >
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
