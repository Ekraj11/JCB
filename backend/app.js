const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const mongoose = require('mongoose');
const { env } = require('./config/env');
const { connectDB } = require('./config/db');
const AppError = require('./utils/AppError');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Trust first reverse proxy (Render, Railway, Vercel, Nginx) for accurate IP & secure cookies
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: env.clientUrl.split(',').map((origin) => origin.trim()),
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'CatalogVault Product Catalog & Image Management API',
    status: 'running',
    health: '/api/health',
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    dbReady: mongoose.connection.readyState === 1,
    timestamp: new Date().toISOString(),
  });
});

// Ensure MongoDB connection in serverless environments (e.g. Vercel) before API routes execute
app.use('/api', async (req, res, next) => {
  if (mongoose.connection.readyState === 1) {
    return next();
  }
  if (env.nodeEnv === 'production' && !process.env.MONGODB_URI) {
    return next(
      new AppError('Server configuration error: MONGODB_URI environment variable is missing.', 503)
    );
  }
  if (!env.jwtSecret) {
    return next(
      new AppError('Server configuration error: JWT_SECRET environment variable is missing.', 503)
    );
  }
  try {
    await connectDB(env.mongodbUri);
    return next();
  } catch (err) {
    return next(new AppError(`Database connection failed: ${err.message}`, 503));
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
