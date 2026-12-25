import { useState } from 'react';
import { Building2, Eye, EyeOff, Sun, Moon, Settings2 } from 'lucide-react';
import { authApi, complaintsApi } from '@/services/api';
import type { AuthSession, ColorMode, UserRole } from '@/types/complaint';
import { HOSTEL_SUGGESTIONS } from '@/utils/themeConfig';

interface AuthViewProps {
  baseUrl: string;
  colorMode: ColorMode;
  sessionNotice?: string;
  onToggleColorMode: () => void;
  onAuthenticated: (session: AuthSession) => void;
  onEnterDemo: (role: UserRole) => void;
  onUpdateBaseUrl: (url: string) => void;
}

export function AuthView({
  baseUrl,
  colorMode,
  sessionNotice,
  onToggleColorMode,
  onAuthenticated,
  onEnterDemo,
  onUpdateBaseUrl,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [hostelBlock, setHostelBlock] = useState('A');
  const [roomNumber, setRoomNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverDraft, setServerDraft] = useState(baseUrl);
  const [serverStatus, setServerStatus] = useState('');

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Enter your full name.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (new TextEncoder().encode(password).length > 72) {
        setError('Password must not exceed 72 bytes.');
        return;
      }
    } else if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await authApi.register(baseUrl, {
          name: name.trim(),
          email: trimmedEmail,
          password,
          hostel_block: hostelBlock,
          room_number: roomNumber.trim(),
        });
      }
      const session = await authApi.login(baseUrl, {
        email: trimmedEmail,
        password,
      });
      onAuthenticated(session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the server. Check the server URL or try the demo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveServer = async () => {
    const cleaned = serverDraft.trim().replace(/\/+$/, '') || 'http://localhost:5000';
    setServerDraft(cleaned);
    onUpdateBaseUrl(cleaned);
    setServerStatus('Checking…');
    const result = await complaintsApi.healthCheck(cleaned);
    setServerStatus(
      result.ok ? `Connected (${result.latencyMs}ms)` : `Unreachable: ${result.message}`
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex flex-col">
      {/* Minimal top strip */}
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">
            <Building2 size={16} strokeWidth={2} />
          </div>
          <span className="text-[15px] font-semibold tracking-tight">Dormdesk</span>
        </div>

        <button
          onClick={onToggleColorMode}
          className="btn-ghost inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
          aria-label="Toggle color theme"
          title={colorMode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {colorMode === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>
      </header>

      {/* Main split */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-[920px] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left column: straightforward product explanation */}
          <div className="lg:col-span-6 space-y-6 hidden lg:block">
            <div className="space-y-3">
              <h1 className="text-[36px] font-semibold tracking-[-0.03em] leading-[1.12] text-[var(--ink-primary)]">
                Hostel repairs, tracked without chasing the office.
              </h1>
              <p className="text-[15px] leading-relaxed text-[var(--ink-secondary)] max-w-[42ch]">
                Log electrical, plumbing, cleaning, or internet issues in your room and see updates as the warden moves them to completion.
              </p>
            </div>

            <ol className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
              {[
                { step: '1', label: 'Report the room issue', detail: 'Include block, room number, and a brief description.' },
                { step: '2', label: 'Warden picks it up', detail: 'Status moves to In Progress with a staff note.' },
                { step: '3', label: 'Marked resolved', detail: 'Full history stays available in your list.' },
              ].map((item) => (
                <li key={item.step} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
                    {item.step}
                  </span>
                  <div>
                    <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                      {item.label}
                    </p>
                    <p className="text-[12.5px] text-[var(--ink-muted)]">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Right column: sign in / register card */}
          <div className="lg:col-span-6 w-full max-w-[420px] mx-auto lg:ml-auto lg:mr-0">
            <div className="surface-card rounded-2xl p-6 sm:p-7">
              <div className="lg:hidden mb-5">
                <h1 className="text-[22px] font-semibold tracking-tight">
                  Hostel maintenance desk
                </h1>
                <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
                  Report room issues and track warden updates.
                </p>
              </div>

              {/* Segmented tab switch */}
              <div className="grid grid-cols-2 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-0.5 mb-5">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`rounded-md py-1.5 text-[13px] font-medium transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`rounded-md py-1.5 text-[13px] font-medium transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Create account
                </button>
              </div>

              {sessionNotice && (
                <p className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12.5px] text-amber-800 dark:text-amber-300">
                  {sessionNotice}
                </p>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1"
                    >
                      Full name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Riya Sharma"
                      className="input-field w-full rounded-lg px-3 py-2 text-[13.5px]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@hostel.edu"
                    className="input-field w-full rounded-lg px-3 py-2 text-[13.5px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter password'}
                      className="input-field w-full rounded-lg pl-3 pr-10 py-2 text-[13.5px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {mode === 'register' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="auth-block"
                        className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1"
                      >
                        Hostel block
                      </label>
                      <input
                        id="auth-block"
                        type="text"
                        list="auth-block-options"
                        value={hostelBlock}
                        onChange={(e) => setHostelBlock(e.target.value)}
                        placeholder="A or Raman Bhawan"
                        className="input-field w-full rounded-lg px-3 py-2 text-[13.5px]"
                      />
                      <datalist id="auth-block-options">
                        {HOSTEL_SUGGESTIONS.map((b) => (
                          <option key={b} value={b} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label
                        htmlFor="auth-room"
                        className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1"
                      >
                        Room number
                      </label>
                      <input
                        id="auth-room"
                        type="text"
                        value={roomNumber}
                        onChange={(e) => setRoomNumber(e.target.value)}
                        placeholder="204"
                        className="input-field w-full rounded-lg px-3 py-2 text-[13.5px] font-mono"
                      />
                    </div>
                  </div>
                )}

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

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full rounded-lg py-2.5 text-[13.5px] font-medium cursor-pointer mt-1"
                >
                  {submitting
                    ? mode === 'login'
                      ? 'Signing in…'
                      : 'Creating account…'
                    : mode === 'login'
                      ? 'Sign in'
                      : 'Create student account'}
                </button>
              </form>

              {mode === 'register' && (
                <p className="mt-3 text-[11.5px] text-[var(--ink-muted)] text-center">
                  New accounts are registered as students. Warden accounts are managed by hostel staff.
                </p>
              )}

              {/* Offline preview divider */}
              <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] space-y-2.5">
                <p className="text-[11.5px] text-[var(--ink-muted)] text-center">
                  Just browsing without a backend?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onEnterDemo('student')}
                    className="btn-ghost rounded-lg py-1.5 text-[12.5px] font-medium cursor-pointer"
                  >
                    Student demo
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterDemo('warden')}
                    className="btn-ghost rounded-lg py-1.5 text-[12.5px] font-medium cursor-pointer"
                  >
                    Warden demo
                  </button>
                </div>
              </div>
            </div>

            {/* Quiet server URL drawer for local/deployed switching */}
            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={() => setShowServerConfig((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                <Settings2 size={12} />
                Server URL
              </button>

              {showServerConfig && (
                <div className="mt-2 surface-card rounded-xl p-3 text-left space-y-2">
                  <div className="flex gap-2">
                    <input
                      value={serverDraft}
                      onChange={(e) => setServerDraft(e.target.value)}
                      placeholder="http://localhost:5000"
                      className="input-field flex-1 rounded-lg px-2.5 py-1.5 text-[12px] font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveServer()}
                      className="btn-ghost rounded-lg px-3 py-1.5 text-[12px] font-medium cursor-pointer"
                    >
                      Check
                    </button>
                  </div>
                  {serverStatus && (
                    <p className="text-[11px] font-mono text-[var(--ink-secondary)]">
                      {serverStatus}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
