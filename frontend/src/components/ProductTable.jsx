import { Link } from 'react-router-dom';
import { Edit3, Eye, Image as ImageIcon, Trash2 } from 'lucide-react';
import { formatDate, formatPrice, getPrimaryImage } from '../utils/formatters';

export default function ProductTable({ products = [], onDelete }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3.5">Product</th>
              <th className="px-4 py-3.5">SKU / Code</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Images</th>
              <th className="px-4 py-3.5">Price</th>
              <th className="px-4 py-3.5">Date Uploaded</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {products.map((product) => {
              const thumb = getPrimaryImage(product);
              const imageCount = Array.isArray(product.images) ? product.images.length : 0;
              const price = formatPrice(product.price);

              return (
                <tr key={product._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center">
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
                        <Link
                          to={`/products/${product._id}`}
                          className="font-medium text-slate-900 hover:text-indigo-600 line-clamp-1"
                        >
                          {product.name}
                        </Link>
                        {product.brand && (
                          <p className="text-xs text-slate-500 truncate">{product.brand}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {product.sku || '—'}
                  </td>
                  <td className="px-4 py-3">
                    {product.category?.name ? (
                      <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {product.category.name}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Uncategorized</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                      <ImageIcon className="h-3.5 w-3.5 text-slate-400" />
                      {imageCount}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{price || '—'}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {formatDate(product.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        to={`/products/${product._id}`}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                        title="View details"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <Link
                        to={`/products/${product._id}/edit`}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                        title="Edit product"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => onDelete(product)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        title="Delete product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
