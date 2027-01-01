import { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FolderArchive,
  Image as ImageIcon,
  Maximize2,
  Star,
  Trash2,
  Loader2,
} from 'lucide-react';
import { formatFileSize } from '../utils/formatters';
import LightboxModal from './LightboxModal';

export default function ImageGallery({
  images = [],
  featuredImage = '',
  onSetFeatured,
  onDeleteImage,
  onDownloadSingle,
  onDownloadAll,
  downloadingId = null,
  downloadingAll = false,
  busyImageId = null,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef(null);

  const safeIndex = images.length > 0 ? Math.min(selectedIndex, images.length - 1) : 0;
  const activeImage = images[safeIndex];

  const handlePrev = () => {
    if (images.length <= 1) return;
    setSelectedIndex((safeIndex - 1 + images.length) % images.length);
  };

  const handleNext = () => {
    if (images.length <= 1) return;
    setSelectedIndex((safeIndex + 1) % images.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || images.length <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX ?? null;
    if (endX === null) return;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  };

  if (images.length === 0) {
    return (
      <div className="card p-8 flex flex-col items-center justify-center text-center min-h-[280px] sm:min-h-[360px]">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-3">
          <ImageIcon className="h-7 w-7" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900">No Images Uploaded</h3>
        <p className="mt-1 text-xs text-slate-500 max-w-xs">
          Upload high-resolution product images using the Add Images button above.
        </p>
      </div>
    );
  }

  const isFeatured = activeImage.url === featuredImage;

  return (
    <div className="space-y-4">
      {/* Main Preview Card */}
      <div className="card overflow-hidden">
        <div
          className="relative aspect-[4/3] bg-slate-100 flex items-center justify-center group touch-pan-y"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={activeImage.url}
            alt={activeImage.originalFilename}
            onClick={() => setLightboxOpen(true)}
            className="h-full w-full object-contain cursor-zoom-in p-2 select-none"
          />

          {/* Top Left Badges */}
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="rounded-md bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
              {safeIndex + 1} / {images.length}
            </span>
            {isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white shadow-sm">
                <Star className="h-3 w-3 fill-current" />
                Featured
              </span>
            )}
          </div>

          {/* Enlarge Button */}
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm border border-slate-200 hover:bg-white transition-colors"
            title="Full-screen preview"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Enlarge</span>
          </button>

          {/* Prev / Next Overlay */}
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md border border-slate-200 hover:bg-white active:scale-95 transition-all"
                aria-label="Previous image"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md border border-slate-200 hover:bg-white active:scale-95 transition-all"
                aria-label="Next image"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {/* Active Image Metadata + Actions */}
        <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">
              {activeImage.originalFilename}
            </p>
            <p className="text-xs text-slate-500">
              {activeImage.format ? activeImage.format.toUpperCase() : 'IMAGE'}
              {activeImage.size ? ` • ${formatFileSize(activeImage.size)}` : ''}
              {activeImage.width && activeImage.height
                ? ` • ${activeImage.width} × ${activeImage.height}px`
                : ''}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            {!isFeatured && onSetFeatured && (
              <button
                type="button"
                disabled={busyImageId === activeImage._id}
                onClick={() => onSetFeatured(activeImage)}
                className="btn-secondary min-h-[40px] sm:min-h-0 py-1.5 px-3 text-xs col-span-2 sm:col-span-1"
              >
                <Star className="h-3.5 w-3.5" />
                Set Primary
              </button>
            )}

            {onDownloadSingle && (
              <button
                type="button"
                disabled={downloadingId === activeImage._id}
                onClick={() => onDownloadSingle(activeImage)}
                className="btn-secondary min-h-[40px] sm:min-h-0 py-1.5 px-3 text-xs"
              >
                {downloadingId === activeImage._id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Download
              </button>
            )}

            {onDownloadAll && (
              <button
                type="button"
                disabled={downloadingAll}
                onClick={onDownloadAll}
                className="btn-primary min-h-[40px] sm:min-h-0 py-1.5 px-3 text-xs"
              >
                {downloadingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FolderArchive className="h-3.5 w-3.5" />
                )}
                All ({images.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Thumbnail Navigation Strip (horizontal scroll on mobile, grid on desktop) */}
      <div className="flex overflow-x-auto gap-2.5 pb-1 sm:pb-0 sm:grid sm:grid-cols-5 md:grid-cols-6 snap-x">
        {images.map((img, idx) => {
          const selected = idx === safeIndex;
          const imgFeatured = img.url === featuredImage;
          const isBusy = busyImageId === img._id;

          return (
            <div
              key={img._id || idx}
              className={`group relative w-24 shrink-0 sm:w-auto snap-start rounded-lg border overflow-hidden bg-white transition-all ${
                selected
                  ? 'border-indigo-600 ring-2 ring-indigo-500/25'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className="block w-full aspect-square bg-slate-100 overflow-hidden"
              >
                <img
                  src={img.url}
                  alt={img.originalFilename}
                  className="h-full w-full object-cover"
                />
              </button>

              {imgFeatured && (
                <span
                  className="absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm"
                  title="Featured image"
                >
                  <Star className="h-3 w-3 fill-current" />
                </span>
              )}

              <div className="flex items-center justify-between px-1.5 py-1.5 sm:py-1 bg-white border-t border-slate-100">
                <button
                  type="button"
                  disabled={imgFeatured || isBusy}
                  onClick={() => onSetFeatured?.(img)}
                  title={imgFeatured ? 'Primary image' : 'Set as primary image'}
                  className={`p-1.5 sm:p-1 rounded transition-colors ${
                    imgFeatured
                      ? 'text-indigo-600 cursor-default'
                      : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${imgFeatured ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  disabled={downloadingId === img._id}
                  onClick={() => onDownloadSingle?.(img)}
                  title="Download original image"
                  className="p-1.5 sm:p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onDeleteImage?.(img)}
                  title="Delete image"
                  className="p-1.5 sm:p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <LightboxModal
        images={images}
        currentIndex={safeIndex}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setSelectedIndex}
        onDownloadImage={onDownloadSingle}
        downloadingId={downloadingId}
      />
    </div>
  );
}
