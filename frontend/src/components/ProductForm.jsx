import { useEffect, useState } from 'react';
import { Loader2, Save, Star, Trash2 } from 'lucide-react';
import SpecificationEditor from './SpecificationEditor';
import TagsInput from './TagsInput';
import ImageUploader from './ImageUploader';
import { formatFileSize } from '../utils/formatters';

const AVAILABILITY_OPTIONS = [
  'Available',
  'In Stock',
  'Out of Stock',
  'Pre-Order',
  'Made to Order',
  'Discontinued',
];

export default function ProductForm({
  initialProduct = null,
  categories = [],
  onSubmit,
  onDeleteExistingImage,
  onSetFeaturedExistingImage,
  submitting = false,
  uploadProgress = null,
  mode = 'create',
}) {
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    brand: '',
    category: '',
    shortDescription: '',
    description: '',
    price: '',
    manufacturer: '',
    modelNumber: '',
    material: '',
    color: '',
    weight: '',
    dimensions: '',
    size: '',
    availabilityStatus: 'Available',
  });

  const [tags, setTags] = useState([]);
  const [specifications, setSpecifications] = useState([]);
  const [stagedFiles, setStagedFiles] = useState([]);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [nameError, setNameError] = useState('');

  useEffect(() => {
    if (!initialProduct) return;
    setFormData({
      name: initialProduct.name || '',
      sku: initialProduct.sku || '',
      brand: initialProduct.brand || '',
      category: initialProduct.category?._id || initialProduct.category || '',
      shortDescription: initialProduct.shortDescription || '',
      description: initialProduct.description || '',
      price:
        initialProduct.price !== null && initialProduct.price !== undefined
          ? String(initialProduct.price)
          : '',
      manufacturer: initialProduct.manufacturer || '',
      modelNumber: initialProduct.modelNumber || '',
      material: initialProduct.material || '',
      color: initialProduct.color || '',
      weight: initialProduct.weight || '',
      dimensions: initialProduct.dimensions || '',
      size: initialProduct.size || '',
      availabilityStatus: initialProduct.availabilityStatus || 'Available',
    });
    setTags(Array.isArray(initialProduct.tags) ? initialProduct.tags : []);
    setSpecifications(
      Array.isArray(initialProduct.specifications)
        ? initialProduct.specifications.map((s) => ({ key: s.key || '', value: s.value || '' }))
        : []
    );
  }, [initialProduct]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'name' && nameError) {
      setNameError('');
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setNameError('Product name is required.');
      return;
    }

    const validSpecs = specifications
      .map((s) => ({ key: s.key.trim(), value: s.value.trim() }))
      .filter((s) => s.key && s.value);

    const payload = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      payload.append(key, value);
    });
    payload.append('tags', JSON.stringify(tags));
    payload.append('specifications', JSON.stringify(validSpecs));

    if (mode === 'create' && stagedFiles.length > 0) {
      payload.append('featuredIndex', String(featuredIndex));
    }

    stagedFiles.forEach((file) => {
      payload.append('images', file);
    });

    onSubmit(payload, () => setStagedFiles([]));
  };

  const existingImages = initialProduct?.images || [];
  const currentFeaturedUrl = initialProduct?.featuredImage || '';

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      {/* Basic Information */}
      <section className="card p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Basic Information</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Core catalog details. Only the product name is required.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="name" className="input-label">
              Product Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g. Executive Leather Messenger Bag"
              className={`input-field ${nameError ? 'border-rose-500 focus:border-rose-500' : ''}`}
            />
            {nameError && <p className="mt-1 text-xs text-rose-600">{nameError}</p>}
          </div>

          <div>
            <label htmlFor="sku" className="input-label">
              Product SKU / Code
            </label>
            <input
              id="sku"
              name="sku"
              type="text"
              value={formData.sku}
              onChange={handleChange}
              placeholder="e.g. BAG-EXEC-001"
              className="input-field font-mono"
            />
          </div>

          <div>
            <label htmlFor="brand" className="input-label">
              Brand
            </label>
            <input
              id="brand"
              name="brand"
              type="text"
              value={formData.brand}
              onChange={handleChange}
              placeholder="e.g. Heritage Goods"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="category" className="input-label">
              Category
            </label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="input-field"
            >
              <option value="">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="price" className="input-label">
              Reference Price (Optional)
            </label>
            <input
              id="price"
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={formData.price}
              onChange={handleChange}
              placeholder="e.g. 249.00"
              className="input-field"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="shortDescription" className="input-label">
              Short Description
            </label>
            <input
              id="shortDescription"
              name="shortDescription"
              type="text"
              value={formData.shortDescription}
              onChange={handleChange}
              placeholder="Brief one-line summary for product cards and search results"
              className="input-field"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="description" className="input-label">
              Full Product Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={5}
              value={formData.description}
              onChange={handleChange}
              placeholder="Detailed product overview, materials, use cases, and catalog notes..."
              className="input-field resize-y"
            />
          </div>

          <div className="md:col-span-2">
            <label className="input-label">Tags / Keywords</label>
            <TagsInput tags={tags} onChange={setTags} />
          </div>
        </div>
      </section>

      {/* Additional Specifications & Attributes */}
      <section className="card p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Additional Information</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Standard physical attributes and catalog availability status.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="manufacturer" className="input-label">
              Manufacturer
            </label>
            <input
              id="manufacturer"
              name="manufacturer"
              type="text"
              value={formData.manufacturer}
              onChange={handleChange}
              placeholder="e.g. Artisan Works Ltd."
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="modelNumber" className="input-label">
              Model Number
            </label>
            <input
              id="modelNumber"
              name="modelNumber"
              type="text"
              value={formData.modelNumber}
              onChange={handleChange}
              placeholder="e.g. HW-2026-M"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="material" className="input-label">
              Material
            </label>
            <input
              id="material"
              name="material"
              type="text"
              value={formData.material}
              onChange={handleChange}
              placeholder="e.g. Full-grain Leather"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="color" className="input-label">
              Color
            </label>
            <input
              id="color"
              name="color"
              type="text"
              value={formData.color}
              onChange={handleChange}
              placeholder="e.g. Matte Black"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="weight" className="input-label">
              Weight
            </label>
            <input
              id="weight"
              name="weight"
              type="text"
              value={formData.weight}
              onChange={handleChange}
              placeholder="e.g. 1.5 kg"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="dimensions" className="input-label">
              Dimensions
            </label>
            <input
              id="dimensions"
              name="dimensions"
              type="text"
              value={formData.dimensions}
              onChange={handleChange}
              placeholder="e.g. 40 × 30 × 12 cm"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="size" className="input-label">
              Size
            </label>
            <input
              id="size"
              name="size"
              type="text"
              value={formData.size}
              onChange={handleChange}
              placeholder="e.g. Medium / 15-inch"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="availabilityStatus" className="input-label">
              Availability Status
            </label>
            <select
              id="availabilityStatus"
              name="availabilityStatus"
              value={formData.availabilityStatus}
              onChange={handleChange}
              className="input-field"
            >
              {AVAILABILITY_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <SpecificationEditor
            specifications={specifications}
            onChange={setSpecifications}
          />
        </div>
      </section>

      {/* Product Images */}
      <section className="card p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Product Images</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload high-resolution images to Cloudinary. Original quality and filenames are preserved.
          </p>
        </div>

        {mode === 'edit' && existingImages.length > 0 && (
          <div className="space-y-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Uploaded Images ({existingImages.length})
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {existingImages.map((img) => {
                const isFeatured = img.url === currentFeaturedUrl;
                return (
                  <div
                    key={img._id}
                    className={`relative overflow-hidden rounded-lg border bg-white ${
                      isFeatured ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="aspect-square bg-slate-100 overflow-hidden">
                      <img
                        src={img.url}
                        alt={img.originalFilename}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    {isFeatured && (
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                        <Star className="h-3 w-3 fill-current" />
                        Primary
                      </span>
                    )}
                    <div className="p-2">
                      <p
                        className="truncate text-xs font-medium text-slate-800"
                        title={img.originalFilename}
                      >
                        {img.originalFilename}
                      </p>
                      <p className="text-[11px] text-slate-500">{formatFileSize(img.size)}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 px-2 py-1.5 bg-slate-50/70">
                      <button
                        type="button"
                        disabled={isFeatured || submitting}
                        onClick={() => onSetFeaturedExistingImage?.(img)}
                        className={`text-[11px] font-medium ${
                          isFeatured
                            ? 'text-indigo-600 cursor-default'
                            : 'text-slate-600 hover:text-indigo-600'
                        }`}
                      >
                        {isFeatured ? 'Primary' : 'Set Primary'}
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => onDeleteExistingImage?.(img)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        title="Delete image"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <ImageUploader
          files={stagedFiles}
          onFilesChange={setStagedFiles}
          featuredIndex={featuredIndex}
          onFeaturedIndexChange={setFeaturedIndex}
          allowFeaturedSelection={mode === 'create' || existingImages.length === 0}
          uploadProgress={uploadProgress}
          disabled={submitting}
        />
      </section>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto px-6 py-3 sm:py-2.5">
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>
            {submitting
              ? mode === 'create'
                ? 'Creating Product...'
                : 'Saving Changes...'
              : mode === 'create'
              ? 'Save Product'
              : 'Update Product'}
          </span>
        </button>
      </div>
    </form>
  );
}
