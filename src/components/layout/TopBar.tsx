import { useEffect, useRef } from 'react';
import { Menu, Search, RefreshCw, Plus } from 'lucide-react';
import type { ActiveRoute, UserRole } from '@/types/complaint';

interface TopBarProps {
  activeRoute: ActiveRoute;
  role: UserRole;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  isDemo: boolean;
  loading: boolean;
  onRefresh: () => void;
  onOpenMobileMenu: () => void;
  onOpenNewModal: () => void;
}

const ROUTE_TITLES: Record<ActiveRoute, string> = {
  overview: 'Overview',
  complaints: 'Complaints',
  analytics: 'Analytics',
};

export function TopBar({
  activeRoute,
  role,
  searchQuery,
  onSearchChange,
  isDemo,
  loading,
  onRefresh,
  onOpenMobileMenu,
  onOpenNewModal,
}: TopBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-sm px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>

        <span className="hidden sm:inline text-[13px] font-medium text-[var(--ink-secondary)] shrink-0">
          {ROUTE_TITLES[activeRoute]}
        </span>

        <div className="relative flex-1 max-w-md sm:ml-2">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
          />
          <input
            ref={inputRef}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title, room, or ID"
            className="input-field w-full rounded-lg pl-8.5 pr-12 py-1.5 text-[13px]"
          />
          <kbd className="hidden md:inline-flex pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
            Ctrl K
          </kbd>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isDemo && (
          <span className="hidden sm:inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)]">
            Demo preview
          </span>
        )}

        <button
          onClick={onRefresh}
          className="btn-ghost flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
          title="Refresh"
          aria-label="Refresh complaints"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>

        {role === 'student' && (
          <button
            onClick={onOpenNewModal}
            className="sm:hidden btn-primary flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
            aria-label="Report issue"
          >
            <Plus size={16} />
          </button>
        )}
      </div>
    </header>
  );
}
