import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export default function Toast({ toast }) {
  if (!toast?.message) return null;

  const isError = toast.type === 'error';
  const isSuccess = toast.type === 'success';

  return (
    <div className="fixed left-4 right-4 bottom-20 z-50 flex justify-center pointer-events-none">
      <div
        className={`max-w-sm w-full px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2.5 text-xs font-medium pointer-events-auto border ${
          isError
            ? 'bg-red-600 text-white border-red-500'
            : isSuccess
            ? 'bg-emerald-600 text-white border-emerald-500'
            : 'bg-slate-900 text-white border-slate-700'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0" />
        ) : isSuccess ? (
          <CheckCircle2 className="w-4 h-4 shrink-0" />
        ) : (
          <Info className="w-4 h-4 shrink-0" />
        )}
        <span className="leading-snug">{toast.message}</span>
      </div>
    </div>
  );
}
