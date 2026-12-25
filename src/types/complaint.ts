export type ComplaintCategory =
  | 'electrical'
  | 'plumbing'
  | 'cleaning'
  | 'internet'
  | 'other';

export type ComplaintStatus = 'open' | 'in_progress' | 'resolved';

export type UserRole = 'student' | 'warden';

export type ColorMode = 'light' | 'dark';

export type AuthMode = 'dev' | 'bearer';

/** Authenticated user object returned by /api/auth/register and /api/auth/login. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  hostel_block: string;
  room_number: string;
  created_at?: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  hostel_block?: string;
  room_number?: string;
}

/**
 * Exact complaint object returned by the Hostel Complaint Tracker backend API.
 */
export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  hostel_block: string;
  room_number: string;
  status: ComplaintStatus;
  student_id: string;
  warden_note: string;
  created_at: string;
  updated_at: string;
}

export interface CreateComplaintInput {
  title: string;
  description: string;
  category: ComplaintCategory;
  hostel_block: string;
  room_number: string;
}

export interface UpdateComplaintInput {
  status?: ComplaintStatus;
  warden_note?: string;
}

export interface ComplaintFilters {
  status?: ComplaintStatus | '';
  category?: ComplaintCategory | '';
  hostel_block?: string;
}

export interface ApiConfig {
  baseUrl: string;
  authMode: AuthMode;
  devUserId: string;
  devRole: UserRole;
  bearerToken: string;
  useMockFallback: boolean;
}

export interface HealthCheckResult {
  ok: boolean;
  status: number;
  latencyMs: number;
  message: string;
}

export type ActiveRoute = 'overview' | 'complaints' | 'analytics';
