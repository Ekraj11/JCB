import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Edit3, FolderTree, Loader2, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryService } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { formatDate } from '../utils/formatters';
import ConfirmModal from '../components/ConfirmModal';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const res = await categoryService.getCategories();
      setCategories(res.categories || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load categories'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await categoryService.createCategory({
        name: newName.trim(),
        description: newDescription.trim(),
      });
      setNewName('');
      setNewDescription('');
      toast.success('Category created');
      loadCategories();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create category'));
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (cat) => {
    setEditingId(cat._id);
    setEditName(cat.name);
    setEditDescription(cat.description || '');
  };

  const handleSaveEdit = async (id) => {
    if (!editName.trim()) {
      toast.error('Category name cannot be empty');
      return;
    }
    setSavingEdit(true);
    try {
      await categoryService.updateCategory(id, {
        name: editName.trim(),
        description: editDescription.trim(),
      });
      setEditingId(null);
      toast.success('Category updated');
      loadCategories();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update category'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryService.deleteCategory(deleteTarget._id);
      toast.success(`Category "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete category'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Categories</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Organize your product catalog into structured categories. Categories with assigned products
          cannot be deleted until reassigned.
        </p>
      </div>

      {/* Create Category Form */}
      <form onSubmit={handleCreate} className="card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Create New Category</h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label htmlFor="cat-name" className="input-label">
              Category Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="cat-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Audio & Electronics"
              className="input-field"
            />
          </div>
          <div className="md:col-span-6">
            <label htmlFor="cat-desc" className="input-label">
              Description (Optional)
            </label>
            <input
              id="cat-desc"
              type="text"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Brief notes about products in this category"
              className="input-field"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={creating}
              className="btn-primary w-full"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>Add</span>
            </button>
          </div>
        </div>
      </form>

      {/* Categories Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            <span className="text-sm">Loading categories...</span>
          </div>
        ) : categories.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-3">
              <FolderTree className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">No Categories Yet</h3>
            <p className="mt-1 text-xs text-slate-500">
              Use the form above to create your first product category.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-200">
              {categories.map((cat) => {
                const isEditing = editingId === cat._id;
                const inUse = (cat.productCount || 0) > 0;

                return (
                  <div key={cat._id} className="p-4 space-y-3 bg-white">
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Category name"
                          className="input-field"
                        />
                        <input
                          type="text"
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          placeholder="Description"
                          className="input-field"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => handleSaveEdit(cat._id)}
                            className="btn-primary text-xs"
                          >
                            <Check className="h-4 w-4" />
                            Save
                          </button>
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => setEditingId(null)}
                            className="btn-secondary text-xs"
                          >
                            <X className="h-4 w-4" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{cat.name}</p>
                            {cat.description && (
                              <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>
                            )}
                          </div>
                          <Link
                            to={`/products?category=${cat._id}`}
                            className="shrink-0 inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
                          >
                            {cat.productCount || 0}{' '}
                            {cat.productCount === 1 ? 'product' : 'products'}
                          </Link>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-slate-400">
                            Created {formatDate(cat.createdAt)}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(cat)}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (inUse) {
                                  toast.error(
                                    `Cannot delete "${cat.name}" while ${cat.productCount} product(s) are assigned to it.`
                                  );
                                  return;
                                }
                                setDeleteTarget(cat);
                              }}
                              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                                inUse
                                  ? 'border-slate-100 text-slate-300'
                                  : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                              }`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Description</th>
                  <th className="px-5 py-3.5">Products</th>
                  <th className="px-5 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {categories.map((cat) => {
                  const isEditing = editingId === cat._id;
                  const inUse = (cat.productCount || 0) > 0;

                  return (
                    <tr key={cat._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="input-field py-1.5"
                          />
                        ) : (
                          <span>{cat.name}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            placeholder="Description"
                            className="input-field py-1.5"
                          />
                        ) : (
                          <span className="text-xs">{cat.description || '—'}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/products?category=${cat._id}`}
                          className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                        >
                          {cat.productCount || 0}{' '}
                          {cat.productCount === 1 ? 'product' : 'products'}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatDate(cat.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                disabled={savingEdit}
                                onClick={() => handleSaveEdit(cat._id)}
                                className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                                title="Save"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                disabled={savingEdit}
                                onClick={() => setEditingId(null)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                                title="Cancel"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(cat)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                                title="Edit category"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(cat)}
                                className={`rounded-lg p-1.5 transition-colors ${
                                  inUse
                                    ? 'text-slate-300 cursor-not-allowed'
                                    : 'text-slate-500 hover:bg-rose-50 hover:text-rose-600'
                                }`}
                                title={
                                  inUse
                                    ? 'Cannot delete while assigned to products'
                                    : 'Delete category'
                                }
                                onClickCapture={(e) => {
                                  if (inUse) {
                                    e.stopPropagation();
                                    toast.error(
                                      `Cannot delete "${cat.name}" while ${cat.productCount} product(s) are assigned to it.`
                                    );
                                  }
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Are you sure you want to delete the category "${deleteTarget?.name}"?`}
        confirmLabel="Delete Category"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}
