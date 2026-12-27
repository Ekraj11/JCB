const mongoose = require('mongoose');

const specificationSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, 'Specification key is required'],
      trim: true,
      maxlength: [100, 'Specification field cannot exceed 100 characters'],
    },
    value: {
      type: String,
      required: [true, 'Specification value is required'],
      trim: true,
      maxlength: [500, 'Specification value cannot exceed 500 characters'],
    },
  },
  { _id: true }
);

const productImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'Image URL is required'],
    },
    publicId: {
      type: String,
      required: [true, 'Cloudinary public ID is required'],
    },
    originalFilename: {
      type: String,
      required: [true, 'Original filename is required'],
      trim: true,
    },
    size: {
      type: Number,
      default: 0,
    },
    format: {
      type: String,
      default: '',
    },
    width: {
      type: Number,
      default: null,
    },
    height: {
      type: Number,
      default: null,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    sku: {
      type: String,
      trim: true,
      maxlength: [100, 'SKU cannot exceed 100 characters'],
      default: undefined,
    },
    brand: {
      type: String,
      trim: true,
      maxlength: [120, 'Brand cannot exceed 120 characters'],
      default: '',
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: [500, 'Short description cannot exceed 500 characters'],
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [10000, 'Full description cannot exceed 10000 characters'],
      default: '',
    },
    price: {
      type: Number,
      min: [0, 'Price cannot be negative'],
      default: null,
    },
    tags: {
      type: [String],
      default: [],
    },
    // Structured optional additional details
    manufacturer: {
      type: String,
      trim: true,
      maxlength: [150, 'Manufacturer cannot exceed 150 characters'],
      default: '',
    },
    modelNumber: {
      type: String,
      trim: true,
      maxlength: [120, 'Model number cannot exceed 120 characters'],
      default: '',
    },
    material: {
      type: String,
      trim: true,
      maxlength: [120, 'Material cannot exceed 120 characters'],
      default: '',
    },
    color: {
      type: String,
      trim: true,
      maxlength: [100, 'Color cannot exceed 100 characters'],
      default: '',
    },
    weight: {
      type: String,
      trim: true,
      maxlength: [100, 'Weight cannot exceed 100 characters'],
      default: '',
    },
    dimensions: {
      type: String,
      trim: true,
      maxlength: [150, 'Dimensions cannot exceed 150 characters'],
      default: '',
    },
    size: {
      type: String,
      trim: true,
      maxlength: [100, 'Size cannot exceed 100 characters'],
      default: '',
    },
    availabilityStatus: {
      type: String,
      trim: true,
      maxlength: [80, 'Availability status cannot exceed 80 characters'],
      default: 'Available',
    },
    specifications: {
      type: [specificationSchema],
      default: [],
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    featuredImage: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ name: 1 });
productSchema.index({ sku: 1 }, { unique: true, sparse: true });
productSchema.index({ category: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ name: 'text', sku: 'text', brand: 'text', tags: 'text' });

module.exports = mongoose.model('Product', productSchema);
