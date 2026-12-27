import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { formatFileSize } from '../utils/formatters';

export default function LightboxModal({
  images = [],
  currentIndex = 0,
  open,
  onClose,
  onIndexChange,
  onDownloadImage,
  downloadingId = null,
}) {
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        onIndexChange((currentIndex - 1 + images.length) % images.length);
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        onIndexChange((currentIndex + 1) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, currentIndex, images.length, onClose, onIndexChange]);

  if (!open || !images.length) return null;

  const activeImage = images[currentIndex] || images[0];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen image preview"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-white/10">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">
            {activeImage.originalFilename}
          </p>
          <p className="text-xs text-slate-400">
            {currentIndex + 1} / {images.length}
            {activeImage.width && activeImage.height
              ? ` • ${activeImage.width} × ${activeImage.height}px`
              : ''}
            {activeImage.size ? ` • ${formatFileSize(activeImage.size)}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onDownloadImage && (
            <button
              type="button"
              onClick={() => onDownloadImage(activeImage)}
              disabled={downloadingId === activeImage._id}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              <span>{downloadingId === activeImage._id ? 'Downloading...' : 'Download Original'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close full-screen preview"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="relative flex-1 flex items-center justify-center p-4 sm:p-8 overflow-hidden">
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onIndexChange((currentIndex - 1 + images.length) % images.length)}
            className="absolute left-3 sm:left-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/80 transition-colors border border-white/10"
            aria-label="Previous image"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <img
          src={activeImage.url}
          alt={activeImage.originalFilename}
          className="max-h-full max-w-full object-contain rounded-lg shadow-2xl select-none"
        />

        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onIndexChange((currentIndex + 1) % images.length)}
            className="absolute right-3 sm:right-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/80 transition-colors border border-white/10"
            aria-label="Next image"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {/* Thumbnail Strip */}
      {images.length > 1 && (
        <div className="flex items-center justify-center gap-2 px-4 py-3 border-t border-white/10 overflow-x-auto">
          {images.map((img, idx) => (
            <button
              key={img._id || idx}
              type="button"
              onClick={() => onIndexChange(idx)}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                idx === currentIndex
                  ? 'border-indigo-400 ring-2 ring-indigo-400/40'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={img.url}
                alt={img.originalFilename}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
