const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

const SALT_ROUNDS = 10;
const JWT_EXPIRES_IN = '1d';
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;
const MAX_HOSTEL_BLOCK_LENGTH = 50;
const MAX_ROOM_NUMBER_LENGTH = 20;

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

let dummyHashPromise = null;

function getDummyHash() {
  if (!dummyHashPromise) {
    dummyHashPromise = bcrypt.hash(
      crypto.randomBytes(16).toString('hex'),
      SALT_ROUNDS
    );
  }
  return dummyHashPromise;
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    const err = new Error('JWT_SECRET is not configured');
    err.statusCode = 500;
    throw err;
  }
  return secret;
}

function validateRegisterInput(body) {
  const baseValidation = User.validateRegister(body);
  if (!baseValidation.valid) {
    return baseValidation;
  }

  const { name, email, password, hostel_block, room_number } =
    baseValidation.data;
  const errors = [];

  if (name.length > MAX_NAME_LENGTH) {
    errors.push(`name must be at most ${MAX_NAME_LENGTH} characters`);
  }
  if (email.length > MAX_EMAIL_LENGTH) {
    errors.push(`email must be at most ${MAX_EMAIL_LENGTH} characters`);
  }
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    errors.push(
      `password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters`
    );
  }
  if (hostel_block.length > MAX_HOSTEL_BLOCK_LENGTH) {
    errors.push(
      `hostel_block must be at most ${MAX_HOSTEL_BLOCK_LENGTH} characters`
    );
  }
  if (room_number.length > MAX_ROOM_NUMBER_LENGTH) {
    errors.push(
      `room_number must be at most ${MAX_ROOM_NUMBER_LENGTH} characters`
    );
  }

  if (errors.length > 0) {
    return { valid: false, message: errors.join('; ') };
  }

  return {
    valid: true,
    data: { name, email, password, hostel_block, room_number },
  };
}

function validateLoginInput(body) {
  const baseValidation = User.validateLogin(body);
  if (!baseValidation.valid) {
    return baseValidation;
  }

  const { email, password } = baseValidation.data;
  if (email.length > MAX_EMAIL_LENGTH) {
    return {
      valid: false,
      message: 'Valid email and password are required',
    };
  }

  return {
    valid: true,
    data: { email, password },
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const validation = validateRegisterInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const { name, email, password, hostel_block, room_number } =
      validation.data;

    const existing = await User.findByEmail(email);
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Email is already registered',
      });
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    // Self-registration always creates a student; any client-supplied role is ignored.
    const createdUser = await User.create({
      name,
      email,
      password_hash,
      role: 'student',
      hostel_block,
      room_number,
    });

    return res.status(201).json({
      success: true,
      data: {
        user: User.sanitize(createdUser),
      },
    });
  } catch (err) {
    if (err && err.code === '23505') {
      return res.status(400).json({
        success: false,
        message: 'Email is already registered',
      });
    }
    if (err && (err.code === '22P02' || err.code === '23514')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid registration data',
      });
    }
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const validation = validateLoginInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const { email, password } = validation.data;
    const user = await User.findByEmail(email, { includePassword: true });

    if (!user || !user.password_hash) {
      await bcrypt.compare(password, await getDummyHash());
      return res.status(401).json({
        success: false,
        message: INVALID_CREDENTIALS_MESSAGE,
      });
    }

    if (
      password.length > MAX_PASSWORD_LENGTH ||
      Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_LENGTH
    ) {
      return res.status(401).json({
        success: false,
        message: INVALID_CREDENTIALS_MESSAGE,
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: INVALID_CREDENTIALS_MESSAGE,
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      getJwtSecret(),
      { algorithm: 'HS256', expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      success: true,
      data: {
        token,
        user: User.sanitize(user),
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
