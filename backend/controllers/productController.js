const Product = require('../models/Product');
const Category = require('../models/Category');
const { asyncHandler } = require('../middleware/authMiddleware');
const {
  normalizeTags,
  normalizeSpecifications,
} = require('../middleware/validateMiddleware');
const cloudinaryService = require('../services/cloudinaryService');
const archiveService = require('../services/archiveService');
const { generateUniqueSlug } = require('../utils/slugify');
const { productsToCsv } = require('../utils/csvExport');
const AppError = require('../utils/AppError');

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseOptionalPrice(rawPrice) {
  if (rawPrice === undefined) return undefined;
  if (rawPrice === null || rawPrice === '') return null;
  const parsed = Number(rawPrice);
  if (Number.isNaN(parsed) || parsed < 0) {
    throw new AppError('Price must be a valid non-negative number', 400);
  }
  return parsed;
}

async function resolveCategoryId(rawCategory) {
  if (rawCategory === undefined) return undefined;
  if (!rawCategory || rawCategory === 'null' || rawCategory === 'undefined') {
    return null;
  }
  const exists = await Category.exists({ _id: rawCategory });
  if (!exists) {
    throw new AppError('Selected category does not exist', 400);
  }
  return rawCategory;
}

function buildProductFilter(query) {
  const filter = {};

  if (query.search && String(query.search).trim()) {
    const pattern = new RegExp(escapeRegex(String(query.search).trim()), 'i');
    filter.$or = [{ name: pattern }, { sku: pattern }, { brand: pattern }];
  }

  if (query.category) {
    if (query.category === 'uncategorized') {
      filter.category = null;
    } else {
      filter.category = query.category;
    }
  }

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) {
      const start = new Date(query.startDate);
      if (!Number.isNaN(start.getTime())) {
        filter.createdAt.$gte = start;
      }
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  return filter;
}

function resolveSortOption(sortParam) {
  switch (sortParam) {
    case 'oldest':
      return { createdAt: 1 };
    case 'name_asc':
      return { name: 1 };
    case 'name_desc':
      return { name: -1 };
    case 'newest':
    default:
      return { createdAt: -1 };
  }
}

const createProduct = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) {
    throw new AppError('Product name is required', 400);
  }

  const sku = req.body.sku ? String(req.body.sku).trim() : undefined;
  if (sku) {
    const skuExists = await Product.exists({ sku });
    if (skuExists) {
      throw new AppError(`A product with SKU "${sku}" already exists`, 409);
    }
  }

  const categoryId = await resolveCategoryId(req.body.category);
  const price = parseOptionalPrice(req.body.price);
  const tags = normalizeTags(req.body.tags) || [];
  const specifications = normalizeSpecifications(req.body.specifications) || [];
  const slug = await generateUniqueSlug(Product, name);

  const files = Array.isArray(req.files) ? req.files : [];
  const uploadedImages = files.length
    ? await cloudinaryService.uploadMultipleImages(files, `products/${slug}`)
    : [];

  let featuredImage = '';
  if (uploadedImages.length > 0) {
    const requestedIndex = parseInt(req.body.featuredIndex || '0', 10);
    const validIndex =
      !Number.isNaN(requestedIndex) &&
      requestedIndex >= 0 &&
      requestedIndex < uploadedImages.length
        ? requestedIndex
        : 0;
    featuredImage = uploadedImages[validIndex].url;
  }

  try {
    const product = await Product.create({
      name,
      slug,
      sku: sku || undefined,
      brand: String(req.body.brand || '').trim(),
      category: categoryId === undefined ? null : categoryId,
      shortDescription: String(req.body.shortDescription || '').trim(),
      description: String(req.body.description || '').trim(),
      price: price === undefined ? null : price,
      tags,
      manufacturer: String(req.body.manufacturer || '').trim(),
      modelNumber: String(req.body.modelNumber || '').trim(),
      material: String(req.body.material || '').trim(),
      color: String(req.body.color || '').trim(),
      weight: String(req.body.weight || '').trim(),
      dimensions: String(req.body.dimensions || '').trim(),
      size: String(req.body.size || '').trim(),
      availabilityStatus: String(req.body.availabilityStatus || 'Available').trim(),
      specifications,
      images: uploadedImages,
      featuredImage,
    });

    await product.populate('category', 'name slug');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (err) {
    // Cleanup uploaded Cloudinary images if database save fails
    if (uploadedImages.length > 0) {
      await cloudinaryService
        .deleteManyImages(uploadedImages.map((img) => img.publicId))
        .catch(() => {});
    }
    throw err;
  }
});

const getProducts = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '12', 10) || 12));
  const skip = (page - 1) * limit;

  const filter = buildProductFilter(req.query);
  const sort = resolveSortOption(req.query.sort);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    products,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

const exportProductsCsv = asyncHandler(async (req, res) => {
  const filter = buildProductFilter(req.query);
  const sort = resolveSortOption(req.query.sort);

  const products = await Product.find(filter)
    .populate('category', 'name slug')
    .sort(sort)
    .lean();

  const csvContent = productsToCsv(products);
  const dateStamp = new Date().toISOString().slice(0, 10);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="product-catalog-${dateStamp}.csv"`
  );
  res.status(200).send(csvContent);
});

const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category', 'name slug');
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  res.status(200).json({
    success: true,
    product,
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  if (req.body.name !== undefined) {
    const trimmedName = String(req.body.name).trim();
    if (!trimmedName) {
      throw new AppError('Product name cannot be empty', 400);
    }
    if (trimmedName !== product.name) {
      product.name = trimmedName;
      product.slug = await generateUniqueSlug(Product, trimmedName, product._id);
    }
  }

  if (req.body.sku !== undefined) {
    const trimmedSku = String(req.body.sku || '').trim();
    if (trimmedSku) {
      const duplicate = await Product.exists({ _id: { $ne: product._id }, sku: trimmedSku });
      if (duplicate) {
        throw new AppError(`A product with SKU "${trimmedSku}" already exists`, 409);
      }
      product.sku = trimmedSku;
    } else {
      product.sku = undefined;
    }
  }

  if (req.body.category !== undefined) {
    product.category = await resolveCategoryId(req.body.category);
  }

  if (req.body.price !== undefined) {
    product.price = parseOptionalPrice(req.body.price);
  }

  const stringFields = [
    'brand',
    'shortDescription',
    'description',
    'manufacturer',
    'modelNumber',
    'material',
    'color',
    'weight',
    'dimensions',
    'size',
    'availabilityStatus',
  ];

  for (const field of stringFields) {
    if (req.body[field] !== undefined) {
      product[field] = String(req.body[field] || '').trim();
    }
  }

  if (req.body.tags !== undefined) {
    product.tags = normalizeTags(req.body.tags);
  }

  if (req.body.specifications !== undefined) {
    product.specifications = normalizeSpecifications(req.body.specifications);
  }

  // Handle optional new images attached in update request
  const files = Array.isArray(req.files) ? req.files : [];
  let newlyUploaded = [];
  if (files.length > 0) {
    newlyUploaded = await cloudinaryService.uploadMultipleImages(
      files,
      `products/${product.slug}`
    );
    product.images.push(...newlyUploaded);
    if (!product.featuredImage && newlyUploaded.length > 0) {
      product.featuredImage = newlyUploaded[0].url;
    }
  }

  if (req.body.featuredImage !== undefined) {
    const requestedUrl = String(req.body.featuredImage || '').trim();
    if (
      requestedUrl &&
      product.images.some((img) => img.url === requestedUrl)
    ) {
      product.featuredImage = requestedUrl;
    }
  }

  try {
    await product.save();
    await product.populate('category', 'name slug');

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product,
    });
  } catch (err) {
    if (newlyUploaded.length > 0) {
      await cloudinaryService
        .deleteManyImages(newlyUploaded.map((img) => img.publicId))
        .catch(() => {});
    }
    throw err;
  }
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const publicIds = product.images.map((img) => img.publicId).filter(Boolean);
  if (publicIds.length > 0) {
    await cloudinaryService.deleteManyImages(publicIds);
  }

  await product.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Product and associated images deleted successfully',
  });
});

const uploadProductImages = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const files = Array.isArray(req.files) ? req.files : [];
  if (files.length === 0) {
    throw new AppError('Please select at least one image to upload', 400);
  }

  const uploadedImages = await cloudinaryService.uploadMultipleImages(
    files,
    `products/${product.slug}`
  );

  try {
    product.images.push(...uploadedImages);
    if (!product.featuredImage && uploadedImages.length > 0) {
      product.featuredImage = uploadedImages[0].url;
    }
    await product.save();
    await product.populate('category', 'name slug');

    res.status(201).json({
      success: true,
      message: `${uploadedImages.length} image${uploadedImages.length === 1 ? '' : 's'} uploaded successfully`,
      product,
      uploadedImages,
    });
  } catch (err) {
    await cloudinaryService
      .deleteManyImages(uploadedImages.map((img) => img.publicId))
      .catch(() => {});
    throw err;
  }
});

const deleteProductImage = asyncHandler(async (req, res) => {
  const { id, imageId } = req.params;
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const image = product.images.id(imageId);
  if (!image) {
    throw new AppError('Image not found on this product', 404);
  }

  await cloudinaryService.deleteImage(image.publicId);

  const wasFeatured = product.featuredImage === image.url;
  image.deleteOne();

  if (wasFeatured) {
    product.featuredImage = product.images.length > 0 ? product.images[0].url : '';
  }

  await product.save();
  await product.populate('category', 'name slug');

  res.status(200).json({
    success: true,
    message: 'Image deleted successfully',
    product,
  });
});

const setFeaturedImage = asyncHandler(async (req, res) => {
  const { id, imageId } = req.params;
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const image = product.images.id(imageId);
  if (!image) {
    throw new AppError('Image not found on this product', 404);
  }

  product.featuredImage = image.url;
  await product.save();
  await product.populate('category', 'name slug');

  res.status(200).json({
    success: true,
    message: 'Featured image updated',
    product,
  });
});

const downloadSingleImage = asyncHandler(async (req, res) => {
  const { id, imageId } = req.params;
  const product = await Product.findById(id).lean();
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const image = (product.images || []).find((img) => String(img._id) === String(imageId));
  if (!image) {
    throw new AppError('Image not found on this product', 404);
  }

  await archiveService.streamSingleImageDownload(res, image);
});

const downloadAllImages = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  await archiveService.streamProductImagesZip(res, product);
});

module.exports = {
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
};
