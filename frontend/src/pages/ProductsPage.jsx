import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  LayoutGrid,
  List,
  Loader2,
  Package,
  PlusCircle,
  Search,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import ProductCard from '../components/ProductCard';
import ProductTable from '../components/ProductTable';
import ConfirmModal from '../components/ConfirmModal';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchInput, 350);

  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [startDate, setStartDate] = useState(searchParams.get('startDate') || '');
  const [endDate, setEndDate] = useState(searchParams.get('endDate') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [viewMode, setViewMode] = useState('grid');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    categoryService
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await productService.getProducts({
        search: debouncedSearch,
        category,
        startDate,
        endDate,
        sort,
        page,
        limit: 12,
      });
      setProducts(data.products || []);
      setPagination(data.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load products'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, startDate, endDate, sort, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Sync URL query params cleanly
  useEffect(() => {
    const nextParams = {};
    if (debouncedSearch) nextParams.search = debouncedSearch;
    if (category) nextParams.category = category;
    if (startDate) nextParams.startDate = startDate;
    if (endDate) nextParams.endDate = endDate;
    if (sort && sort !== 'newest') nextParams.sort = sort;
    if (page > 1) nextParams.page = String(page);
    setSearchParams(nextParams, { replace: true });
  }, [debouncedSearch, category, startDate, endDate, sort, page, setSearchParams]);

  const handleClearFilters = () => {
    setSearchInput('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    setSort('newest');
    setPage(1);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productService.deleteProduct(deleteTarget._id);
      toast.success(`"${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      fetchProducts();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete product'));
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await productService.exportCsv({
        search: debouncedSearch,
        category,
        startDate,
        endDate,
        sort,
      });
      toast.success('Product catalog exported as CSV');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to export CSV'));
    } finally {
      setExporting(false);
    }
  };

  const hasActiveFilters = Boolean(searchInput || category || startDate || endDate || sort !== 'newest');
  const activeFilterCount = [category, startDate, endDate, sort !== 'newest' ? sort : ''].filter(Boolean).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">All Products</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {pagination.total} {pagination.total === 1 ? 'product' : 'products'} in catalog
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting || pagination.total === 0}
            className="btn-secondary"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>Export CSV</span>
          </button>

          <Link to="/products/new" className="btn-primary">
            <PlusCircle className="h-4 w-4" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* Filters & Controls */}
      <div className="card p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center gap-2 md:hidden">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or SKU..."
              className="input-field pl-9"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowMobileFilters((prev) => !prev)}
            className={`btn-secondary shrink-0 px-3 ${
              showMobileFilters || activeFilterCount > 0 ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : ''
            }`}
            aria-expanded={showMobileFilters}
          >
            <Filter className="h-4 w-4" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-semibold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        <div className={`${showMobileFilters ? 'grid' : 'hidden'} md:grid grid-cols-1 md:grid-cols-12 gap-3`}>
          {/* Desktop Search */}
          <div className="hidden md:block md:col-span-4 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search by product name or SKU..."
              className="input-field pl-9"
            />
          </div>

          {/* Category Filter */}
          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="input-field"
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              <option value="uncategorized">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name} ({cat.productCount})
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="md:col-span-3">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="input-field"
              aria-label="Sort products"
            >
              <option value="newest">Sort: Newest to Oldest</option>
              <option value="oldest">Sort: Oldest to Newest</option>
              <option value="name_asc">Sort: Name (A–Z)</option>
              <option value="name_desc">Sort: Name (Z–A)</option>
            </select>
          </div>

          {/* View Mode Toggle */}
          <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2">
            <span className="text-xs font-medium text-slate-500 md:hidden">View Layout</span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-md p-2 sm:p-1.5 transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Grid view"
                aria-label="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`rounded-md p-2 sm:p-1.5 transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Table view"
                aria-label="Table view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Date Range Filters */}
        <div
          className={`${
            showMobileFilters ? 'flex' : 'hidden'
          } md:flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 text-xs w-full sm:w-auto">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              Uploaded Date:
            </span>
            <div className="grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="input-field min-h-[40px] sm:min-h-0 py-1.5 sm:py-1 px-2.5 text-xs"
                aria-label="Start date"
              />
              <span className="text-slate-400 text-center">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="input-field min-h-[40px] sm:min-h-0 py-1.5 sm:py-1 px-2.5 text-xs"
                aria-label="End date"
              />
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-rose-600 py-1"
            >
              <X className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Product Listing */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500 gap-2.5">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
          <span className="text-sm font-medium">Loading products...</span>
        </div>
      ) : products.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-3">
            <Package className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">No Products Found</h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            {hasActiveFilters
              ? 'No products match your current search or filter criteria. Try adjusting or resetting your filters.'
              : 'Your product catalog is currently empty. Add your first product to get started.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {hasActiveFilters && (
              <button type="button" onClick={handleClearFilters} className="btn-secondary">
                Clear Filters
              </button>
            )}
            <Link to="/products/new" className="btn-primary">
              <PlusCircle className="h-4 w-4" />
              Add New Product
            </Link>
          </div>
        </div>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {products.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          ) : (
            <ProductTable products={products} onDelete={setDeleteTarget} />
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500">
                Showing page <span className="font-semibold text-slate-800">{pagination.page}</span>{' '}
                of <span className="font-semibold text-slate-800">{pagination.totalPages}</span> (
                {pagination.total} total)
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All associated images in Cloudinary will also be permanently removed.`}
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}
