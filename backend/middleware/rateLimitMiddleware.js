const AppError = require('../utils/AppError');

/**
 * Creates a lightweight in-memory rate limiter middleware for auth endpoints.
 */
function createRateLimiter({ windowMs = 15 * 60 * 1000, maxAttempts = 15 } = {}) {
  const attempts = new Map();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of attempts.entries()) {
      if (entry.resetAt <= now) {
        attempts.delete(key);
      }
    }
  }, windowMs);

  // Allow process / test runner to exit cleanly without waiting on interval
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return function rateLimiter(req, res, next) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = attempts.get(ip);

    if (!record || record.resetAt <= now) {
      attempts.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= maxAttempts) {
      const retryAfterSeconds = Math.ceil((record.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return next(
        new AppError(
          `Too many login attempts. Please try again in ${Math.ceil(retryAfterSeconds / 60)} minute(s).`,
          429
        )
      );
    }

    record.count += 1;
    return next();
  };
}

const loginRateLimiter = createRateLimiter();

module.exports = { createRateLimiter, loginRateLimiter };
