import { Link } from 'react-router-dom';
import { Calendar, Edit3, Eye, Image as ImageIcon, Trash2 } from 'lucide-react';
import { formatDate, formatPrice, getPrimaryImage } from '../utils/formatters';

export default function ProductCard({ product, onDelete }) {
  const primaryImage = getPrimaryImage(product);
  const imageCount = Array.isArray(product.images) ? product.images.length : 0;
  const formattedPrice = formatPrice(product.price);

  return (
    <div className="card group flex flex-col overflow-hidden transition-all duration-200 hover:shadow-md hover:border-slate-300">
      <Link
        to={`/products/${product._id}`}
        className="relative block aspect-[4/3] bg-slate-100 overflow-hidden"
      >
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-slate-400 gap-1.5">
            <ImageIcon className="h-8 w-8" />
            <span className="text-xs">No image</span>
          </div>
        )}

        <div className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-slate-900/75 px-2 py-1 text-xs font-medium text-white backdrop-blur-xs">
          <ImageIcon className="h-3.5 w-3.5" />
          <span>{imageCount}</span>
        </div>

        {product.category?.name && (
          <span className="absolute top-2.5 left-2.5 rounded-md bg-white/95 px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-sm border border-slate-200/80">
            {product.category.name}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/products/${product._id}`}
            className="text-sm font-semibold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-1"
            title={product.name}
          >
            {product.name}
          </Link>
          {formattedPrice && (
            <span className="shrink-0 text-sm font-semibold text-slate-900">
              {formattedPrice}
            </span>
          )}
        </div>

        <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono truncate max-w-[140px]" title={product.sku || 'No SKU'}>
            {product.sku ? `SKU: ${product.sku}` : 'No SKU'}
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <Calendar className="h-3 w-3" />
            {formatDate(product.createdAt)}
          </span>
        </div>

        {product.shortDescription && (
          <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto pt-4 flex items-center gap-2 border-t border-slate-100">
          <Link
            to={`/products/${product._id}`}
            className="btn-secondary flex-1 min-h-[40px] sm:min-h-0 py-2 sm:py-1.5 px-3 text-xs"
          >
            <Eye className="h-3.5 w-3.5" />
            View Details
          </Link>
          <Link
            to={`/products/${product._id}/edit`}
            className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-indigo-600 active:scale-95 transition-all"
            title="Edit product"
            aria-label={`Edit ${product.name}`}
          >
            <Edit3 className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => onDelete(product)}
            className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 active:scale-95 transition-all"
            title="Delete product"
            aria-label={`Delete ${product.name}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
