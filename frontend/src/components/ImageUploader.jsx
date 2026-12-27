import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Star, Trash2, UploadCloud, AlertCircle } from 'lucide-react';
import { validateImageFiles, MAX_UPLOAD_COUNT } from '../utils/validators';
import { formatFileSize } from '../utils/formatters';

export default function ImageUploader({
  files = [],
  onFilesChange,
  featuredIndex = 0,
  onFeaturedIndexChange,
  allowFeaturedSelection = true,
  uploadProgress = null,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [previews, setPreviews] = useState([]);

  useEffect(() => {
    const generated = files.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setPreviews(generated);

    return () => {
      generated.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [files]);

  const handleIncomingFiles = (fileList) => {
    const { validFiles, errors } = validateImageFiles(fileList);
    if (files.length + validFiles.length > MAX_UPLOAD_COUNT) {
      errors.push(`Maximum ${MAX_UPLOAD_COUNT} images can be queued in a single upload.`);
    }
    setValidationErrors(errors);

    const remainingSlots = Math.max(0, MAX_UPLOAD_COUNT - files.length);
    const accepted = validFiles.slice(0, remainingSlots);
    if (accepted.length > 0) {
      onFilesChange([...files, ...accepted]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    handleIncomingFiles(e.dataTransfer.files);
  };

  const handleRemoveStaged = (index) => {
    const nextFiles = files.filter((_, idx) => idx !== index);
    onFilesChange(nextFiles);

    if (allowFeaturedSelection && onFeaturedIndexChange) {
      if (index === featuredIndex) {
        onFeaturedIndexChange(0);
      } else if (index < featuredIndex) {
        onFeaturedIndexChange(featuredIndex - 1);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors cursor-pointer ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/70'
            : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-slate-50'
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="hidden"
          disabled={disabled}
          onChange={(e) => {
            handleIncomingFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 mb-3">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="text-sm font-medium text-slate-900">
          Drag & drop product images here, or{' '}
          <span className="text-indigo-600 underline underline-offset-2">browse files</span>
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Supports JPG, JPEG, PNG, WEBP up to 15 MB each (max {MAX_UPLOAD_COUNT} images per batch).
          Original resolution & quality preserved.
        </p>
      </div>

      {validationErrors.length > 0 && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Some files could not be added:</span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {uploadProgress !== null && uploadProgress > 0 && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-indigo-900">
            <span>Uploading images to Cloudinary...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {previews.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Ready to Upload ({previews.length})
            </span>
            {!disabled && (
              <button
                type="button"
                onClick={() => onFilesChange([])}
                className="text-xs font-medium text-rose-600 hover:text-rose-700"
              >
                Clear All
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {previews.map((item, idx) => {
              const isPrimary = allowFeaturedSelection && idx === featuredIndex;
              return (
                <div
                  key={`${item.file.name}-${idx}`}
                  className={`group relative overflow-hidden rounded-lg border bg-white ${
                    isPrimary ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-200'
                  }`}
                >
                  <div className="aspect-square bg-slate-100 overflow-hidden">
                    <img
                      src={item.url}
                      alt={item.file.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  {isPrimary && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                      <Star className="h-3 w-3 fill-current" />
                      Primary
                    </span>
                  )}

                  <div className="p-2">
                    <p className="truncate text-xs font-medium text-slate-800" title={item.file.name}>
                      {item.file.name}
                    </p>
                    <p className="text-[11px] text-slate-500">{formatFileSize(item.file.size)}</p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 px-2 py-1.5 bg-slate-50/70">
                    {allowFeaturedSelection && onFeaturedIndexChange ? (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onFeaturedIndexChange(idx)}
                        className={`text-[11px] font-medium transition-colors ${
                          isPrimary
                            ? 'text-indigo-600'
                            : 'text-slate-600 hover:text-indigo-600'
                        }`}
                      >
                        {isPrimary ? 'Primary' : 'Set Primary'}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <ImagePlus className="h-3 w-3" /> Staged
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleRemoveStaged(idx)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      title="Remove image"
                      aria-label={`Remove ${item.file.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
