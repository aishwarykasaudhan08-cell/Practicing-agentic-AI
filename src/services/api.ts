import { DEMO_COMPLAINTS } from '../data/seedData';
import type {
  ApiConfig,
  ColorMode,
  Complaint,
  ComplaintFilters,
  ComplaintStatus,
  CreateComplaintInput,
  HealthCheckResult,
  UpdateComplaintInput,
} from '../types/complaint';
import { ALLOWED_STATUS_CHOICES } from '../utils/themeConfig';

const CONFIG_KEY = 'dormdesk_api_config_v2';
const MOCK_STORE_KEY = 'dormdesk_mock_complaints_v2';
const COLOR_MODE_KEY = 'dormdesk_color_mode_v1';

const ENV_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '');

export const DEFAULT_API_CONFIG: ApiConfig = {
  baseUrl: ENV_BASE_URL || 'http://localhost:5000',
  authMode: 'dev',
  devUserId: 'student-1',
  devRole: 'student',
  bearerToken: '',
  useMockFallback: true,
};

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadApiConfig(): ApiConfig {
  const saved = safeParse<Partial<ApiConfig>>(localStorage.getItem(CONFIG_KEY), {});
  return { ...DEFAULT_API_CONFIG, ...saved };
}

export function saveApiConfig(config: ApiConfig): void {
  localStorage.setItem(
    CONFIG_KEY,
    JSON.stringify({ ...config, baseUrl: config.baseUrl.replace(/\/+$/, '') })
  );
}

export function loadColorMode(): ColorMode {
  return localStorage.getItem(COLOR_MODE_KEY) === 'dark' ? 'dark' : 'light';
}

export function saveColorMode(mode: ColorMode): void {
  localStorage.setItem(COLOR_MODE_KEY, mode);
}

/**
 * Auth headers aligned with the deployed backend branch:
 * - Local dev: x-user-id + x-user-role ('student' | 'warden')
 * - After JWT merge: Authorization: Bearer <jwt_token>
 */
function buildHeaders(config: ApiConfig): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.authMode === 'bearer' && config.bearerToken.trim()) {
    headers.Authorization = `Bearer ${config.bearerToken.trim()}`;
  } else {
    headers['x-user-id'] = config.devUserId.trim() || 'student-1';
    headers['x-user-role'] = config.devRole;
  }
  return headers;
}

/** Unwraps `{ success: true, data }` envelopes and throws on `{ success: false, message }`. */
async function unwrapResponse<T>(res: Response): Promise<T> {
  let body: ApiEnvelope<T> | T | null = null;
  try {
    body = (await res.json()) as ApiEnvelope<T> | T;
  } catch {
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return undefined as T;
  }

  const envelope = body as ApiEnvelope<T>;
  if (!res.ok || envelope?.success === false) {
    throw new Error(
      envelope?.message || envelope?.error || `Request failed (${res.status})`
    );
  }

  if (envelope && typeof envelope === 'object' && 'success' in envelope && 'data' in envelope) {
    return envelope.data as T;
  }
  return body as T;
}

function loadMockStore(): Complaint[] {
  return safeParse<Complaint[]>(localStorage.getItem(MOCK_STORE_KEY), DEMO_COMPLAINTS);
}

function saveMockStore(items: Complaint[]): void {
  localStorage.setItem(MOCK_STORE_KEY, JSON.stringify(items));
}

export function resetMockStore(): Complaint[] {
  localStorage.removeItem(MOCK_STORE_KEY);
  return DEMO_COMPLAINTS;
}

function filterMock(items: Complaint[], config: ApiConfig, filters?: ComplaintFilters): Complaint[] {
  return items
    .filter((c) => {
      if (config.devRole === 'student' && config.authMode === 'dev' && c.student_id !== config.devUserId) {
        return false;
      }
      if (filters?.status && c.status !== filters.status) return false;
      if (filters?.category && c.category !== filters.category) return false;
      if (filters?.hostel_block && c.hostel_block !== filters.hostel_block) return false;
      return true;
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

/**
 * API client implementing all 6 Hostel Complaint Tracker endpoints
 * matching the `{ success, data }` / `{ success: false, message }` envelope.
 */
export const complaintsApi = {
  /** 1. GET /api/health -> { status: "ok", database: "connected" } */
  async healthCheck(config: ApiConfig): Promise<HealthCheckResult> {
    const start = performance.now();
    const url = `${config.baseUrl.replace(/\/+$/, '')}/api/health`;
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, { signal: controller.signal });
      window.clearTimeout(timeout);
      const latencyMs = Math.round(performance.now() - start);
      const data = await unwrapResponse<{ status?: string; database?: string }>(res);
      const dbPart = data?.database ? ` • database: ${data.database}` : '';
      return {
        ok: true,
        status: res.status,
        latencyMs,
        message: `${data?.status || 'ok'}${dbPart}`,
      };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        latencyMs: Math.round(performance.now() - start),
        message:
          err instanceof Error && err.name !== 'AbortError'
            ? err.message
            : 'Unreachable (CORS or server offline)',
      };
    }
  },

  /** 2. POST /api/complaints (Student) -> 201 created complaint */
  async create(
    config: ApiConfig,
    payload: CreateComplaintInput
  ): Promise<{ data: Complaint; source: 'live' | 'mock' }> {
    // Client-side validation matching backend rules (5-500 chars)
    const descLen = payload.description.trim().length;
    if (descLen < 5 || descLen > 500) {
      throw new Error('Description must be between 5 and 500 characters.');
    }

    const url = `${config.baseUrl.replace(/\/+$/, '')}/api/complaints`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: buildHeaders(config),
        body: JSON.stringify({
          title: payload.title,
          description: payload.description,
          category: payload.category,
          hostel_block: payload.hostel_block,
          room_number: payload.room_number,
        }),
      });
      const data = await unwrapResponse<Complaint>(res);
      return { data, source: 'live' };
    } catch (err) {
      if (!config.useMockFallback) throw err;
      const now = new Date().toISOString();
      const created: Complaint = {
        id: generateUuid(),
        title: payload.title,
        description: payload.description,
        category: payload.category,
        hostel_block: payload.hostel_block,
        room_number: payload.room_number,
        status: 'open',
        student_id: config.devUserId || 'student-1',
        warden_note: '',
        created_at: now,
        updated_at: now,
      };
      saveMockStore([created, ...loadMockStore()]);
      return { data: created, source: 'mock' };
    }
  },

  /** 3. GET /api/complaints?status=&category=&hostel_block= */
  async list(
    config: ApiConfig,
    filters?: ComplaintFilters
  ): Promise<{ data: Complaint[]; source: 'live' | 'mock' }> {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.category) params.set('category', filters.category);
    if (filters?.hostel_block) params.set('hostel_block', filters.hostel_block);
    const qs = params.toString();
    const url = `${config.baseUrl.replace(/\/+$/, '')}/api/complaints${qs ? `?${qs}` : ''}`;

    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: buildHeaders(config),
      });
      const data = await unwrapResponse<Complaint[]>(res);
      return { data: Array.isArray(data) ? data : [], source: 'live' };
    } catch (err) {
      if (!config.useMockFallback) throw err;
      return {
        data: filterMock(loadMockStore(), config, filters),
        source: 'mock',
      };
    }
  },

  /** 4. GET /api/complaints/:id */
  async getById(
    config: ApiConfig,
    id: string
  ): Promise<{ data: Complaint; source: 'live' | 'mock' }> {
    const url = `${config.baseUrl.replace(/\/+$/, '')}/api/complaints/${encodeURIComponent(id)}`;
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: buildHeaders(config),
      });
      const data = await unwrapResponse<Complaint>(res);
      return { data, source: 'live' };
    } catch (err) {
      if (!config.useMockFallback) throw err;
      const found = loadMockStore().find((c) => c.id === id);
      if (!found) throw new Error('Complaint not found');
      return { data: found, source: 'mock' };
    }
  },

  /** 5. PATCH /api/complaints/:id (Warden only; strict open -> in_progress -> resolved) */
  async update(
    config: ApiConfig,
    id: string,
    payload: UpdateComplaintInput
  ): Promise<{ data: Complaint; source: 'live' | 'mock' }> {
    const url = `${config.baseUrl.replace(/\/+$/, '')}/api/complaints/${encodeURIComponent(id)}`;
    try {
      const res = await fetch(url, {
        method: 'PATCH',
        headers: buildHeaders(config),
        body: JSON.stringify(payload),
      });
      const data = await unwrapResponse<Complaint>(res);
      return { data, source: 'live' };
    } catch (err) {
      if (!config.useMockFallback) throw err;
      const now = new Date().toISOString();
      const store = loadMockStore();
      const idx = store.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error('Complaint not found');
      const current = store[idx];

      if (payload.status) {
        const allowed = ALLOWED_STATUS_CHOICES[current.status];
        if (!allowed.includes(payload.status as ComplaintStatus)) {
          throw new Error(
            `Invalid status transition: ${current.status} → ${payload.status}`
          );
        }
      }

      const updated: Complaint = {
        ...current,
        status: payload.status ?? current.status,
        warden_note:
          payload.warden_note !== undefined ? payload.warden_note : current.warden_note,
        updated_at: now,
      };
      store[idx] = updated;
      saveMockStore(store);
      return { data: updated, source: 'mock' };
    }
  },

  /** 6. DELETE /api/complaints/:id -> { id } */
  async remove(
    config: ApiConfig,
    id: string
  ): Promise<{ id: string; source: 'live' | 'mock' }> {
    const url = `${config.baseUrl.replace(/\/+$/, '')}/api/complaints/${encodeURIComponent(id)}`;
    try {
      const res = await fetch(url, {
        method: 'DELETE',
        headers: buildHeaders(config),
      });
      const data = await unwrapResponse<{ id?: string }>(res);
      return { id: data?.id || id, source: 'live' };
    } catch (err) {
      if (!config.useMockFallback) throw err;
      saveMockStore(loadMockStore().filter((c) => c.id !== id));
      return { id, source: 'mock' };
    }
  },
};
