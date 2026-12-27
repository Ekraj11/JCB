import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  FolderTree,
  Image as ImageIcon,
  Loader2,
  Package,
  PlusCircle,
  UploadCloud,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { dashboardService } from '../services/dashboardService';
import { getErrorMessage } from '../services/api';
import { formatDate, formatDateTime, formatFileSize, getPrimaryImage } from '../utils/formatters';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadStats() {
      try {
        const response = await dashboardService.getStats();
        if (active) {
          setData(response);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load dashboard statistics'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-2.5">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        <span className="text-sm font-medium">Loading catalog overview...</span>
      </div>
    );
  }

  const stats = data?.stats || {
    totalProducts: 0,
    totalCategories: 0,
    totalImages: 0,
    recentProductsCount: 0,
  };
  const recentProducts = data?.recentProducts || [];
  const recentUploads = data?.recentUploads || [];
  const categoryOverview = data?.categoryOverview || [];

  const statCards = [
    {
      label: 'Total Products',
      value: stats.totalProducts,
      icon: Package,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Categories',
      value: stats.totalCategories,
      icon: FolderTree,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Uploaded Images',
      value: stats.totalImages,
      icon: ImageIcon,
      accent: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Added Last 7 Days',
      value: stats.recentProductsCount,
      icon: Clock,
      accent: 'bg-amber-50 text-amber-600',
    },
  ];

  const maxCategoryCount = Math.max(
    1,
    ...categoryOverview.map((cat) => cat.productCount || 0)
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Centralized overview of your digital product catalog and media library.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/products" className="btn-secondary">
            Browse Catalog
          </Link>
          <Link to="/products/new" className="btn-primary">
            <PlusCircle className="h-4 w-4" />
            Add Product
          </Link>
        </div>
      </div>

      {/* Statistics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {item.label}
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {item.value}
                </p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.accent}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Dashboard Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Products */}
        <div className="card lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Products</h2>
              <p className="text-xs text-slate-500">Latest items added to your catalog</p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentProducts.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-500">No products have been added yet.</p>
              <Link to="/products/new" className="btn-primary mt-3 inline-flex">
                <PlusCircle className="h-4 w-4" />
                Add Your First Product
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentProducts.map((product) => {
                const thumb = getPrimaryImage(product);
                return (
                  <Link
                    key={product._id}
                    to={`/products/${product._id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="h-4 w-4 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {product.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {product.category?.name || 'Uncategorized'}
                          {product.sku ? ` • SKU: ${product.sku}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        <ImageIcon className="h-3 w-3" />
                        {product.images?.length || 0}
                      </span>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatDate(product.createdAt)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Category Overview */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Category Overview</h2>
              <p className="text-xs text-slate-500">Products grouped by category</p>
            </div>
            <Link
              to="/categories"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Manage
            </Link>
          </div>

          {categoryOverview.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-500">No categories created yet.</p>
              <Link
                to="/categories"
                className="mt-2 inline-block text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Create categories →
              </Link>
            </div>
          ) : (
            <div className="p-5 space-y-4">
              {categoryOverview.map((cat) => {
                const widthPercent = Math.round((cat.productCount / maxCategoryCount) * 100);
                return (
                  <div key={cat._id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <Link
                        to={`/products?category=${cat._id}`}
                        className="font-medium text-slate-800 hover:text-indigo-600 truncate"
                      >
                        {cat.name}
                      </Link>
                      <span className="font-semibold text-slate-600">
                        {cat.productCount} {cat.productCount === 1 ? 'product' : 'products'}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                        style={{ width: `${cat.productCount === 0 ? 0 : Math.max(6, widthPercent)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Upload Activity */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <UploadCloud className="h-4 w-4 text-indigo-600" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Upload Activity</h2>
              <p className="text-xs text-slate-500">Latest product images uploaded to Cloudinary</p>
            </div>
          </div>
        </div>

        {recentUploads.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No images uploaded yet. Attach images when adding or editing products.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5">
            {recentUploads.map((item) => (
              <Link
                key={item.imageId}
                to={`/products/${item.productId}`}
                className="group flex items-center gap-3 rounded-lg border border-slate-200 p-2.5 hover:border-indigo-300 hover:bg-slate-50 transition-colors"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-slate-100 border border-slate-200">
                  <img
                    src={item.url}
                    alt={item.originalFilename}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-900 group-hover:text-indigo-600">
                    {item.originalFilename}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">{item.productName}</p>
                  <p className="text-[11px] text-slate-400">
                    {formatFileSize(item.size)} • {formatDateTime(item.uploadedAt)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
