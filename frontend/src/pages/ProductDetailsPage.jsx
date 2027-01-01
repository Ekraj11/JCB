import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Edit3,
  FolderArchive,
  ImagePlus,
  Loader2,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productService } from '../services/productService';
import { getErrorMessage } from '../services/api';
import {
  formatDateTime,
  formatPrice,
  getAvailabilityBadgeClass,
} from '../utils/formatters';
import ImageGallery from '../components/ImageGallery';
import ImageUploader from '../components/ImageUploader';
import ConfirmModal from '../components/ConfirmModal';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [busyImageId, setBusyImageId] = useState(null);

  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [newFiles, setNewFiles] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);

  const [deleteProductModal, setDeleteProductModal] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [imageToDelete, setImageToDelete] = useState(null);
  const [deletingImage, setDeletingImage] = useState(false);

  const loadProduct = useCallback(async () => {
    try {
      const res = await productService.getProductById(id);
      setProduct(res.product);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Product not found'));
      navigate('/products');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleSetFeatured = async (image) => {
    setBusyImageId(image._id);
    try {
      const res = await productService.setFeaturedImage(id, image._id);
      setProduct(res.product);
      toast.success('Featured image updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update featured image'));
    } finally {
      setBusyImageId(null);
    }
  };

  const handleDownloadSingle = async (image) => {
    setDownloadingId(image._id);
    try {
      await productService.downloadSingleImage(id, image._id, image.originalFilename);
      toast.success(`Downloaded "${image.originalFilename}"`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to download image'));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadAll = async () => {
    if (!product?.images?.length) return;
    setDownloadingAll(true);
    try {
      await productService.downloadAllImagesZip(id, product.slug || product.sku || 'product');
      toast.success('ZIP archive downloaded');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to download ZIP archive'));
    } finally {
      setDownloadingAll(false);
    }
  };

  const handleDeleteImageConfirm = async () => {
    if (!imageToDelete) return;
    setDeletingImage(true);
    setBusyImageId(imageToDelete._id);
    try {
      const res = await productService.deleteImage(id, imageToDelete._id);
      setProduct(res.product);
      setImageToDelete(null);
      toast.success('Image deleted');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete image'));
    } finally {
      setDeletingImage(false);
      setBusyImageId(null);
    }
  };

  const handleUploadMoreImages = async () => {
    if (newFiles.length === 0) return;
    setUploadingImages(true);
    setUploadProgress(0);
    try {
      const formData = new FormData();
      newFiles.forEach((file) => formData.append('images', file));
      const res = await productService.uploadImages(id, formData, (event) => {
        if (event.total) {
          setUploadProgress(Math.round((event.loaded * 100) / event.total));
        }
      });
      setProduct(res.product);
      setNewFiles([]);
      setShowUploadPanel(false);
      toast.success(res.message || 'Images uploaded successfully');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to upload images'));
    } finally {
      setUploadingImages(false);
      setUploadProgress(null);
    }
  };

  const handleDeleteProductConfirm = async () => {
    setDeletingProduct(true);
    try {
      await productService.deleteProduct(id);
      toast.success('Product deleted');
      navigate('/products');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete product'));
      setDeletingProduct(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-2.5">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        <span className="text-sm font-medium">Loading product details...</span>
      </div>
    );
  }

  if (!product) return null;

  const formattedPrice = formatPrice(product.price);
  const standardAttributes = [
    { label: 'Brand', value: product.brand },
    { label: 'SKU / Code', value: product.sku },
    { label: 'Category', value: product.category?.name },
    { label: 'Manufacturer', value: product.manufacturer },
    { label: 'Model Number', value: product.modelNumber },
    { label: 'Material', value: product.material },
    { label: 'Color', value: product.color },
    { label: 'Weight', value: product.weight },
    { label: 'Dimensions', value: product.dimensions },
    { label: 'Size', value: product.size },
  ].filter((attr) => Boolean(attr.value));

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/products"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            aria-label="Back to products"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
                {product.name}
              </h1>
              {product.availabilityStatus && (
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${getAvailabilityBadgeClass(
                    product.availabilityStatus
                  )}`}
                >
                  {product.availabilityStatus}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {product.sku ? `SKU: ${product.sku}` : 'No SKU'}
              {product.category?.name ? ` • ${product.category.name}` : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          {product.images?.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={downloadingAll}
              className="btn-secondary col-span-2 sm:col-span-1"
            >
              {downloadingAll ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FolderArchive className="h-4 w-4" />
              )}
              <span>Download All (ZIP)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowUploadPanel((prev) => !prev)}
            className="btn-secondary"
          >
            <ImagePlus className="h-4 w-4" />
            <span>Add Images</span>
          </button>
          <div className="flex items-center gap-2">
            <Link to={`/products/${id}/edit`} className="btn-primary flex-1">
              <Edit3 className="h-4 w-4" />
              <span>Edit</span>
            </Link>
            <button
              type="button"
              onClick={() => setDeleteProductModal(true)}
              className="inline-flex h-[44px] w-[44px] sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 active:scale-95 transition-all"
              title="Delete product"
              aria-label="Delete product"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Inline Upload Additional Images Drawer */}
      {showUploadPanel && (
        <div className="card p-5 space-y-4 border-indigo-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Upload Additional Images</h2>
              <p className="text-xs text-slate-500">
                Attach new high-resolution images directly to this product.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUploadPanel(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          </div>

          <ImageUploader
            files={newFiles}
            onFilesChange={setNewFiles}
            allowFeaturedSelection={false}
            uploadProgress={uploadProgress}
            disabled={uploadingImages}
          />

          {newFiles.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={uploadingImages}
                onClick={handleUploadMoreImages}
                className="btn-primary"
              >
                {uploadingImages ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>
                  {uploadingImages
                    ? 'Uploading...'
                    : `Upload ${newFiles.length} Image${newFiles.length === 1 ? '' : 's'}`}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content Split: Gallery + Information */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-6">
          <ImageGallery
            images={product.images || []}
            featuredImage={product.featuredImage}
            onSetFeatured={handleSetFeatured}
            onDeleteImage={setImageToDelete}
            onDownloadSingle={handleDownloadSingle}
            onDownloadAll={handleDownloadAll}
            downloadingId={downloadingId}
            downloadingAll={downloadingAll}
            busyImageId={busyImageId}
          />
        </div>

        {/* Right: Product Information & Specifications */}
        <div className="lg:col-span-6 space-y-6">
          {/* Overview Card */}
          <div className="card p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Product Overview</h2>
                {product.shortDescription && (
                  <p className="mt-1 text-sm text-slate-600">{product.shortDescription}</p>
                )}
              </div>
              {formattedPrice && (
                <div className="text-right shrink-0">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Reference Price
                  </span>
                  <p className="text-xl font-bold text-slate-900">{formattedPrice}</p>
                </div>
              )}
            </div>

            {product.description ? (
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Full Description
                </h3>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {product.description}
                </p>
              </div>
            ) : (
              <p className="text-sm italic text-slate-400">No full description provided.</p>
            )}

            {Array.isArray(product.tags) && product.tags.length > 0 && (
              <div className="pt-2 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Tag className="h-3.5 w-3.5" />
                  <span>Tags / Keywords</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>Created: {formatDateTime(product.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>Updated: {formatDateTime(product.updatedAt)}</span>
              </div>
            </div>
          </div>

          {/* Standard Attributes */}
          {standardAttributes.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-slate-900">Product Details</h2>
              </div>
              <dl className="divide-y divide-slate-100 text-sm">
                {standardAttributes.map((attr) => (
                  <div
                    key={attr.label}
                    className="grid grid-cols-3 gap-4 px-5 py-2.5"
                  >
                    <dt className="font-medium text-slate-500">{attr.label}</dt>
                    <dd className="col-span-2 text-slate-900 break-words">{attr.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Custom Specifications */}
          <div className="card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900">Custom Specifications</h2>
            </div>
            {Array.isArray(product.specifications) && product.specifications.length > 0 ? (
              <dl className="divide-y divide-slate-100 text-sm">
                {product.specifications.map((spec, idx) => (
                  <div
                    key={spec._id || idx}
                    className="grid grid-cols-3 gap-4 px-5 py-2.5"
                  >
                    <dt className="font-medium text-slate-500">{spec.key}</dt>
                    <dd className="col-span-2 text-slate-900 break-words">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="px-5 py-4 text-xs text-slate-400">
                No custom specifications recorded for this product.
              </p>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={deleteProductModal}
        title="Delete Product"
        message={`Are you sure you want to delete "${product.name}" and all ${
          product.images?.length || 0
        } associated images from Cloudinary? This action cannot be undone.`}
        confirmLabel="Delete Product"
        loading={deletingProduct}
        onConfirm={handleDeleteProductConfirm}
        onCancel={() => !deletingProduct && setDeleteProductModal(false)}
      />

      <ConfirmModal
        open={Boolean(imageToDelete)}
        title="Delete Image"
        message={`Permanently delete "${imageToDelete?.originalFilename}" from this product and Cloudinary?`}
        confirmLabel="Delete Image"
        loading={deletingImage}
        onConfirm={handleDeleteImageConfirm}
        onCancel={() => !deletingImage && setImageToDelete(null)}
      />
    </div>
  );
}
