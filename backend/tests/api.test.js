process.env.JWT_SECRET = 'test_jwt_secret_for_integration_suite';
process.env.NODE_ENV = 'test';
process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
process.env.CLOUDINARY_API_KEY = 'test-key';
process.env.CLOUDINARY_API_SECRET = 'test-secret';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

// Stub Cloudinary service before loading app/routes
const cloudinaryService = require('../services/cloudinaryService');
const deletedPublicIds = [];

cloudinaryService.uploadMultipleImages = async (files) => {
  return files.map((file, idx) => ({
    url: `https://res.cloudinary.com/test-cloud/image/upload/v1/mock_${Date.now()}_${idx}_${file.originalname}`,
    publicId: `product-catalog/mock_${Date.now()}_${idx}`,
    originalFilename: file.originalname,
    size: file.buffer.length,
    format: file.originalname.split('.').pop().toLowerCase(),
    width: 1200,
    height: 900,
    uploadedAt: new Date(),
  }));
};

cloudinaryService.deleteImage = async (publicId) => {
  deletedPublicIds.push(publicId);
  return { result: 'ok' };
};

cloudinaryService.deleteManyImages = async (publicIds = []) => {
  deletedPublicIds.push(...publicIds);
  return publicIds.map(() => ({ status: 'fulfilled', value: { result: 'ok' } }));
};

// Stub global fetch for image download & ZIP streaming tests
const originalFetch = global.fetch;
global.fetch = async (url) => {
  const bytes = Buffer.from(`MOCK_IMAGE_BINARY_FOR_${url}`);
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: {
      'content-type': 'image/png',
      'content-length': String(bytes.length),
    },
  });
};

const app = require('../app');
const Admin = require('../models/Admin');
const Category = require('../models/Category');
const Product = require('../models/Product');

let mongoServer;
let authAgent;

describe('Product Catalog & Image Management API', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  after(async () => {
    global.fetch = originalFetch;
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    deletedPublicIds.length = 0;
    await Promise.all([
      Admin.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
    ]);

    await Admin.create({
      name: 'Test Admin',
      email: 'admin@catalog.test',
      password: 'Password123!',
      role: 'admin',
    });

    authAgent = request.agent(app);
    const loginRes = await authAgent
      .post('/api/auth/login')
      .send({ email: 'admin@catalog.test', password: 'Password123!' });
    assert.equal(loginRes.status, 200);
  });

  it('returns service info on root route and health check', async () => {
    const rootRes = await request(app).get('/');
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.body.success, true);

    const healthRes = await request(app).get('/api/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.status, 'ok');
  });

  it('rejects unauthenticated requests to protected endpoints', async () => {
    const res = await request(app).get('/api/products');
    assert.equal(res.status, 401);

    const catRes = await request(app).get('/api/categories');
    assert.equal(catRes.status, 401);

    const dashRes = await request(app).get('/api/dashboard/stats');
    assert.equal(dashRes.status, 401);
  });

  it('supports admin auth lifecycle: me, profile update, logout', async () => {
    const meRes = await authAgent.get('/api/auth/me');
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.admin.email, 'admin@catalog.test');

    const updateRes = await authAgent.put('/api/auth/profile').send({
      name: 'Updated Admin Name',
      currentPassword: 'Password123!',
      newPassword: 'NewPassword456!',
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.admin.name, 'Updated Admin Name');

    const logoutRes = await authAgent.post('/api/auth/logout');
    assert.equal(logoutRes.status, 200);

    const afterLogout = await authAgent.get('/api/auth/me');
    assert.equal(afterLogout.status, 401);
  });

  it('manages categories and blocks deletion when in use', async () => {
    const createRes = await authAgent
      .post('/api/categories')
      .send({ name: 'Leather Goods', description: 'Bags and accessories' });
    assert.equal(createRes.status, 201);
    const categoryId = createRes.body.category._id;

    // Assign a product to the category
    const prodRes = await authAgent.post('/api/products').send({
      name: 'Messenger Bag',
      category: categoryId,
    });
    assert.equal(prodRes.status, 201);

    // Attempt delete while in use
    const blockedDelete = await authAgent.delete(`/api/categories/${categoryId}`);
    assert.equal(blockedDelete.status, 400);

    // Update category
    const updateRes = await authAgent
      .put(`/api/categories/${categoryId}`)
      .send({ name: 'Premium Leather Goods' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.category.name, 'Premium Leather Goods');
    assert.equal(updateRes.body.category.productCount, 1);

    // Remove product then delete category
    await authAgent.delete(`/api/products/${prodRes.body.product._id}`);
    const deleteRes = await authAgent.delete(`/api/categories/${categoryId}`);
    assert.equal(deleteRes.status, 200);
  });

  it('creates products with multiple images, specs, searches, downloads ZIP, and deletes cleanly', async () => {
    const catRes = await authAgent.post('/api/categories').send({ name: 'Audio' });
    const categoryId = catRes.body.category._id;

    const specs = JSON.stringify([
      { key: 'Driver Size', value: '40mm' },
      { key: 'Battery Life', value: '30 Hours' },
    ]);

    const createRes = await authAgent
      .post('/api/products')
      .field('name', 'Studio Wireless Headphones')
      .field('sku', 'AUD-HD-100')
      .field('brand', 'SoundCraft')
      .field('category', categoryId)
      .field('price', '299.99')
      .field('tags', JSON.stringify(['wireless', 'studio']))
      .field('specifications', specs)
      .field('featuredIndex', '1')
      .attach('images', Buffer.from('fake-png-1'), {
        filename: 'front-view.png',
        contentType: 'image/png',
      })
      .attach('images', Buffer.from('fake-jpg-2'), {
        filename: 'side-view.jpg',
        contentType: 'image/jpeg',
      });

    assert.equal(createRes.status, 201);
    const product = createRes.body.product;
    assert.equal(product.images.length, 2);
    assert.equal(product.featuredImage, product.images[1].url);
    assert.equal(product.specifications.length, 2);
    assert.deepEqual(product.tags, ['wireless', 'studio']);

    // Reject invalid file extension/type
    const invalidFileRes = await authAgent
      .post(`/api/products/${product._id}/images`)
      .attach('images', Buffer.from('not-an-image'), {
        filename: 'malicious.txt',
        contentType: 'text/plain',
      });
    assert.equal(invalidFileRes.status, 400);

    // Set featured image to first image
    const firstImgId = product.images[0]._id;
    const featuredRes = await authAgent.patch(
      `/api/products/${product._id}/images/${firstImgId}/featured`
    );
    assert.equal(featuredRes.status, 200);
    assert.equal(featuredRes.body.product.featuredImage, product.images[0].url);

    // Search by SKU & Name
    const searchRes = await authAgent.get('/api/products?search=AUD-HD-100');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.products.length, 1);

    // Export CSV
    const csvRes = await authAgent.get('/api/products/export');
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.match(csvRes.text, /Studio Wireless Headphones/);

    // Download single image
    const singleDl = await authAgent.get(
      `/api/products/${product._id}/download/${firstImgId}`
    );
    assert.equal(singleDl.status, 200);
    assert.match(singleDl.headers['content-disposition'], /front-view\.png/);

    // Download all images as ZIP
    const zipDl = await authAgent
      .get(`/api/products/${product._id}/download-all`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    assert.equal(zipDl.status, 200);
    assert.match(zipDl.headers['content-type'], /application\/zip/);
    // ZIP magic header PK\x03\x04
    assert.equal(zipDl.body.slice(0, 2).toString(), 'PK');

    // Dashboard stats
    const dashRes = await authAgent.get('/api/dashboard/stats');
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.stats.totalProducts, 1);
    assert.equal(dashRes.body.stats.totalCategories, 1);
    assert.equal(dashRes.body.stats.totalImages, 2);

    // Delete single image
    const delImgRes = await authAgent.delete(
      `/api/products/${product._id}/images/${firstImgId}`
    );
    assert.equal(delImgRes.status, 200);
    assert.equal(delImgRes.body.product.images.length, 1);
    assert.equal(deletedPublicIds.length, 1);

    // Delete product (cleans up remaining Cloudinary image)
    const delProdRes = await authAgent.delete(`/api/products/${product._id}`);
    assert.equal(delProdRes.status, 200);
    assert.equal(deletedPublicIds.length, 2);
  });

  it('rate-limits excessive login attempts', () => {
    const { createRateLimiter } = require('../middleware/rateLimitMiddleware');
    const limiter = createRateLimiter({ windowMs: 60000, maxAttempts: 2 });
    const fakeReq = { ip: '203.0.113.10' };
    const headers = {};
    const fakeRes = { setHeader: (k, v) => { headers[k] = v; } };

    let nextArg1 = 'unset';
    limiter(fakeReq, fakeRes, (err) => { nextArg1 = err; });
    assert.equal(nextArg1, undefined);

    let nextArg2 = 'unset';
    limiter(fakeReq, fakeRes, (err) => { nextArg2 = err; });
    assert.equal(nextArg2, undefined);

    let nextArg3;
    limiter(fakeReq, fakeRes, (err) => { nextArg3 = err; });
    assert.equal(nextArg3.statusCode, 429);
    assert.ok(headers['Retry-After']);
  });
});
