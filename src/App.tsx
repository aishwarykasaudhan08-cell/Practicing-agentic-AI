import { useCallback, useEffect, useState } from 'react';
import {
  ApiError,
  clearAuthSession,
  complaintsApi,
  loadApiConfig,
  loadAuthSession,
  loadColorMode,
  resetMockStore,
  saveApiConfig,
  saveAuthSession,
  saveColorMode,
} from '@/services/api';
import type {
  ActiveRoute,
  ApiConfig,
  AuthSession,
  ColorMode,
  Complaint,
  ComplaintFilters,
  ComplaintStatus,
  CreateComplaintInput,
  UpdateComplaintInput,
  UserRole,
} from '@/types/complaint';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { AuthView } from '@/components/views/AuthView';
import { OverviewView } from '@/components/views/OverviewView';
import { ComplaintsView } from '@/components/views/ComplaintsView';
import { AnalyticsView } from '@/components/views/AnalyticsView';
import { NewComplaintModal } from '@/components/modals/NewComplaintModal';
import { ComplaintDetailDrawer } from '@/components/modals/ComplaintDetailDrawer';
import { ApiSettingsModal } from '@/components/modals/ApiSettingsModal';
import { ToastStack, type ToastMessage } from '@/components/ui/ToastStack';

export default function App() {
  const [config, setConfig] = useState<ApiConfig>(() => loadApiConfig());
  const [session, setSession] = useState<AuthSession | null>(() => loadAuthSession());
  const [isDemo, setIsDemo] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | undefined>();

  const [colorMode, setColorMode] = useState<ColorMode>(() => loadColorMode());
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(false);

  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('overview');
  const [filters, setFilters] = useState<ComplaintFilters>({
    status: '',
    category: '',
    hostel_block: '',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const effectiveRole: UserRole = isDemo
    ? config.devRole
    : session?.user.role ?? 'student';

  const effectiveUserId: string = isDemo
    ? config.devUserId
    : session?.user.id ?? '';

  const requestConfig: ApiConfig = isDemo
    ? { ...config, authMode: 'dev', useMockFallback: true }
    : {
        ...config,
        authMode: 'bearer',
        bearerToken: session?.token ?? '',
        useMockFallback: false,
      };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorMode);
    saveColorMode(colorMode);
  }, [colorMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (settingsOpen) setSettingsOpen(false);
      else if (newModalOpen) setNewModalOpen(false);
      else if (selectedComplaint) setSelectedComplaint(null);
      else if (mobileOpen) setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, newModalOpen, selectedComplaint, mobileOpen]);

  const notify = useCallback(
    (title: string, description?: string, type: ToastMessage['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const handleUnauthorized = useCallback(() => {
    clearAuthSession();
    setSession(null);
    setSelectedComplaint(null);
    setComplaints([]);
    setSessionNotice('Your session expired. Please sign in again.');
  }, []);

  const fetchComplaints = useCallback(
    async (activeConfig: ApiConfig, activeFilters: ComplaintFilters) => {
      setLoading(true);
      try {
        const res = await complaintsApi.list(activeConfig, activeFilters);
        setComplaints(res.data);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401 && !activeConfig.useMockFallback) {
          handleUnauthorized();
          return;
        }
        notify(
          'Could not load complaints',
          err instanceof Error ? err.message : 'Check your connection and try again.',
          'error'
        );
      } finally {
        setLoading(false);
      }
    },
    [notify, handleUnauthorized]
  );

  useEffect(() => {
    if (!session && !isDemo) return;
    void fetchComplaints(requestConfig, filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token, isDemo, config.baseUrl, config.devRole, config.devUserId, filters]);

  const handleAuthenticated = (nextSession: AuthSession) => {
    saveAuthSession(nextSession);
    setSession(nextSession);
    setIsDemo(false);
    setSessionNotice(undefined);
    setActiveRoute('overview');
    setFilters({ status: '', category: '', hostel_block: '' });
  };

  const handleEnterDemo = (role: UserRole) => {
    const next: ApiConfig = {
      ...config,
      devRole: role,
      devUserId: role === 'warden' ? 'warden-1' : 'student-1',
    };
    setConfig(next);
    saveApiConfig(next);
    setIsDemo(true);
    setSessionNotice(undefined);
    setActiveRoute('overview');
    setFilters({ status: '', category: '', hostel_block: '' });
  };

  const handleSignOut = () => {
    clearAuthSession();
    setSession(null);
    setIsDemo(false);
    setComplaints([]);
    setSelectedComplaint(null);
    setSearchQuery('');
    setSessionNotice(undefined);
  };

  const handleRoleChange = (nextRole: UserRole) => {
    const next: ApiConfig = {
      ...config,
      devRole: nextRole,
      devUserId: nextRole === 'warden' ? 'warden-1' : 'student-1',
    };
    setConfig(next);
    saveApiConfig(next);
    setSelectedComplaint(null);
  };

  const handleSaveConfig = (next: ApiConfig) => {
    const cleaned = { ...next, baseUrl: next.baseUrl.replace(/\/+$/, '') };
    setConfig(cleaned);
    saveApiConfig(cleaned);
    notify('Connection updated', cleaned.baseUrl, 'success');
  };

  const handleCreate = async (payload: CreateComplaintInput) => {
    const res = await complaintsApi.create(requestConfig, payload);
    setComplaints((prev) => [res.data, ...prev]);
    notify('Complaint submitted', payload.title, 'success');
    setSelectedComplaint(res.data);
  };

  const handleSelectComplaint = async (c: Complaint) => {
    setSelectedComplaint(c);
    try {
      const res = await complaintsApi.getById(requestConfig, c.id);
      setSelectedComplaint(res.data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && !isDemo) {
        handleUnauthorized();
        return;
      }
      if (!isDemo) {
        notify(
          'Could not refresh details',
          err instanceof Error ? err.message : 'Showing cached complaint data.',
          'info'
        );
      }
    }
  };

  const handleUpdate = async (id: string, payload: UpdateComplaintInput) => {
    try {
      const res = await complaintsApi.update(requestConfig, id, payload);
      setComplaints((prev) => prev.map((c) => (c.id === id ? res.data : c)));
      setSelectedComplaint((prev) => (prev?.id === id ? res.data : prev));
      notify('Update saved', res.data.title, 'success');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && !isDemo) {
        handleUnauthorized();
        return;
      }
      notify(
        'Could not update complaint',
        err instanceof Error ? err.message : 'Only wardens can update status.',
        'error'
      );
    }
  };

  const handleQuickStatus = (id: string, status: ComplaintStatus) => {
    void handleUpdate(id, { status });
  };

  const handleDelete = async (complaint: Complaint) => {
    try {
      await complaintsApi.remove(requestConfig, complaint.id);
      setComplaints((prev) => prev.filter((c) => c.id !== complaint.id));
      notify('Complaint removed', complaint.title, 'info');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && !isDemo) {
        handleUnauthorized();
        return;
      }
      notify(
        'Could not delete complaint',
        err instanceof Error ? err.message : 'Only open own complaints or wardens can delete.',
        'error'
      );
    }
  };

  const handleResetDemo = () => {
    resetMockStore();
    void fetchComplaints(requestConfig, filters);
    setSelectedComplaint(null);
    notify('Demo data reset', 'Restored sample complaints.', 'info');
  };

  if (!session && !isDemo) {
    return (
      <>
        <AuthView
          baseUrl={config.baseUrl}
          colorMode={colorMode}
          sessionNotice={sessionNotice}
          onToggleColorMode={() =>
            setColorMode((m) => (m === 'light' ? 'dark' : 'light'))
          }
          onAuthenticated={handleAuthenticated}
          onEnterDemo={handleEnterDemo}
          onUpdateBaseUrl={(url) => {
            const next = { ...config, baseUrl: url };
            setConfig(next);
            saveApiConfig(next);
          }}
        />
        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const openCount = complaints.filter((c) => c.status !== 'resolved').length;

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={(route) => {
          setActiveRoute(route);
          if (route === 'overview') {
            setFilters({ status: '', category: '', hostel_block: '' });
          }
        }}
        openCount={openCount}
        role={effectiveRole}
        user={isDemo ? null : session?.user ?? null}
        isDemo={isDemo}
        onRoleChange={handleRoleChange}
        onSignOut={handleSignOut}
        colorMode={colorMode}
        onToggleColorMode={() =>
          setColorMode((m) => (m === 'light' ? 'dark' : 'light'))
        }
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenNewModal={() => setNewModalOpen(true)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeRoute={activeRoute}
          role={effectiveRole}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (q && activeRoute !== 'complaints') setActiveRoute('complaints');
          }}
          isDemo={isDemo}
          loading={loading}
          onRefresh={() => void fetchComplaints(requestConfig, filters)}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenNewModal={() => setNewModalOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-6 sm:px-6 sm:py-7">
          {activeRoute === 'overview' && (
            <OverviewView
              complaints={complaints}
              role={effectiveRole}
              displayName={
                isDemo
                  ? effectiveRole === 'warden'
                    ? 'Warden'
                    : 'Student'
                  : session?.user.name.split(' ')[0] ?? ''
              }
              colorMode={colorMode}
              onNavigate={setActiveRoute}
              onOpenNewModal={() => setNewModalOpen(true)}
              onSelectComplaint={(c) => void handleSelectComplaint(c)}
              onFilterComplaints={(next) => {
                setFilters({ status: '', category: '', hostel_block: '', ...next });
                setActiveRoute('complaints');
              }}
            />
          )}

          {activeRoute === 'complaints' && (
            <ComplaintsView
              complaints={complaints}
              filters={filters}
              onFiltersChange={setFilters}
              searchQuery={searchQuery}
              role={effectiveRole}
              userId={effectiveUserId}
              loading={loading}
              onSelectComplaint={(c) => void handleSelectComplaint(c)}
              onDeleteComplaint={(c) => void handleDelete(c)}
              onUpdateStatus={handleQuickStatus}
              onOpenNewModal={() => setNewModalOpen(true)}
              onNotify={notify}
            />
          )}

          {activeRoute === 'analytics' && (
            <AnalyticsView complaints={complaints} colorMode={colorMode} />
          )}
        </main>
      </div>

      <NewComplaintModal
        open={newModalOpen}
        defaultBlock={session?.user.hostel_block || 'A'}
        defaultRoom={session?.user.room_number || ''}
        onClose={() => setNewModalOpen(false)}
        onSubmit={handleCreate}
      />

      <ComplaintDetailDrawer
        complaint={selectedComplaint}
        role={effectiveRole}
        userId={effectiveUserId}
        onClose={() => setSelectedComplaint(null)}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />

      <ApiSettingsModal
        key={settingsOpen ? 'open' : 'closed'}
        open={settingsOpen}
        config={config}
        isDemo={isDemo}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveConfig}
        onResetDemoData={handleResetDemo}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
