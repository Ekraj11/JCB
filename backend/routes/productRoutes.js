const express = require('express');
const {
  createProduct,
  getProducts,
  exportProductsCsv,
  getProductById,
  updateProduct,
  deleteProduct,
  uploadProductImages,
  deleteProductImage,
  setFeaturedImage,
  downloadSingleImage,
  downloadAllImages,
} = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');
const { handleImageUpload } = require('../middleware/uploadMiddleware');
const { validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

// Protect all product management APIs
router.use(protect);

router.get('/export', exportProductsCsv);
router.get('/', getProducts);
router.post('/', handleImageUpload, createProduct);

router.get('/:id', validateObjectId('id'), getProductById);
router.put('/:id', validateObjectId('id'), handleImageUpload, updateProduct);
router.delete('/:id', validateObjectId('id'), deleteProduct);

router.post('/:id/images', validateObjectId('id'), handleImageUpload, uploadProductImages);
router.delete(
  '/:id/images/:imageId',
  validateObjectId('id', 'imageId'),
  deleteProductImage
);
router.patch(
  '/:id/images/:imageId/featured',
  validateObjectId('id', 'imageId'),
  setFeaturedImage
);

router.get(
  '/:id/download/:imageId',
  validateObjectId('id', 'imageId'),
  downloadSingleImage
);
router.get('/:id/download-all', validateObjectId('id'), downloadAllImages);

module.exports = router;
