import { useCallback, useEffect, useState } from 'react';
import {
  complaintsApi,
  loadApiConfig,
  loadColorMode,
  resetMockStore,
  saveApiConfig,
  saveColorMode,
} from '@/services/api';
import type {
  ActiveRoute,
  ApiConfig,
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
import { OverviewView } from '@/components/views/OverviewView';
import { ComplaintsView } from '@/components/views/ComplaintsView';
import { AnalyticsView } from '@/components/views/AnalyticsView';
import { NewComplaintModal } from '@/components/modals/NewComplaintModal';
import { ComplaintDetailDrawer } from '@/components/modals/ComplaintDetailDrawer';
import { ApiSettingsModal } from '@/components/modals/ApiSettingsModal';
import { ToastStack, type ToastMessage } from '@/components/ui/ToastStack';

export default function App() {
  const [config, setConfig] = useState<ApiConfig>(() => loadApiConfig());
  const [colorMode, setColorMode] = useState<ColorMode>(() => loadColorMode());
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [dataSource, setDataSource] = useState<'live' | 'mock'>('mock');
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorMode);
    saveColorMode(colorMode);
  }, [colorMode]);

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

  const fetchComplaints = useCallback(
    async (activeConfig: ApiConfig, activeFilters: ComplaintFilters) => {
      setLoading(true);
      try {
        const res = await complaintsApi.list(activeConfig, activeFilters);
        setComplaints(res.data);
        setDataSource(res.source);
      } catch (err) {
        notify(
          'Could not load complaints',
          err instanceof Error ? err.message : 'Check API URL and auth headers.',
          'error'
        );
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    fetchComplaints(config, filters);
  }, [config, filters, fetchComplaints]);

  const handleRoleChange = (nextRole: UserRole) => {
    const next: ApiConfig = {
      ...config,
      devRole: nextRole,
      devUserId: nextRole === 'warden' ? 'warden-1' : 'student-1',
    };
    setConfig(next);
    saveApiConfig(next);
    setSelectedComplaint(null);
    notify(
      `Switched to ${nextRole}`,
      nextRole === 'warden'
        ? 'Showing all blocks with PATCH / DELETE access.'
        : `Showing complaints for ${next.devUserId}.`,
      'info'
    );
  };

  const handleSaveConfig = (next: ApiConfig) => {
    const cleaned = { ...next, baseUrl: next.baseUrl.replace(/\/+$/, '') };
    setConfig(cleaned);
    saveApiConfig(cleaned);
    notify('API settings saved', `Base URL: ${cleaned.baseUrl}`, 'success');
  };

  const handleCreate = async (payload: CreateComplaintInput) => {
    const res = await complaintsApi.create(config, payload);
    setDataSource(res.source);
    setComplaints((prev) => [res.data, ...prev]);
    notify(
      'Complaint submitted',
      res.source === 'live'
        ? 'Saved to backend API.'
        : 'Saved locally in demo fallback mode.',
      'success'
    );
    setSelectedComplaint(res.data);
  };

  const handleSelectComplaint = async (c: Complaint) => {
    setSelectedComplaint(c);
    try {
      const res = await complaintsApi.getById(config, c.id);
      setSelectedComplaint(res.data);
      setDataSource(res.source);
    } catch {
      // Keep the already loaded row open if detail refetch fails
    }
  };

  const handleUpdate = async (id: string, payload: UpdateComplaintInput) => {
    try {
      const res = await complaintsApi.update(config, id, payload);
      setDataSource(res.source);
      setComplaints((prev) => prev.map((c) => (c.id === id ? res.data : c)));
      setSelectedComplaint((prev) => (prev?.id === id ? res.data : prev));
      notify('Complaint updated', `Status: ${res.data.status}`, 'success');
    } catch (err) {
      notify(
        'Update failed',
        err instanceof Error ? err.message : 'Warden access required.',
        'error'
      );
    }
  };

  const handleQuickStatus = (id: string, status: ComplaintStatus) => {
    void handleUpdate(id, { status });
  };

  const handleDelete = async (complaint: Complaint) => {
    try {
      const res = await complaintsApi.remove(config, complaint.id);
      setDataSource(res.source);
      setComplaints((prev) => prev.filter((c) => c.id !== complaint.id));
      notify('Complaint deleted', complaint.title, 'info');
    } catch (err) {
      notify(
        'Delete failed',
        err instanceof Error ? err.message : 'Only owner (while open) or warden can delete.',
        'error'
      );
    }
  };

  const handleResetDemo = () => {
    resetMockStore();
    void fetchComplaints(config, filters);
    setSelectedComplaint(null);
    notify('Demo data reset', 'Restored sample complaints.', 'info');
  };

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
        role={config.devRole}
        userId={config.devUserId}
        onRoleChange={handleRoleChange}
        colorMode={colorMode}
        onToggleColorMode={() =>
          setColorMode((m) => (m === 'light' ? 'dark' : 'light'))
        }
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenNewModal={() => setNewModalOpen(true)}
        dataSource={dataSource}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeRoute={activeRoute}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (q && activeRoute !== 'complaints') setActiveRoute('complaints');
          }}
          dataSource={dataSource}
          loading={loading}
          onRefresh={() => void fetchComplaints(config, filters)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenNewModal={() => setNewModalOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-6 sm:py-7">
          {activeRoute === 'overview' && (
            <OverviewView
              complaints={complaints}
              role={config.devRole}
              userId={config.devUserId}
              colorMode={colorMode}
              onNavigate={setActiveRoute}
              onOpenNewModal={() => setNewModalOpen(true)}
              onSelectComplaint={(c) => void handleSelectComplaint(c)}
              onFilterCategory={(cat) => {
                setFilters({ status: '', category: cat, hostel_block: '' });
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
              role={config.devRole}
              userId={config.devUserId}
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
        onClose={() => setNewModalOpen(false)}
        onSubmit={handleCreate}
      />

      <ComplaintDetailDrawer
        complaint={selectedComplaint}
        role={config.devRole}
        userId={config.devUserId}
        onClose={() => setSelectedComplaint(null)}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />

      <ApiSettingsModal
        key={settingsOpen ? 'open' : 'closed'}
        open={settingsOpen}
        config={config}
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
