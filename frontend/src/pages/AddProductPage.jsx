import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import ProductForm from '../components/ProductForm';

export default function AddProductPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);

  useEffect(() => {
    categoryService
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (formData, resetStagedFiles) => {
    setSubmitting(true);
    setUploadProgress(0);
    try {
      const response = await productService.createProduct(formData, (event) => {
        if (event.total) {
          setUploadProgress(Math.round((event.loaded * 100) / event.total));
        }
      });
      resetStagedFiles?.();
      toast.success('Product created successfully');
      navigate(`/products/${response.product._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create product'));
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3">
        <Link
          to="/products"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          aria-label="Back to products"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Add New Product</h1>
          <p className="text-sm text-slate-500">
            Create a product entry with detailed specifications and high-resolution images.
          </p>
        </div>
      </div>

      <ProductForm
        mode="create"
        categories={categories}
        onSubmit={handleSubmit}
        submitting={submitting}
        uploadProgress={uploadProgress}
      />
    </div>
  );
}
