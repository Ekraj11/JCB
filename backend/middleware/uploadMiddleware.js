const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB per image
const MAX_FILES_PER_REQUEST = 20;

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      new AppError(
        `Unsupported file "${file.originalname}". Only JPG, JPEG, PNG, and WEBP images are allowed.`,
        400
      )
    );
  }
  cb(null, true);
}

const uploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES_PER_REQUEST,
  },
});

function handleImageUpload(req, res, next) {
  uploader.array('images', MAX_FILES_PER_REQUEST)(req, res, (err) => {
    if (!err) {
      return next();
    }
    if (err instanceof AppError) {
      return next(err);
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('Each image must be 15 MB or smaller.', 400));
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return next(
          new AppError(`You can upload at most ${MAX_FILES_PER_REQUEST} images at a time.`, 400)
        );
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(new AppError('Unexpected file field. Use "images" for image uploads.', 400));
      }
      return next(new AppError(`Upload error: ${err.message}`, 400));
    }
    return next(err);
  });
}

module.exports = {
  handleImageUpload,
  ALLOWED_MIME_TYPES,
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE_BYTES,
  MAX_FILES_PER_REQUEST,
};
