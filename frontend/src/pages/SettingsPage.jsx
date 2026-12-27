import { useState } from 'react';
import { CheckCircle2, Download, KeyRound, Loader2, ShieldCheck, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { productService } from '../services/productService';
import { getErrorMessage } from '../services/api';
import { formatDateTime } from '../utils/formatters';

export default function SettingsPage() {
  const { admin, cloudinaryConfigured, updateAdminState } = useAuth();

  const [name, setName] = useState(admin?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Administrator name cannot be empty');
      return;
    }

    setSaving(true);
    try {
      const payload = { name: name.trim() };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      const res = await authService.updateProfile(payload);
      updateAdminState(res.admin);
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Administrator settings saved');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update account settings'));
    } finally {
      setSaving(false);
    }
  };

  const handleExportCatalog = async () => {
    setExporting(true);
    try {
      await productService.exportCsv();
      toast.success('Full catalog exported as CSV');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to export catalog'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage administrator profile, security credentials, and catalog exports.
        </p>
      </div>

      {/* System Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card p-5 flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Single-Administrator Mode</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Authenticated via HTTP-only JWT cookie. Last login:{' '}
              {formatDateTime(admin?.lastLogin)}
            </p>
          </div>
        </div>

        <div className="card p-5 flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
              cloudinaryConfigured
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-rose-50 text-rose-600'
            }`}
          >
            {cloudinaryConfigured ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <XCircle className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Cloudinary Image Storage</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {cloudinaryConfigured
                ? 'Connected and ready to store high-resolution product images.'
                : 'Not configured. Set CLOUDINARY_* variables in backend .env.'}
            </p>
          </div>
        </div>
      </div>

      {/* Account & Password Form */}
      <form onSubmit={handleSaveProfile} className="card p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <KeyRound className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">Administrator Account</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="admin-name" className="input-label">
              Administrator Name
            </label>
            <input
              id="admin-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="admin-email" className="input-label">
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              disabled
              value={admin?.email || ''}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="current-password" className="input-label">
              Current Password (for password change)
            </label>
            <input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="new-password" className="input-label">
              New Password (min 8 characters)
            </label>
            <input
              id="new-password"
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current password"
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Save Changes</span>
          </button>
        </div>
      </form>

      {/* Catalog Export */}
      <div className="card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Export Product Catalog</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Download a complete CSV spreadsheet containing product details, specifications, and
            featured image URLs.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCatalog}
          disabled={exporting}
          className="btn-secondary shrink-0"
        >
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span>Export All as CSV</span>
        </button>
      </div>
    </div>
  );
}
