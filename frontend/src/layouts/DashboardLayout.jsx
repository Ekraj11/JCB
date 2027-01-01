import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  PlusCircle,
  Settings,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/products', label: 'All Products', shortLabel: 'Products', icon: Package },
  { to: '/products/new', label: 'Add Product', shortLabel: 'Add', icon: PlusCircle, primary: true },
  { to: '/categories', label: 'Categories', shortLabel: 'Categories', icon: FolderTree },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { admin, cloudinaryConfigured, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
      navigate('/login');
    } catch {
      toast.error('Failed to log out');
    }
  };

  const renderNavLinks = (onItemClick) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/products' || item.to === '/dashboard'}
            onClick={onItemClick}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-950 text-slate-200 border-r border-slate-800">
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-slate-800/90">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">CatalogVault</p>
            <p className="text-[11px] text-slate-400">Digital Asset Manager</p>
          </div>
        </div>

        {renderNavLinks()}

        <div className="border-t border-slate-800/90 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-slate-900/90 px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-semibold text-indigo-300 border border-indigo-500/30">
              {admin?.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{admin?.name}</p>
              <p className="truncate text-[11px] text-slate-400">{admin?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-rose-950/50 hover:text-rose-200 hover:border-rose-900/60 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 flex w-72 max-w-[82vw] flex-col bg-slate-950 text-slate-200 shadow-2xl">
            <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <Boxes className="h-4 w-4" />
                </div>
                <span className="text-sm font-semibold text-white">CatalogVault</span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {renderNavLinks(() => setSidebarOpen(false))}

            <div className="border-t border-slate-800 p-4 pb-6">
              <div className="mb-3 px-1">
                <p className="truncate text-xs font-semibold text-white">{admin?.name}</p>
                <p className="truncate text-[11px] text-slate-400">{admin?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2.5 text-sm font-medium text-slate-200 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 active:bg-slate-200"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/dashboard" className="lg:hidden flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Boxes className="h-4 w-4" />
              </div>
              <span className="text-sm font-bold tracking-tight text-slate-900">CatalogVault</span>
            </Link>

            <div className="hidden lg:block">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Administrator Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/products/new"
              className="btn-primary min-h-[38px] sm:min-h-0 py-1.5 sm:py-2 px-3 sm:px-3.5 text-xs sm:text-sm"
            >
              <PlusCircle className="h-4 w-4" />
              <span className="hidden xs:inline sm:inline">Quick Add Product</span>
              <span className="sm:hidden">Add</span>
            </Link>
          </div>
        </header>

        {/* Cloudinary Config Banner */}
        {!cloudinaryConfigured && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-2.5">
            <div className="flex items-center gap-2 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Cloudinary environment variables are not configured on the backend. Product metadata
                can be saved, but image uploads require valid <code>CLOUDINARY_*</code> settings.
              </span>
            </div>
          </div>
        )}

        <main className="flex-1 px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Thumb-Friendly Mobile Bottom Tab Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            if (item.primary) {
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className="flex flex-col items-center justify-center gap-0.5 touch-manipulation"
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full shadow-md transition-transform active:scale-95 ${
                          isActive
                            ? 'bg-indigo-700 text-white ring-2 ring-indigo-300'
                            : 'bg-indigo-600 text-white'
                        }`}
                      >
                        <Plus className="h-5 w-5" />
                      </span>
                      <span className="text-[10px] font-semibold text-indigo-600">
                        {item.shortLabel}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            }

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/products' || item.to === '/dashboard'}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg touch-manipulation transition-colors ${
                    isActive ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium leading-none">{item.shortLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
