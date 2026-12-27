const app = require('./app');
const { env, validateRequiredEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const { isCloudinaryConfigured } = require('./config/cloudinary');

async function startServer() {
  validateRequiredEnv();
  await connectDB(env.mongodbUri);

  console.log('Connected to MongoDB');
  if (!isCloudinaryConfigured()) {
    console.warn(
      'Warning: Cloudinary credentials are not configured yet. Image upload endpoints will return 503 until CLOUDINARY_* environment variables are set.'
    );
  }

  app.listen(env.port, () => {
    console.log(`Product Catalog API running on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
