import { useRef } from 'react';
import {
  Upload,
  Camera,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  X,
  Sparkles,
} from 'lucide-react';
import { formatBytes } from '../services/fileParser';

function getIcon(category) {
  if (category === 'spreadsheet') return <FileSpreadsheet className="w-5 h-5 text-emerald-600" />;
  if (category === 'image') return <ImageIcon className="w-5 h-5 text-purple-600" />;
  return <FileText className="w-5 h-5 text-blue-600" />;
}

export default function FileDropZone({
  accept = '.pdf,.xlsx,.xls,.csv,.docx,.txt,image/*',
  label = 'File Upload ya Photo Scan Karein',
  hint = 'PDF, Excel (.xlsx/.csv), Word (.docx), ya Image',
  selectedFile = null,
  onFileSelected,
  onClear,
  onLoadDemo,
  demoLabel = 'Demo Try Karein',
  loading = false,
  showCamera = true,
}) {
  const fileRef = useRef(null);
  const cameraRef = useRef(null);

  const handleChange = (e) => {
    const f = e.target.files?.[0];
    if (f && onFileSelected) {
      onFileSelected(f);
    }
    e.target.value = '';
  };

  return (
    <div className="card-surface p-4">
      <input
        ref={fileRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="hidden"
      />
      {showCamera && (
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleChange}
          className="hidden"
        />
      )}

      {selectedFile ? (
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden">
            {selectedFile.previewUrl ? (
              <img
                src={selectedFile.previewUrl}
                alt={selectedFile.name}
                className="w-full h-full object-cover"
              />
            ) : (
              getIcon(selectedFile.category)
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 truncate">{selectedFile.name}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {formatBytes(selectedFile.size)}
              {selectedFile.pageCount ? ` • ${selectedFile.pageCount} pages` : ''}
              {selectedFile.rows?.length ? ` • ${selectedFile.rows.length} rows` : ''}
              {selectedFile.isScanned ? ' • AI Vision Scan ready' : ' • Offline Parsed'}
            </p>
          </div>
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Clear file"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="text-center py-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5">
            <Upload className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-800">{label}</p>
          <p className="text-xs text-slate-500 mt-1">{hint}</p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold shadow-sm active:scale-[0.98] disabled:opacity-60"
            >
              <Upload className="w-4 h-4" />
              Choose File
            </button>

            {showCamera && (
              <button
                type="button"
                disabled={loading}
                onClick={() => cameraRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm active:scale-[0.98] disabled:opacity-60"
              >
                <Camera className="w-4 h-4" />
                Camera Scan
              </button>
            )}

            {onLoadDemo && (
              <button
                type="button"
                disabled={loading}
                onClick={onLoadDemo}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold active:scale-[0.98] disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {demoLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
