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
