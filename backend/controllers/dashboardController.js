const Product = require('../models/Product');
const Category = require('../models/Category');
const { asyncHandler } = require('../middleware/authMiddleware');

const getDashboardStats = asyncHandler(async (req, res) => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [
    totalProducts,
    totalCategories,
    recentProductsCount,
    imageTotals,
    recentProducts,
    recentUploads,
    categories,
    categoryCounts,
    uncategorizedCount,
  ] = await Promise.all([
    Product.countDocuments(),
    Category.countDocuments(),
    Product.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    Product.aggregate([
      {
        $project: {
          imageCount: { $size: { $ifNull: ['$images', []] } },
        },
      },
      {
        $group: {
          _id: null,
          totalImages: { $sum: '$imageCount' },
        },
      },
    ]),
    Product.find()
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Product.aggregate([
      { $unwind: '$images' },
      { $sort: { 'images.uploadedAt': -1 } },
      { $limit: 8 },
      {
        $project: {
          productId: '$_id',
          productName: '$name',
          productSku: '$sku',
          imageId: '$images._id',
          url: '$images.url',
          originalFilename: '$images.originalFilename',
          size: '$images.size',
          format: '$images.format',
          uploadedAt: '$images.uploadedAt',
        },
      },
    ]),
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: { category: { $ne: null } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
    Product.countDocuments({ category: null }),
  ]);

  const totalImages = imageTotals[0]?.totalImages || 0;
  const countMap = new Map(categoryCounts.map((c) => [String(c._id), c.count]));

  const categoryOverview = categories.map((cat) => ({
    _id: cat._id,
    name: cat.name,
    slug: cat.slug,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  if (uncategorizedCount > 0) {
    categoryOverview.push({
      _id: 'uncategorized',
      name: 'Uncategorized',
      slug: 'uncategorized',
      productCount: uncategorizedCount,
    });
  }

  res.status(200).json({
    success: true,
    stats: {
      totalProducts,
      totalCategories,
      totalImages,
      recentProductsCount,
    },
    recentProducts,
    recentUploads,
    categoryOverview,
  });
});

module.exports = { getDashboardStats };
