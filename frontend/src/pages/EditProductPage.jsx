import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import ProductForm from '../components/ProductForm';
import ConfirmModal from '../components/ConfirmModal';

export default function EditProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);

  const [imageToDelete, setImageToDelete] = useState(null);
  const [deletingImage, setDeletingImage] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [prodRes, catRes] = await Promise.all([
          productService.getProductById(id),
          categoryService.getCategories(),
        ]);
        if (active) {
          setProduct(prodRes.product);
          setCategories(catRes.categories || []);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load product'));
        if (active) navigate('/products');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const handleSubmit = async (formData, resetStagedFiles) => {
    setSubmitting(true);
    setUploadProgress(0);
    try {
      const response = await productService.updateProduct(id, formData, (event) => {
        if (event.total) {
          setUploadProgress(Math.round((event.loaded * 100) / event.total));
        }
      });
      setProduct(response.product);
      resetStagedFiles?.();
      toast.success('Product updated successfully');
      navigate(`/products/${id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update product'));
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  const handleSetFeatured = async (image) => {
    try {
      const res = await productService.setFeaturedImage(id, image._id);
      setProduct(res.product);
      toast.success('Primary image updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update primary image'));
    }
  };

  const handleDeleteImageConfirm = async () => {
    if (!imageToDelete) return;
    setDeletingImage(true);
    try {
      const res = await productService.deleteImage(id, imageToDelete._id);
      setProduct(res.product);
      setImageToDelete(null);
      toast.success('Image removed');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete image'));
    } finally {
      setDeletingImage(false);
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

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={`/products/${id}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            aria-label="Back to product details"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Edit Product</h1>
            <p className="text-sm text-slate-500 truncate max-w-md">{product?.name}</p>
          </div>
        </div>

        <Link to={`/products/${id}`} className="btn-secondary text-xs">
          View Product Page
        </Link>
      </div>

      <ProductForm
        mode="edit"
        initialProduct={product}
        categories={categories}
        onSubmit={handleSubmit}
        onDeleteExistingImage={setImageToDelete}
        onSetFeaturedExistingImage={handleSetFeatured}
        submitting={submitting}
        uploadProgress={uploadProgress}
      />

      <ConfirmModal
        open={Boolean(imageToDelete)}
        title="Delete Product Image"
        message={`Are you sure you want to permanently delete "${imageToDelete?.originalFilename}" from this product and Cloudinary?`}
        confirmLabel="Delete Image"
        loading={deletingImage}
        onConfirm={handleDeleteImageConfirm}
        onCancel={() => !deletingImage && setImageToDelete(null)}
      />
    </div>
  );
}
