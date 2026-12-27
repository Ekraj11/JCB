const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { env } = require('../config/env');
const { isCloudinaryConfigured } = require('../config/cloudinary');
const { asyncHandler } = require('../middleware/authMiddleware');
const AppError = require('../utils/AppError');

function signToken(adminId) {
  return jwt.sign({ id: adminId, role: 'admin' }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function formatAdmin(admin) {
  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    lastLogin: admin.lastLogin,
    createdAt: admin.createdAt,
  };
}

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const admin = await Admin.findOne({ email: normalizedEmail }).select('+password');

  if (!admin || !(await admin.comparePassword(String(password)))) {
    throw new AppError('Invalid email or password', 401);
  }

  admin.lastLogin = new Date();
  await admin.save({ validateBeforeSave: false });

  const token = signToken(admin._id);
  res.cookie(env.cookieName, token, getCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    admin: formatAdmin(admin),
    cloudinaryConfigured: isCloudinaryConfigured(),
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    admin: formatAdmin(req.admin),
    cloudinaryConfigured: isCloudinaryConfigured(),
  });
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    path: '/',
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, currentPassword, newPassword } = req.body;
  const admin = await Admin.findById(req.admin._id).select('+password');

  if (!admin) {
    throw new AppError('Administrator not found', 404);
  }

  if (name !== undefined) {
    const trimmedName = String(name).trim();
    if (!trimmedName) {
      throw new AppError('Administrator name cannot be empty', 400);
    }
    admin.name = trimmedName;
  }

  if (newPassword !== undefined && newPassword !== '') {
    if (!currentPassword) {
      throw new AppError('Current password is required to set a new password', 400);
    }
    const isMatch = await admin.comparePassword(String(currentPassword));
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 401);
    }
    if (String(newPassword).length < 8) {
      throw new AppError('New password must be at least 8 characters long', 400);
    }
    admin.password = String(newPassword);
  }

  await admin.save();

  res.status(200).json({
    success: true,
    message: 'Account settings updated',
    admin: formatAdmin(admin),
  });
});

module.exports = { login, getMe, logout, updateProfile };
