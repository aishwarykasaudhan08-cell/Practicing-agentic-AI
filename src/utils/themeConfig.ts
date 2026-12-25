import type {
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
} from '../types/complaint';

export const HOSTEL_BLOCKS = ['A', 'B', 'C', 'D'] as const;

export const HOSTEL_SUGGESTIONS = [
  'A',
  'B',
  'C',
  'D',
  'Raman Bhawan',
  'Subhash Bhawan',
  'Visveswaraya Bhawan',
  'Tagore Bhawan',
  'Ambedkar Bhawan',
  'Tilak Bhawan',
  'Ramanujam Bhawan',
  'Saraswati Bhawan',
  'Sarojani Bhawan',
  'Kalpna Chawala Bhawan',
  'Kasturaba Bhawan',
] as const;

export function buildBlockOptions(extraValues: (string | undefined)[] = []): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const val of [...HOSTEL_BLOCKS, ...extraValues]) {
    const trimmed = typeof val === 'string' ? val.trim() : '';
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }
  return result;
}

export function formatBlockLabel(block: string): string {
  const trimmed = (block || '').trim();
  if (!trimmed) return 'Unknown block';
  if (/block|bhawan|hostel/i.test(trimmed)) return trimmed;
  return `Block ${trimmed}`;
}

export const CATEGORY_OPTIONS: ComplaintCategory[] = [
  'electrical',
  'plumbing',
  'cleaning',
  'internet',
  'other',
];

export const STATUS_OPTIONS: ComplaintStatus[] = [
  'open',
  'in_progress',
  'resolved',
];

/** Strict backend transition order: open -> in_progress -> resolved (no skip/reverse). */
export const ALLOWED_STATUS_CHOICES: Record<ComplaintStatus, ComplaintStatus[]> = {
  open: ['open', 'in_progress'],
  in_progress: ['in_progress', 'resolved'],
  resolved: ['resolved'],
};

export const CATEGORY_META: Record<
  ComplaintCategory,
  { label: string; dot: string; chartColor: string }
> = {
  electrical: { label: 'Electrical', dot: '#b45309', chartColor: '#b45309' },
  plumbing: { label: 'Plumbing', dot: '#1d4ed8', chartColor: '#2c5d8f' },
  cleaning: { label: 'Cleaning', dot: '#15803d', chartColor: '#1d4d3e' },
  internet: { label: 'Internet', dot: '#4338ca', chartColor: '#4c567a' },
  other: { label: 'Other', dot: '#57534e', chartColor: '#7c7870' },
};

export const STATUS_META: Record<
  ComplaintStatus,
  { label: string; dot: string; bg: string; text: string; step: number }
> = {
  open: {
    label: 'Open',
    dot: '#d97706',
    bg: 'rgba(217, 119, 6, 0.1)',
    text: '#92400e',
    step: 1,
  },
  in_progress: {
    label: 'In Progress',
    dot: '#2563eb',
    bg: 'rgba(37, 99, 235, 0.1)',
    text: '#1e40af',
    step: 2,
  },
  resolved: {
    label: 'Resolved',
    dot: '#16a34a',
    bg: 'rgba(22, 163, 74, 0.1)',
    text: '#166534',
    step: 3,
  },
};

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '1d ago';
  if (days < 14) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function shortId(id: string): string {
  if (id.length <= 8) return id;
  return id.slice(0, 8);
}

export function exportComplaintsToCsv(items: Complaint[]): void {
  const headers = [
    'id',
    'title',
    'description',
    'category',
    'hostel_block',
    'room_number',
    'status',
    'student_id',
    'warden_note',
    'created_at',
    'updated_at',
  ];

  const escape = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = items.map((c) =>
    [
      c.id,
      c.title,
      c.description,
      c.category,
      c.hostel_block,
      c.room_number,
      c.status,
      c.student_id,
      c.warden_note,
      c.created_at,
      c.updated_at,
    ]
      .map(escape)
      .join(',')
  );

  const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hostel-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
