export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
export const MAX_IMAGE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_UPLOAD_COUNT = 20;

export function validateImageFiles(fileList) {
  const files = Array.from(fileList || []);
  const validFiles = [];
  const errors = [];

  for (const file of files) {
    const ext = `.${(file.name.split('.').pop() || '').toLowerCase()}`;
    const isValidType =
      ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase()) ||
      ALLOWED_EXTENSIONS.includes(ext);

    if (!isValidType) {
      errors.push(`"${file.name}" is not a supported format (JPG, JPEG, PNG, WEBP).`);
      continue;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      errors.push(`"${file.name}" exceeds the 15 MB size limit.`);
      continue;
    }

    validFiles.push(file);
  }

  return { validFiles, errors };
}
