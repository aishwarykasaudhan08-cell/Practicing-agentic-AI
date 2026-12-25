import { DEMO_COMPLAINTS } from '../data/seedData';
import type {
  ApiConfig,
  AuthSession,
  AuthUser,
  ColorMode,
  Complaint,
  ComplaintFilters,
  ComplaintStatus,
  CreateComplaintInput,
  HealthCheckResult,
  LoginInput,
  RegisterInput,
  UpdateComplaintInput,
} from '../types/complaint';
import { ALLOWED_STATUS_CHOICES } from '../utils/themeConfig';

const CONFIG_KEY = 'dormdesk_api_config_v3';
const AUTH_SESSION_KEY = 'dormdesk_auth_session_v1';
const MOCK_STORE_KEY = 'dormdesk_mock_complaints_v2';
const COLOR_MODE_KEY = 'dormdesk_color_mode_v1';

const ENV_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '');

export const DEFAULT_API_CONFIG: ApiConfig = {
  baseUrl: ENV_BASE_URL || 'http://localhost:5000',
  authMode: 'bearer',
  devUserId: 'student-1',
  devRole: 'student',
  bearerToken: '',
  useMockFallback: false,
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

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
  const merged = { ...DEFAULT_API_CONFIG, ...saved };
  if (
    ENV_BASE_URL &&
    ENV_BASE_URL !== 'http://localhost:5000' &&
    (!saved.baseUrl || saved.baseUrl.replace(/\/+$/, '') === 'http://localhost:5000')
  ) {
    merged.baseUrl = ENV_BASE_URL;
  }
  return merged;
}

export function saveApiConfig(config: ApiConfig): void {
  localStorage.setItem(
    CONFIG_KEY,
    JSON.stringify({ ...config, baseUrl: config.baseUrl.replace(/\/+$/, '') })
  );
}

export function loadAuthSession(): AuthSession | null {
  const session = safeParse<AuthSession | null>(localStorage.getItem(AUTH_SESSION_KEY), null);
  if (!session || !session.token || !session.user?.id) return null;
  return session;
}

export function saveAuthSession(session: AuthSession): void {
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

export function clearAuthSession(): void {
  localStorage.removeItem(AUTH_SESSION_KEY);
}

export function loadColorMode(): ColorMode {
  return localStorage.getItem(COLOR_MODE_KEY) === 'dark' ? 'dark' : 'light';
}

export function saveColorMode(mode: ColorMode): void {
  localStorage.setItem(COLOR_MODE_KEY, mode);
}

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

async function unwrapResponse<T>(res: Response): Promise<T> {
  let body: ApiEnvelope<T> | T | null = null;
  try {
    body = (await res.json()) as ApiEnvelope<T> | T;
  } catch {
    if (!res.ok) throw new ApiError(`Request failed (${res.status})`, res.status);
    return undefined as T;
  }

  const envelope = body as ApiEnvelope<T>;
  if (!res.ok || envelope?.success === false) {
    throw new ApiError(
      envelope?.message || envelope?.error || `Request failed (${res.status})`,
      res.status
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
      if (config.devRole === 'student' && c.student_id !== config.devUserId) {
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

/** Real JWT authentication endpoints (/api/auth/register and /api/auth/login). */
export const authApi = {
  async register(baseUrl: string, input: RegisterInput): Promise<{ user: AuthUser }> {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return unwrapResponse<{ user: AuthUser }>(res);
  },

  async login(baseUrl: string, input: LoginInput): Promise<AuthSession> {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return unwrapResponse<AuthSession>(res);
  },
};

export const complaintsApi = {
  async healthCheck(baseUrl: string): Promise<HealthCheckResult> {
    const start = performance.now();
    const url = `${baseUrl.replace(/\/+$/, '')}/api/health`;
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, { signal: controller.signal });
      window.clearTimeout(timeout);
      const latencyMs = Math.round(performance.now() - start);
      const data = await unwrapResponse<{ status?: string; database?: string }>(res);
      const dbPart = data?.database ? ` · database ${data.database}` : '';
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
            : 'Could not reach server',
      };
    }
  },

  async create(
    config: ApiConfig,
    payload: CreateComplaintInput
  ): Promise<{ data: Complaint; source: 'live' | 'mock' }> {
    const descLen = payload.description.trim().length;
    if (descLen < 5 || descLen > 500) {
      throw new ApiError('Description must be between 5 and 500 characters.', 400);
    }

    if (config.useMockFallback) {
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

    const res = await fetch(`${config.baseUrl.replace(/\/+$/, '')}/api/complaints`, {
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
  },

  async list(
    config: ApiConfig,
    filters?: ComplaintFilters
  ): Promise<{ data: Complaint[]; source: 'live' | 'mock' }> {
    if (config.useMockFallback) {
      return {
        data: filterMock(loadMockStore(), config, filters),
        source: 'mock',
      };
    }

    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.category) params.set('category', filters.category);
    if (filters?.hostel_block) params.set('hostel_block', filters.hostel_block);
    const qs = params.toString();
    const url = `${config.baseUrl.replace(/\/+$/, '')}/api/complaints${qs ? `?${qs}` : ''}`;

    const res = await fetch(url, {
      method: 'GET',
      headers: buildHeaders(config),
    });
    const data = await unwrapResponse<Complaint[]>(res);
    return { data: Array.isArray(data) ? data : [], source: 'live' };
  },

  async getById(
    config: ApiConfig,
    id: string
  ): Promise<{ data: Complaint; source: 'live' | 'mock' }> {
    if (config.useMockFallback) {
      const found = loadMockStore().find((c) => c.id === id);
      if (!found) throw new ApiError('Complaint not found', 404);
      return { data: found, source: 'mock' };
    }

    const res = await fetch(
      `${config.baseUrl.replace(/\/+$/, '')}/api/complaints/${encodeURIComponent(id)}`,
      {
        method: 'GET',
        headers: buildHeaders(config),
      }
    );
    const data = await unwrapResponse<Complaint>(res);
    return { data, source: 'live' };
  },

  async update(
    config: ApiConfig,
    id: string,
    payload: UpdateComplaintInput
  ): Promise<{ data: Complaint; source: 'live' | 'mock' }> {
    if (config.useMockFallback) {
      const now = new Date().toISOString();
      const store = loadMockStore();
      const idx = store.findIndex((c) => c.id === id);
      if (idx === -1) throw new ApiError('Complaint not found', 404);
      const current = store[idx];

      if (payload.status && payload.status !== current.status) {
        const allowed = ALLOWED_STATUS_CHOICES[current.status];
        if (!allowed.includes(payload.status as ComplaintStatus)) {
          throw new ApiError(
            `Cannot move from ${current.status} directly to ${payload.status}.`,
            400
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

    const res = await fetch(
      `${config.baseUrl.replace(/\/+$/, '')}/api/complaints/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: buildHeaders(config),
        body: JSON.stringify(payload),
      }
    );
    const data = await unwrapResponse<Complaint>(res);
    return { data, source: 'live' };
  },

  async remove(
    config: ApiConfig,
    id: string
  ): Promise<{ id: string; source: 'live' | 'mock' }> {
    if (config.useMockFallback) {
      saveMockStore(loadMockStore().filter((c) => c.id !== id));
      return { id, source: 'mock' };
    }

    const res = await fetch(
      `${config.baseUrl.replace(/\/+$/, '')}/api/complaints/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: buildHeaders(config),
      }
    );
    const data = await unwrapResponse<{ id?: string }>(res);
    return { id: data?.id || id, source: 'live' };
  },
};
