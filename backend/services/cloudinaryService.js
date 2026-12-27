const path = require('path');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');

function ensureCloudinaryReady() {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      'Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in your environment variables.',
      503
    );
  }
}

function sanitizeBaseName(originalName) {
  const parsed = path.parse(originalName || 'image');
  return (
    parsed.name
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .slice(0, 60) || 'image'
  );
}

function uploadBufferToCloudinary(file, folderSuffix = 'products') {
  ensureCloudinaryReady();

  return new Promise((resolve, reject) => {
    const folder = `${env.cloudinary.folder}/${folderSuffix}`;
    const publicIdPrefix = sanitizeBaseName(file.originalname);

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: `${publicIdPrefix}_${Date.now()}_${Math.round(Math.random() * 1e6)}`,
        resource_type: 'image',
        // Preserve original resolution and quality without server-side compression
        quality: 100,
        use_filename: true,
      },
      (error, result) => {
        if (error) {
          return reject(
            new AppError(`Cloudinary upload failed for "${file.originalname}": ${error.message}`, 502)
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          originalFilename: file.originalname,
          size: result.bytes || file.size || 0,
          format: result.format || path.extname(file.originalname).replace('.', '').toLowerCase(),
          width: result.width || null,
          height: result.height || null,
          uploadedAt: new Date(),
        });
      }
    );

    stream.end(file.buffer);
  });
}

async function uploadMultipleImages(files = [], folderSuffix = 'products') {
  if (!files.length) return [];
  ensureCloudinaryReady();

  const uploaded = [];
  try {
    for (const file of files) {
      const result = await uploadBufferToCloudinary(file, folderSuffix);
      uploaded.push(result);
    }
    return uploaded;
  } catch (error) {
    // Rollback any partial uploads in this batch
    if (uploaded.length > 0) {
      await deleteManyImages(uploaded.map((img) => img.publicId)).catch(() => {});
    }
    throw error;
  }
}

async function deleteImage(publicId) {
  if (!publicId) return null;
  ensureCloudinaryReady();
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    invalidate: true,
  });
  return result;
}

async function deleteManyImages(publicIds = []) {
  const validIds = publicIds.filter(Boolean);
  if (!validIds.length) return [];
  ensureCloudinaryReady();

  const results = await Promise.allSettled(validIds.map((id) => deleteImage(id)));
  return results;
}

module.exports = {
  uploadBufferToCloudinary,
  uploadMultipleImages,
  deleteImage,
  deleteManyImages,
  isCloudinaryConfigured,
};
