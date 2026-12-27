const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

function validateObjectId(...paramNames) {
  return (req, res, next) => {
    for (const paramName of paramNames) {
      const value = req.params[paramName];
      if (value && !mongoose.Types.ObjectId.isValid(value)) {
        return next(new AppError(`Invalid ${paramName}: "${value}"`, 400));
      }
    }
    return next();
  };
}

function parseJsonField(value, fallback) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  if (typeof value !== 'string') {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function normalizeTags(rawTags) {
  if (rawTags === undefined || rawTags === null) return undefined;
  let parsed = rawTags;
  if (typeof rawTags === 'string') {
    const trimmed = rawTags.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      parsed = parseJsonField(trimmed, []);
    } else {
      parsed = trimmed.split(',');
    }
  }
  if (!Array.isArray(parsed)) return [];
  const unique = new Set(
    parsed
      .map((tag) => String(tag).trim())
      .filter(Boolean)
  );
  return Array.from(unique);
}

function normalizeSpecifications(rawSpecs) {
  if (rawSpecs === undefined || rawSpecs === null) return undefined;
  const parsed = typeof rawSpecs === 'string' ? parseJsonField(rawSpecs, []) : rawSpecs;
  if (!Array.isArray(parsed)) {
    throw new AppError('Specifications must be an array of key-value pairs', 400);
  }

  const cleaned = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    const key = String(item.key || '').trim();
    const value = String(item.value || '').trim();
    if (!key && !value) continue;
    if (!key || !value) {
      throw new AppError('Each specification must include both a field name and a value', 400);
    }
    cleaned.push({ key, value });
  }
  return cleaned;
}

module.exports = {
  validateObjectId,
  parseJsonField,
  normalizeTags,
  normalizeSpecifications,
};
