const Category = require('../models/Category');
const Product = require('../models/Product');
const { asyncHandler } = require('../middleware/authMiddleware');
const { generateUniqueSlug } = require('../utils/slugify');
const AppError = require('../utils/AppError');

const getCategories = asyncHandler(async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: { category: { $ne: null } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((item) => [String(item._id), item.count]));

  const data = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  res.status(200).json({
    success: true,
    categories: data,
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();

  if (!name) {
    throw new AppError('Category name is required', 400);
  }

  const existing = await Category.findOne({
    name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
  });
  if (existing) {
    throw new AppError(`Category "${name}" already exists`, 409);
  }

  const slug = await generateUniqueSlug(Category, name);
  const category = await Category.create({ name, slug, description });

  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    category: {
      ...category.toObject(),
      productCount: 0,
    },
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const category = await Category.findById(id);

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  if (req.body.name !== undefined) {
    const trimmedName = String(req.body.name).trim();
    if (!trimmedName) {
      throw new AppError('Category name cannot be empty', 400);
    }

    const duplicate = await Category.findOne({
      _id: { $ne: id },
      name: {
        $regex: new RegExp(`^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      },
    });
    if (duplicate) {
      throw new AppError(`Category "${trimmedName}" already exists`, 409);
    }

    if (trimmedName !== category.name) {
      category.name = trimmedName;
      category.slug = await generateUniqueSlug(Category, trimmedName, id);
    }
  }

  if (req.body.description !== undefined) {
    category.description = String(req.body.description).trim();
  }

  await category.save();
  const productCount = await Product.countDocuments({ category: category._id });

  res.status(200).json({
    success: true,
    message: 'Category updated successfully',
    category: {
      ...category.toObject(),
      productCount,
    },
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const category = await Category.findById(id);

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  const assignedCount = await Product.countDocuments({ category: id });
  if (assignedCount > 0) {
    throw new AppError(
      `Cannot delete "${category.name}" because it is assigned to ${assignedCount} product${
        assignedCount === 1 ? '' : 's'
      }. Reassign or remove those products first.`,
      400
    );
  }

  await category.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Category deleted successfully',
  });
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
