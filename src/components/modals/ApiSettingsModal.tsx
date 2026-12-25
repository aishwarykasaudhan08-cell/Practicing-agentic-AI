import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Activity, RotateCcw } from 'lucide-react';
import type { ApiConfig, HealthCheckResult } from '@/types/complaint';
import { complaintsApi } from '@/services/api';

interface ApiSettingsModalProps {
  open: boolean;
  config: ApiConfig;
  isDemo: boolean;
  onClose: () => void;
  onSave: (next: ApiConfig) => void;
  onResetDemoData: () => void;
}

export function ApiSettingsModal({
  open,
  config,
  isDemo,
  onClose,
  onSave,
  onResetDemoData,
}: ApiSettingsModalProps) {
  const [baseUrl, setBaseUrl] = useState(config.baseUrl);
  const [testing, setTesting] = useState(false);
  const [health, setHealth] = useState<HealthCheckResult | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setHealth(null);
    const result = await complaintsApi.healthCheck(baseUrl);
    setHealth(result);
    setTesting(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4">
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
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)]">
              <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                Connection settings
              </h2>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="server-url-input"
                  className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5"
                >
                  Server URL
                </label>
                <div className="flex gap-2">
                  <input
                    id="server-url-input"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="http://localhost:5000"
                    className="input-field flex-1 rounded-lg px-3 py-2 text-[13px] font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleTest}
                    disabled={testing}
                    className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-medium whitespace-nowrap cursor-pointer"
                  >
                    <Activity size={13} />
                    {testing ? 'Checking…' : 'Check'}
                  </button>
                </div>
                {health && (
                  <p
                    className={`mt-2 text-[12px] font-mono ${
                      health.ok
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {health.ok ? 'Connected' : 'Unreachable'} — {health.message} ({health.latencyMs}ms)
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
                {isDemo ? (
                  <button
                    type="button"
                    onClick={onResetDemoData}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    Reset demo data
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-ghost rounded-lg px-3.5 py-2 text-[12.5px] font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSave({ ...config, baseUrl });
                      onClose();
                    }}
                    className="btn-primary rounded-lg px-4 py-2 text-[12.5px] font-medium cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
