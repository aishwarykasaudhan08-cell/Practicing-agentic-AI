import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutGrid,
  Inbox,
  BarChart3,
  Settings2,
  Sun,
  Moon,
  Plus,
  X,
  Building2,
  LogOut,
} from 'lucide-react';
import type { ActiveRoute, AuthUser, ColorMode, UserRole } from '@/types/complaint';
import { formatBlockLabel } from '@/utils/themeConfig';

interface SidebarProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  openCount: number;
  role: UserRole;
  user: AuthUser | null;
  isDemo: boolean;
  onRoleChange: (role: UserRole) => void;
  onSignOut: () => void;
  colorMode: ColorMode;
  onToggleColorMode: () => void;
  onOpenSettings: () => void;
  onOpenNewModal: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ActiveRoute; label: string; icon: typeof LayoutGrid; showCount?: boolean }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'complaints', label: 'Complaints', icon: Inbox, showCount: true },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

function SidebarInner({
  activeRoute,
  onNavigate,
  openCount,
  role,
  user,
  isDemo,
  onRoleChange,
  onSignOut,
  colorMode,
  onToggleColorMode,
  onOpenSettings,
  onOpenNewModal,
  onCloseMobile,
  isMobile,
}: SidebarProps & { isMobile?: boolean }) {
  const handleNav = (id: ActiveRoute) => {
    onNavigate(id);
    if (isMobile) onCloseMobile();
  };

  const displayName = user
    ? user.name
    : role === 'warden'
      ? 'Demo Warden'
      : 'Demo Student';

  const subtitle = user
    ? user.room_number
      ? `${role === 'warden' ? 'Warden' : 'Student'} · ${user.hostel_block ? `${formatBlockLabel(user.hostel_block)}-${user.room_number}` : user.room_number}`
      : role === 'warden'
        ? 'Warden · All blocks'
        : user.email
    : role === 'warden'
      ? 'Preview · All blocks'
      : 'Preview · Own complaints';

  const initial = (displayName || role).charAt(0).toUpperCase();

  return (
    <div className="flex h-full flex-col justify-between px-3 py-4">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between px-2 pb-5">
          <button
            onClick={() => handleNav('overview')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">
              <Building2 size={16} strokeWidth={2} />
            </div>
            <div>
              <p className="text-[14px] font-semibold tracking-tight text-[var(--ink-primary)] leading-none">
                Dormdesk
              </p>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-none">
                Hostel Desk
              </p>
            </div>
          </button>
          {isMobile && (
            <button
              onClick={onCloseMobile}
              className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
              aria-label="Close navigation"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* New complaint CTA (students submit complaints; wardens manage queue) */}
        {role === 'student' && (
          <button
            onClick={() => {
              onOpenNewModal();
              if (isMobile) onCloseMobile();
            }}
            className="btn-primary mb-5 flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium cursor-pointer"
          >
            <Plus size={15} strokeWidth={2.2} />
            Report issue
          </button>
        )}

        {/* Primary nav */}
        <nav className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`relative flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(24,24,27,0.06)] border border-[var(--border-hairline)]'
                    : 'text-[var(--ink-secondary)] border border-transparent hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    size={16}
                    strokeWidth={active ? 2 : 1.75}
                    className={active ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'}
                  />
                  {item.label}
                </span>
                {item.showCount && openCount > 0 && (
                  <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                    {openCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quiet preferences */}
        <div className="mt-6 pt-4 border-t border-[var(--border-hairline)] space-y-0.5">
          <button
            onClick={onToggleColorMode}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            {colorMode === 'light' ? (
              <Moon size={16} strokeWidth={1.75} className="text-[var(--ink-muted)]" />
            ) : (
              <Sun size={16} strokeWidth={1.75} className="text-[var(--ink-muted)]" />
            )}
            {colorMode === 'light' ? 'Dark theme' : 'Light theme'}
          </button>

          <button
            onClick={() => {
              onOpenSettings();
              if (isMobile) onCloseMobile();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            <Settings2 size={16} strokeWidth={1.75} className="text-[var(--ink-muted)]" />
            Connection
          </button>
        </div>
      </div>

      {/* Bottom account + demo role switch (only shown in demo mode) */}
      <div className="border-t border-[var(--border-hairline)] pt-3 space-y-2.5">
        {isDemo && (
          <div className="px-1">
            <p className="text-[10.5px] font-medium text-[var(--ink-muted)] mb-1.5">
              Preview as
            </p>
            <div className="grid grid-cols-2 rounded-lg bg-[var(--bg-hover)] p-0.5">
              {(['student', 'warden'] as UserRole[]).map((r) => {
                const active = role === r;
                return (
                  <button
                    key={r}
                    onClick={() => onRoleChange(r)}
                    className={`rounded-md py-1 text-[12px] font-medium capitalize transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 px-1.5 py-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-semibold text-[var(--accent)]">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-[12.5px] font-medium text-[var(--ink-primary)] truncate">
                {displayName}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)] truncate">
                {subtitle}
              </p>
            </div>
          </div>
          <button
            onClick={onSignOut}
            className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] cursor-pointer shrink-0"
            title={isDemo ? 'Exit demo' : 'Sign out'}
            aria-label={isDemo ? 'Exit demo' : 'Sign out'}
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function Sidebar(props: SidebarProps) {
  return (
    <>
      <aside className="hidden lg:block lg:w-[232px] lg:shrink-0 sticky top-0 h-screen bg-[var(--bg-sidebar)] border-r border-[var(--border-hairline)]">
        <SidebarInner {...props} />
      </aside>

      <AnimatePresence>
        {props.mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={props.onCloseMobile}
              className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[1px] lg:hidden"
            />
            <motion.aside
              initial={{ x: -252 }}
              animate={{ x: 0 }}
              exit={{ x: -252 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-[248px] bg-[var(--bg-sidebar)] border-r border-[var(--border-hairline)] lg:hidden"
            >
              <SidebarInner {...props} isMobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
