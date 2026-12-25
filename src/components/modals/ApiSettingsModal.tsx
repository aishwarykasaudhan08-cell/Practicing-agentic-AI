import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Activity, RotateCcw } from 'lucide-react';
import type { ApiConfig, AuthMode, HealthCheckResult, UserRole } from '@/types/complaint';
import { complaintsApi } from '@/services/api';

interface ApiSettingsModalProps {
  open: boolean;
  config: ApiConfig;
  onClose: () => void;
  onSave: (next: ApiConfig) => void;
  onResetDemoData: () => void;
}

export function ApiSettingsModal({
  open,
  config,
  onClose,
  onSave,
  onResetDemoData,
}: ApiSettingsModalProps) {
  const [draft, setDraft] = useState<ApiConfig>(config);
  const [testing, setTesting] = useState(false);
  const [health, setHealth] = useState<HealthCheckResult | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setHealth(null);
    const result = await complaintsApi.healthCheck(draft);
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
                  API &amp; authentication
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Connect to local backend or deployed URL
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Base URL + Health Check */}
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Backend BASE_URL
                </label>
                <div className="flex gap-2">
                  <input
                    value={draft.baseUrl}
                    onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                    placeholder="http://localhost:5000"
                    className="input-field flex-1 rounded-lg px-3 py-2 text-[13px] font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleTest}
                    disabled={testing}
                    className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <Activity size={13} />
                    {testing ? 'Checking…' : 'Test /health'}
                  </button>
                </div>
                {health && (
                  <p
                    className={`mt-2 text-xs font-mono ${
                      health.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {health.ok ? '✓' : '•'} {health.message} ({health.latencyMs}ms)
                  </p>
                )}
              </div>

              {/* Auth mode */}
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Authentication mode
                </label>
                <div className="grid grid-cols-2 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-0.5">
                  {(
                    [
                      { id: 'dev', label: 'Dev headers' },
                      { id: 'bearer', label: 'Bearer JWT' },
                    ] as { id: AuthMode; label: string }[]
                  ).map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setDraft({ ...draft, authMode: m.id })}
                      className={`rounded-md py-1.5 text-xs font-medium transition-all cursor-pointer ${
                        draft.authMode === m.id
                          ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {draft.authMode === 'dev' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                      x-user-id
                    </label>
                    <input
                      value={draft.devUserId}
                      onChange={(e) => setDraft({ ...draft, devUserId: e.target.value })}
                      placeholder="student-1"
                      className="input-field w-full rounded-lg px-3 py-2 text-[13px] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                      x-user-role
                    </label>
                    <select
                      value={draft.devRole}
                      onChange={(e) =>
                        setDraft({ ...draft, devRole: e.target.value as UserRole })
                      }
                      className="input-field w-full rounded-lg px-3 py-2 text-[13px]"
                    >
                      <option value="student">student</option>
                      <option value="warden">warden</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Authorization: Bearer token
                  </label>
                  <input
                    value={draft.bearerToken}
                    onChange={(e) => setDraft({ ...draft, bearerToken: e.target.value })}
                    placeholder="JWT from /api/auth/login"
                    className="input-field w-full rounded-lg px-3 py-2 text-[13px] font-mono"
                  />
                </div>
              )}

              <label className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.useMockFallback}
                  onChange={(e) =>
                    setDraft({ ...draft, useMockFallback: e.target.checked })
                  }
                  className="mt-0.5 accent-[var(--accent)]"
                />
                <span className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  Use local demo data if the backend API is unreachable (lets you preview and test UI actions offline).
                </span>
              </label>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onResetDemoData}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <RotateCcw size={13} />
                  Reset demo data
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-ghost rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSave(draft);
                      onClose();
                    }}
                    className="btn-primary rounded-lg px-4 py-2 text-xs font-medium cursor-pointer"
                  >
                    Save &amp; reconnect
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
