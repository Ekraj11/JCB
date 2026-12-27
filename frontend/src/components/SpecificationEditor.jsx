import { Plus, Trash2 } from 'lucide-react';

export default function SpecificationEditor({ specifications = [], onChange }) {
  const handleAddRow = () => {
    onChange([...specifications, { key: '', value: '' }]);
  };

  const handleFieldChange = (index, field, val) => {
    const updated = specifications.map((spec, idx) =>
      idx === index ? { ...spec, [field]: val } : spec
    );
    onChange(updated);
  };

  const handleRemoveRow = (index) => {
    onChange(specifications.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">Custom Specifications</h4>
          <p className="text-xs text-slate-500">
            Add unlimited key-value attributes (e.g., Material: Leather, Voltage: 220V).
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddRow}
          className="btn-secondary py-1.5 px-3 text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Specification
        </button>
      </div>

      {specifications.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center">
          <p className="text-sm text-slate-500">No custom specifications added yet.</p>
          <button
            type="button"
            onClick={handleAddRow}
            className="mt-2 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            + Add your first specification field
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="hidden sm:grid sm:grid-cols-12 sm:gap-3 px-1 text-xs font-medium text-slate-500 uppercase tracking-wider">
            <div className="col-span-5">Field</div>
            <div className="col-span-6">Value</div>
            <div className="col-span-1 text-right">Action</div>
          </div>
          {specifications.map((spec, index) => (
            <div
              key={index}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-center bg-slate-50/60 sm:bg-transparent p-2.5 sm:p-0 rounded-lg border sm:border-0 border-slate-200"
            >
              <div className="sm:col-span-5">
                <input
                  type="text"
                  value={spec.key}
                  onChange={(e) => handleFieldChange(index, 'key', e.target.value)}
                  placeholder="Field (e.g. Warranty)"
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-6">
                <input
                  type="text"
                  value={spec.value}
                  onChange={(e) => handleFieldChange(index, 'value', e.target.value)}
                  placeholder="Value (e.g. 2 Years)"
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleRemoveRow(index)}
                  className="inline-flex items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                  title="Remove specification"
                  aria-label="Remove specification"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
