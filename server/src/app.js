const express = require('express');
const cors = require('cors');
const supabase = require('../config/supabase');
const authRoutes = require('./routes/auth');
const complaintRoutes = require('./routes/complaints');

const app = express();

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',')
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  : [];
const localhostOriginRegex = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    if (
      process.env.NODE_ENV === 'development' &&
      localhostOriginRegex.test(origin)
    ) {
      return callback(null, true);
    }
    return callback(null, false);
  },
};

app.use(cors(corsOptions));
app.use(express.json());

app.get('/api/health', async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('complaints')
      .select('id')
      .limit(1);

    if (error) {
      return next(error);
    }

    return res.status(200).json({
      success: true,
      data: { status: 'ok', database: 'connected' },
    });
  } catch (err) {
    return next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Error handler (never expose stack traces to clients)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON body',
    });
  }

  const statusCode =
    err && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const message =
    statusCode < 500 && err && err.message
      ? err.message
      : 'Internal server error';

  console.error(err && err.message ? err.message : err);

  return res.status(statusCode).json({
    success: false,
    message,
  });
});

module.exports = app;
