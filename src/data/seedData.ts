import type { Complaint } from '../types/complaint';

const hrsAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

/**
 * Offline demo records mirroring the exact backend API response shape.
 * Shown only when the backend at BASE_URL is unreachable and demo fallback is enabled.
 */
export const DEMO_COMPLAINTS: Complaint[] = [
  {
    id: 'c8f1a2d0-4b21-4e7e-9c12-104a8f001001',
    title: 'Ceiling fan stopped spinning',
    description:
      'The ceiling fan in room 204 stopped turning on yesterday night. Regulator clicks normally but motor does not start.',
    category: 'electrical',
    hostel_block: 'A',
    room_number: '204',
    status: 'in_progress',
    student_id: 'student-1',
    warden_note: 'Electrician assigned. Capacitor replacement scheduled for 11:00 AM.',
    created_at: hrsAgo(6),
    updated_at: hrsAgo(1.5),
  },
  {
    id: 'c8f1a2d0-4b21-4e7e-9c12-104a8f001002',
    title: 'Wi-Fi access point offline on 3rd floor',
    description:
      'No internet access from the corridor router near rooms 305–312 since morning. Status LED is amber.',
    category: 'internet',
    hostel_block: 'B',
    room_number: '308',
    status: 'open',
    student_id: 'student-2',
    warden_note: '',
    created_at: hrsAgo(3.2),
    updated_at: hrsAgo(3.2),
  },
  {
    id: 'c8f1a2d0-4b21-4e7e-9c12-104a8f001003',
    title: 'Washbasin inlet tap leaking steadily',
    description:
      'Cold water valve drips continuously even when tightly shut, soaking the floor near the mirror.',
    category: 'plumbing',
    hostel_block: 'A',
    room_number: '112',
    status: 'open',
    student_id: 'student-1',
    warden_note: '',
    created_at: hrsAgo(9),
    updated_at: hrsAgo(9),
  },
  {
    id: 'c8f1a2d0-4b21-4e7e-9c12-104a8f001004',
    title: 'Corridor dustbins not cleared',
    description:
      'Both dry and wet bins near the east stairwell have been full since Thursday evening.',
    category: 'cleaning',
    hostel_block: 'C',
    room_number: '2F-East',
    status: 'resolved',
    student_id: 'student-3',
    warden_note: 'Housekeeping cleared bins and sanitized the landing.',
    created_at: hrsAgo(32),
    updated_at: hrsAgo(24),
  },
  {
    id: 'c8f1a2d0-4b21-4e7e-9c12-104a8f001005',
    title: 'Study chair bolt loose',
    description:
      'Backrest wobbles noticeably and one hex screw has fallen out of the frame.',
    category: 'other',
    hostel_block: 'D',
    room_number: '402',
    status: 'in_progress',
    student_id: 'student-4',
    warden_note: 'Carpenter round queued for afternoon slot.',
    created_at: hrsAgo(18),
    updated_at: hrsAgo(7),
  },
  {
    id: 'c8f1a2d0-4b21-4e7e-9c12-104a8f001006',
    title: 'Bathroom exhaust fan making rattling noise',
    description:
      'Loud metallic hum whenever the light switch turns on the exhaust fan.',
    category: 'electrical',
    hostel_block: 'B',
    room_number: '215',
    status: 'resolved',
    student_id: 'student-2',
    warden_note: 'Loose mounting screw tightened and blades cleaned.',
    created_at: hrsAgo(52),
    updated_at: hrsAgo(41),
  },
  {
    id: 'c8f1a2d0-4b21-4e7e-9c12-104a8f001007',
    title: 'Shower floor drain draining slowly',
    description:
      'Water collects around ankles within two minutes. Drain cover appears partially blocked.',
    category: 'plumbing',
    hostel_block: 'C',
    room_number: '104',
    status: 'resolved',
    student_id: 'student-5',
    warden_note: 'Cleared debris trap and flushed line.',
    created_at: hrsAgo(68),
    updated_at: hrsAgo(59),
  },
  {
    id: 'c8f1a2d0-4b21-4e7e-9c12-104a8f001008',
    title: 'LAN wall port has no link light',
    description:
      'Ethernet cable tested working on neighbour desk; port #2 shows no connection.',
    category: 'internet',
    hostel_block: 'A',
    room_number: '310',
    status: 'open',
    student_id: 'student-1',
    warden_note: '',
    created_at: hrsAgo(14),
    updated_at: hrsAgo(14),
  },
  {
    id: 'c8f1a2d0-4b21-4e7e-9c12-104a8f001009',
    title: 'Window latch stuck open',
    description:
      'Metal bolt will not slide into the upper socket; lets wind and insects in at night.',
    category: 'other',
    hostel_block: 'D',
    room_number: '109',
    status: 'open',
    student_id: 'student-4',
    warden_note: '',
    created_at: hrsAgo(22),
    updated_at: hrsAgo(22),
  },
  {
    id: 'c8f1a2d0-4b21-4e7e-9c12-104a8f001010',
    title: 'Washroom floor needs deep cleaning',
    description:
      'Soap residue near common shower stalls makes tiles slippery.',
    category: 'cleaning',
    hostel_block: 'B',
    room_number: '1F-West',
    status: 'resolved',
    student_id: 'student-2',
    warden_note: 'Completed scrubbing and disinfectant wash.',
    created_at: hrsAgo(86),
    updated_at: hrsAgo(77),
  },
];
