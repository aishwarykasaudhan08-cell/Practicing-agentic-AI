const supabase = require('../../config/supabase');

const TABLE_NAME = 'users';
const ROLES = ['student', 'warden'];
const PUBLIC_COLUMNS =
  'id, name, email, role, hostel_block, room_number, created_at';
const AUTH_COLUMNS = `${PUBLIC_COLUMNS}, password_hash`;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function isValidEmail(email) {
  const normalized = normalizeEmail(email);
  return normalized.length > 0 && normalized.length <= 254 && EMAIL_REGEX.test(normalized);
}

function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

function sanitize(user) {
  if (!user || typeof user !== 'object') {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    hostel_block: user.hostel_block,
    room_number: user.room_number,
    created_at: user.created_at,
  };
}

function validateRegister(body) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = [];

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = normalizeEmail(input.email);
  const password = typeof input.password === 'string' ? input.password : '';
  const hostel_block =
    typeof input.hostel_block === 'string' ? input.hostel_block.trim() : '';
  const room_number =
    typeof input.room_number === 'string' ? input.room_number.trim() : '';

  if (!name) {
    errors.push('name is required');
  }
  if (!isValidEmail(email)) {
    errors.push('A valid email is required');
  }
  if (password.length < 8) {
    errors.push('password must be at least 8 characters');
  } else if (Buffer.byteLength(password, 'utf8') > 72) {
    errors.push('password must not exceed 72 bytes');
  }
  if (input.hostel_block !== undefined && typeof input.hostel_block !== 'string') {
    errors.push('hostel_block must be a string');
  }
  if (input.room_number !== undefined && typeof input.room_number !== 'string') {
    errors.push('room_number must be a string');
  }

  if (errors.length > 0) {
    return { valid: false, message: errors.join('; ') };
  }

  return {
    valid: true,
    data: {
      name,
      email,
      password,
      hostel_block,
      room_number,
    },
  };
}

function validateLogin(body) {
  const input = body && typeof body === 'object' ? body : {};
  const email = normalizeEmail(input.email);
  const password = typeof input.password === 'string' ? input.password : '';

  if (!isValidEmail(email) || !password) {
    return {
      valid: false,
      message: 'Valid email and password are required',
    };
  }

  return {
    valid: true,
    data: {
      email,
      password,
    },
  };
}

async function create({
  name,
  email,
  password_hash,
  role = 'student',
  hostel_block = '',
  room_number = '',
}) {
  if (!ROLES.includes(role)) {
    const err = new Error(`role must be one of: ${ROLES.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }

  const payload = {
    name: typeof name === 'string' ? name.trim() : '',
    email: normalizeEmail(email),
    password_hash,
    role,
    hostel_block: typeof hostel_block === 'string' ? hostel_block.trim() : '',
    room_number: typeof room_number === 'string' ? room_number.trim() : '',
  };

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert(payload)
    .select(PUBLIC_COLUMNS)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function findByEmail(email, { includePassword = false } = {}) {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    return null;
  }

  const columns = includePassword ? AUTH_COLUMNS : PUBLIC_COLUMNS;
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select(columns)
    .eq('email', normalized)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

async function findById(id, { includePassword = false } = {}) {
  if (!isValidUuid(id)) {
    return null;
  }

  const columns = includePassword ? AUTH_COLUMNS : PUBLIC_COLUMNS;
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select(columns)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

const User = {
  ROLES,
  PUBLIC_COLUMNS,
  normalizeEmail,
  isValidEmail,
  isValidUuid,
  sanitize,
  validateRegister,
  validateLogin,
  create,
  findByEmail,
  findById,
};

module.exports = User;
