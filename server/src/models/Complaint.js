const CATEGORIES = ['electrical', 'plumbing', 'cleaning', 'internet', 'other'];
const STATUSES = ['open', 'in_progress', 'resolved'];
const ALLOWED_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: [],
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateCreateComplaint(body) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = [];

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const description =
    typeof input.description === 'string' ? input.description.trim() : '';
  const category =
    typeof input.category === 'string' ? input.category.trim() : '';
  const hostel_block =
    typeof input.hostel_block === 'string' ? input.hostel_block.trim() : '';
  const room_number =
    typeof input.room_number === 'string' ? input.room_number.trim() : '';

  if (!isNonEmptyString(title)) {
    errors.push('title is required');
  }
  if (description.length < 5 || description.length > 500) {
    errors.push('description must be between 5 and 500 characters');
  }
  if (!CATEGORIES.includes(category)) {
    errors.push(`category must be one of: ${CATEGORIES.join(', ')}`);
  }
  if (!isNonEmptyString(hostel_block)) {
    errors.push('hostel_block is required');
  }
  if (!isNonEmptyString(room_number)) {
    errors.push('room_number is required');
  }

  if (errors.length > 0) {
    return { valid: false, message: errors.join('; ') };
  }

  return {
    valid: true,
    data: {
      title,
      description,
      category,
      hostel_block,
      room_number,
    },
  };
}

function validateUpdateComplaint(body) {
  const input = body && typeof body === 'object' ? body : {};
  const updates = {};

  if (input.status !== undefined) {
    if (typeof input.status !== 'string' || !STATUSES.includes(input.status)) {
      return {
        valid: false,
        message: `status must be one of: ${STATUSES.join(', ')}`,
      };
    }
    updates.status = input.status;
  }

  if (input.warden_note !== undefined) {
    if (typeof input.warden_note !== 'string') {
      return {
        valid: false,
        message: 'warden_note must be a string',
      };
    }
    updates.warden_note = input.warden_note.trim();
  }

  if (Object.keys(updates).length === 0) {
    return {
      valid: false,
      message: 'Provide status or warden_note to update',
    };
  }

  return { valid: true, data: updates };
}

function validateFilterQuery(query) {
  const input = query && typeof query === 'object' ? query : {};
  const filters = {};

  if (input.status !== undefined && input.status !== '') {
    if (typeof input.status !== 'string' || !STATUSES.includes(input.status)) {
      return {
        valid: false,
        message: `status filter must be one of: ${STATUSES.join(', ')}`,
      };
    }
    filters.status = input.status;
  }

  if (input.category !== undefined && input.category !== '') {
    if (
      typeof input.category !== 'string' ||
      !CATEGORIES.includes(input.category)
    ) {
      return {
        valid: false,
        message: `category filter must be one of: ${CATEGORIES.join(', ')}`,
      };
    }
    filters.category = input.category;
  }

  if (input.hostel_block !== undefined && input.hostel_block !== '') {
    if (typeof input.hostel_block !== 'string') {
      return {
        valid: false,
        message: 'hostel_block filter must be a string',
      };
    }
    filters.hostel_block = input.hostel_block.trim();
  }

  return { valid: true, data: filters };
}

function canTransitionStatus(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

module.exports = {
  CATEGORIES,
  STATUSES,
  ALLOWED_TRANSITIONS,
  isValidUuid,
  validateCreateComplaint,
  validateUpdateComplaint,
  validateFilterQuery,
  canTransitionStatus,
};
