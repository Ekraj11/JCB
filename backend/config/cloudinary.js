const { v2: cloudinary } = require('cloudinary');
const { env } = require('./env');

function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  return Boolean(
    cloudName &&
      apiKey &&
      apiSecret &&
      cloudName !== 'your_cloud_name' &&
      apiKey !== 'your_api_key' &&
      apiSecret !== 'your_api_secret'
  );
}

function configureCloudinary() {
  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
  }
  return cloudinary;
}

configureCloudinary();

module.exports = {
  cloudinary,
  configureCloudinary,
  isCloudinaryConfigured,
};
