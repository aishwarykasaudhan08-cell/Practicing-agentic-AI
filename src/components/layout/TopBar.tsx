import { useEffect, useRef } from 'react';
import { Menu, Search, RefreshCw, Plus } from 'lucide-react';
import type { ActiveRoute } from '@/types/complaint';

interface TopBarProps {
  activeRoute: ActiveRoute;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  dataSource: 'live' | 'mock';
  loading: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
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
  searchQuery,
  onSearchChange,
  dataSource,
  loading,
  onRefresh,
  onOpenSettings,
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
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-md px-4 sm:px-6">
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

        <span className="hidden sm:inline text-[var(--border-strong)]">/</span>

        <div className="relative flex-1 max-w-sm">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
          />
          <input
            ref={inputRef}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search complaints, room, ID..."
            className="input-field w-full rounded-lg pl-8.5 pr-12 py-1.5 text-[13px]"
          />
          <kbd className="hidden sm:inline-flex pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
            ⌘K
          </kbd>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          title="Configure backend API URL & auth headers"
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: dataSource === 'live' ? '#16a34a' : '#d97706',
            }}
          />
          <span className="hidden sm:inline">
            {dataSource === 'live' ? 'Live API' : 'Demo mode'}
          </span>
        </button>

        <button
          onClick={onRefresh}
          className="btn-ghost flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
          title="Reload from API"
          aria-label="Reload complaints"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>

        <button
          onClick={onOpenNewModal}
          className="sm:hidden btn-primary flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
          aria-label="New complaint"
        >
          <Plus size={16} />
        </button>
      </div>
    </header>
  );
}
